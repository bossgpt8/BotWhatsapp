const axios = require('axios');
const fetch = require('node-fetch');

async function aiCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const query = args && args.length > 0 ? args.join(' ').trim() : '';

        if (!query) {
            return await sock.sendMessage(chatId, { 
                text: "Please provide a question.\n\nExample: .ai How are you today?"
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, {
            react: { text: '🤖', key: message.key }
        });

        // Try OpenAI first if available
        try {
            if (process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
                const OpenAI = require("openai");
                const openai = new OpenAI({ 
                    apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY, 
                    baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "https://api.openai.com/v1"
                });
                
                const completion = await openai.chat.completions.create({ 
                    model: "gpt-4o-mini", 
                    messages: [
                        { role: "system", content: "You are Boss AI, a helpful and friendly assistant. Keep responses concise." },
                        { role: "user", content: query }
                    ], 
                    max_tokens: 1000,
                    temperature: 0.7
                });
                
                const result = completion.choices[0]?.message?.content;
                if (result) {
                    await sock.sendMessage(chatId, { text: result.trim() }, { quoted: message });
                    return;
                }
            }
        } catch (e) {
            console.error('OpenAI error:', e.message);
        }

        // Fallback to free APIs
        const apis = [
            `https://zellapi.autos/ai/chatbot?text=${encodeURIComponent(query)}`,
            `https://vapis.my.id/api/gemini?q=${encodeURIComponent(query)}`,
            `https://api.siputzx.my.id/api/ai/gemini-pro?content=${encodeURIComponent(query)}`
        ];

        for (const api of apis) {
            try {
                const response = await fetch(api, { timeout: 30000 });
                const data = await response.json();

                if (data.message || data.data || data.answer || data.result) {
                    const answer = data.message || data.data || data.answer || data.result;
                    await sock.sendMessage(chatId, { text: answer }, { quoted: message });
                    return;
                }
            } catch (e) {
                continue;
            }
        }

        throw new Error('All AI APIs failed');
    } catch (error) {
        console.error('AI Command Error:', error);
        await sock.sendMessage(chatId, {
            text: "❌ Failed to get response. Please try again later."
        }, { quoted: message });
    }
}

module.exports = aiCommand;
