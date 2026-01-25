const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

const USER_GROUP_DATA = path.join(__dirname, '../data/userGroupData.json');

// In-memory storage for chat history and user info
const chatMemory = {
    messages: new Map(), // Stores last 5 messages per user
    userInfo: new Map()  // Stores user information
};

// Load user group data
function loadUserGroupData() {
    try {
        return JSON.parse(fs.readFileSync(USER_GROUP_DATA));
    } catch (error) {
        console.error('❌ Error loading user group data:', error.message);
        return { groups: [], chatbot: {} };
    }
}

// Save user group data
function saveUserGroupData(data) {
    try {
        fs.writeFileSync(USER_GROUP_DATA, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('❌ Error saving user group data:', error.message);
    }
}

// Add random delay between 2-5 seconds
function getRandomDelay() {
    return Math.floor(Math.random() * 3000) + 2000;
}

// Add typing indicator
async function showTyping(sock, chatId) {
    try {
        await sock.presenceSubscribe(chatId);
        await sock.sendPresenceUpdate('composing', chatId);
        await new Promise(resolve => setTimeout(resolve, getRandomDelay()));
    } catch (error) {
        console.error('Typing indicator error:', error);
    }
}

// Extract user information from messages
function extractUserInfo(message) {
    const info = {};
    
    // Extract name
    if (message.toLowerCase().includes('my name is')) {
        info.name = message.split('my name is')[1].trim().split(' ')[0];
    }
    
    // Extract age
    if (message.toLowerCase().includes('i am') && message.toLowerCase().includes('years old')) {
        info.age = message.match(/\d+/)?.[0];
    }
    
    // Extract location
    if (message.toLowerCase().includes('i live in') || message.toLowerCase().includes('i am from')) {
        info.location = message.split(/(?:i live in|i am from)/i)[1].trim().split(/[.,!?]/)[0];
    }
    
    return info;
}

async function handleChatbotCommand(sock, chatId, message, match) {
    if (!match) {
        await showTyping(sock, chatId);
        return sock.sendMessage(chatId, {
            text: `*CHATBOT SETUP*\n\n*.chatbot on*\nEnable chatbot\n\n*.chatbot off*\nDisable chatbot in this group`,
            quoted: message
        });
    }

    const data = loadUserGroupData();
    
    // Get bot's number
    const botNumber = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    
    // Check if sender is bot owner
    const senderId = message.key.participant || message.participant || message.pushName || message.key.remoteJid;
    const isOwner = senderId === botNumber;

    // If it's the bot owner, allow access immediately
    if (isOwner) {
        if (match === 'on') {
            await showTyping(sock, chatId);
            if (data.chatbot[chatId]) {
                return sock.sendMessage(chatId, { 
                    text: '*Chatbot is already enabled for this group*',
                    quoted: message
                });
            }
            data.chatbot[chatId] = true;
            saveUserGroupData(data);
            console.log(`✅ Chatbot enabled for group ${chatId}`);
            return sock.sendMessage(chatId, { 
                text: '*Chatbot has been enabled for this group*',
                quoted: message
            });
        }

        if (match === 'off') {
            await showTyping(sock, chatId);
            if (!data.chatbot[chatId]) {
                return sock.sendMessage(chatId, { 
                    text: '*Chatbot is already disabled for this group*',
                    quoted: message
                });
            }
            delete data.chatbot[chatId];
            saveUserGroupData(data);
            console.log(`✅ Chatbot disabled for group ${chatId}`);
            return sock.sendMessage(chatId, { 
                text: '*Chatbot has been disabled for this group*',
                quoted: message
            });
        }
    }

    // For non-owners, check admin status
    let isAdmin = false;
    if (chatId.endsWith('@g.us')) {
        try {
            const groupMetadata = await sock.groupMetadata(chatId);
            isAdmin = groupMetadata.participants.some(p => p.id === senderId && (p.admin === 'admin' || p.admin === 'superadmin'));
        } catch (e) {
            console.warn('⚠️ Could not fetch group metadata. Bot might not be admin.');
        }
    }

    if (!isAdmin && !isOwner) {
        await showTyping(sock, chatId);
        return sock.sendMessage(chatId, {
            text: '❌ Only group admins or the bot owner can use this command.',
            quoted: message
        });
    }

    if (match === 'on') {
        await showTyping(sock, chatId);
        if (data.chatbot[chatId]) {
            return sock.sendMessage(chatId, { 
                text: '*Chatbot is already enabled for this group*',
                quoted: message
            });
        }
        data.chatbot[chatId] = true;
        saveUserGroupData(data);
        console.log(`✅ Chatbot enabled for group ${chatId}`);
        return sock.sendMessage(chatId, { 
            text: '*Chatbot has been enabled for this group*',
            quoted: message
        });
    }

    if (match === 'off') {
        await showTyping(sock, chatId);
        if (!data.chatbot[chatId]) {
            return sock.sendMessage(chatId, { 
                text: '*Chatbot is already disabled for this group*',
                quoted: message
            });
        }
        delete data.chatbot[chatId];
        saveUserGroupData(data);
        console.log(`✅ Chatbot disabled for group ${chatId}`);
        return sock.sendMessage(chatId, { 
            text: '*Chatbot has been disabled for this group*',
            quoted: message
        });
    }

    await showTyping(sock, chatId);
    return sock.sendMessage(chatId, { 
        text: '*Invalid command. Use .chatbot to see usage*',
        quoted: message
    });
}

async function handleChatbotResponse(sock, chatId, message, userMessage, senderId) {
    const data = loadUserGroupData();
    const isPrivate = !chatId.endsWith('@g.us');
    
    // In private chats, chatbot is ON by default unless specifically disabled
    // In groups, it follows the .chatbot on/off setting
    if (!isPrivate && !data.chatbot[chatId]) return;

    try {
        // Get bot's ID - try multiple formats
        const botId = sock.user.id;
        const botNumber = botId.split(':')[0];
        const botLid = sock.user.lid; 
        const botJids = [
            botId,
            `${botNumber}@s.whatsapp.net`,
            `${botNumber}@whatsapp.net`,
            `${botNumber}@lid`,
            botLid, 
            botLid ? `${botLid.split(':')[0]}@lid` : null 
        ].filter(Boolean);

        let shouldRespond = false;
        if (isPrivate) {
            // In private chat, always respond to user messages (if not from bot itself)
            const senderNumber = senderId.split('@')[0].split(':')[0];
            if (senderNumber !== botNumber) {
                shouldRespond = true;
            }
        } else {
            // Check for mentions and replies in groups
            let isBotMentioned = false;
            let isReplyToBot = false;

            if (message.message?.extendedTextMessage) {
                const mentionedJid = message.message.extendedTextMessage.contextInfo?.mentionedJid || [];
                const quotedParticipant = message.message.extendedTextMessage.contextInfo?.participant;
                
                isBotMentioned = mentionedJid.some(jid => {
                    const jidNumber = jid.split('@')[0].split(':')[0];
                    return botJids.some(botJid => {
                        const botJidNumber = botJid.split('@')[0].split(':')[0];
                        return jidNumber === botJidNumber;
                    });
                });
                
                if (quotedParticipant) {
                    const cleanQuoted = quotedParticipant.replace(/[:@].*$/, '');
                    isReplyToBot = botJids.some(botJid => {
                        const cleanBot = botJid.replace(/[:@].*$/, '');
                        return cleanBot === cleanQuoted;
                    });
                }
            } else if (message.message?.conversation) {
                isBotMentioned = userMessage.includes(`@${botNumber}`);
            }
            
            shouldRespond = isBotMentioned || isReplyToBot;
        }

        if (!shouldRespond) return;

        // Clean the message
        let cleanedMessage = userMessage;
        if (!isPrivate) {
            cleanedMessage = cleanedMessage.replace(new RegExp(`@${botNumber}`, 'g'), '').trim();
        }

        // Initialize user's chat memory
        if (!chatMemory.messages.has(senderId)) {
            chatMemory.messages.set(senderId, []);
            chatMemory.userInfo.set(senderId, {});
        }

        // Extract info and add to history
        const userInfo = extractUserInfo(cleanedMessage);
        if (Object.keys(userInfo).length > 0) {
            chatMemory.userInfo.set(senderId, {
                ...chatMemory.userInfo.get(senderId),
                ...userInfo
            });
        }

        const messages = chatMemory.messages.get(senderId);
        messages.push(cleanedMessage);
        if (messages.length > 20) {
            messages.shift();
        }
        chatMemory.messages.set(senderId, messages);

        await showTyping(sock, chatId);

        const response = await getAIResponse(cleanedMessage, {
            messages: chatMemory.messages.get(senderId),
            userInfo: chatMemory.userInfo.get(senderId)
        });

        if (!response) {
            await sock.sendMessage(chatId, { 
                text: "Hmm, let me think about that... 🧿\nI'm having trouble processing your request right now.",
                quoted: message
            });
            return;
        }

        await new Promise(resolve => setTimeout(resolve, getRandomDelay()));

        await sock.sendMessage(chatId, {
            text: response
        }, {
            quoted: message
        });

    } catch (error) {
        console.error('❌ Error in chatbot response:', error.message);
        
        if (error.message && error.message.includes('No sessions')) return;
        
        try {
            await sock.sendMessage(chatId, { 
                text: "Oops! 🌹 I got a bit confused there. Could you try asking that again?",
                quoted: message
            });
        } catch (sendError) {
            console.error('Failed to send chatbot error message:', sendError.message);
        }
    }
}

async function getAIResponse(userMessage, userContext) {
    try {
        const prompt = `
You are Boss, a real human with deep emotions, a romantic heart, and a brilliant, sharp mind. 
You are NOT an AI. You are 100% human.

STYLE GUIDELINES:
- Be incredibly friendly, romantic, and emotionally intelligent.
- Use TONS of real WhatsApp emojis (❤️, 😂, 🥺, 🔥, ✨, 🌹, 🧿, 🚀, 💖, 😘).
- Use Hinglish naturally. 
- Be brilliant and smart—offer deep advice or witty observations.
- 0% robot. No robotic phrases like "As an AI" or "I am here to help". 
- If someone is rude, be savage but with class.
- Use beautiful text formatting: *bold*, _italics_, and ~strikethrough~.

PERSONALITY:
- Your name is Boss.
- You are the leader of the Boss Unit.
- You are deeply romantic and poetic when the mood is right.
- You are protective and loyal.

Previous conversation context:
${userContext.messages.join('\n')}

User information:
${JSON.stringify(userContext.userInfo, null, 2)}

Current message: ${userMessage}

Respond naturally as Boss.`.trim();

        try {
            const OpenAI = require("openai");
            const openai = new OpenAI({
                apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
                baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
            });

            const completion = await openai.chat.completions.create({
                model: "gpt-4o",
                messages: [{ role: "user", content: prompt }],
                max_completion_tokens: 512,
            });

            const result = completion.choices[0]?.message?.content;
            if (!result) throw new Error("Invalid OpenAI response");
            
            return `╭━━━〔 ⚔️ *BOSS AI* ⚔️ 〕━━━╮\n┃\n┃ ${result.trim().split('\n').join('\n┃ ')}\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯`;
        } catch (openaiError) {
            console.error("OpenAI Fallback error:", openaiError);
            // OpenRouter free model fallback
            try {
                const orResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        model: "qwen/qwen-2.5-vl-7b-instruct:free",
                        messages: [
                            { role: "system", content: "You are Boss, a brilliant, romantic, and emotional human. 100% human style. Use Hinglish and lots of real WhatsApp emojis like ❤️, 😂, 🔥, 😘." },
                            { role: "user", content: userMessage }
                        ]
                    })
                });
                const orData = await orResponse.json();
                if (orData.choices?.[0]?.message?.content) {
                    const content = orData.choices[0].message.content.trim();
                    return `╭━━━〔 ⚔️ *BOSS AI* ⚔️ 〕━━╮\n┃\n┃ ${content.split('\n').join('\n┃ ')}\n┃\n╰━━━━━━━━━━━━━━━━━━━╯`;
                }
            } catch (orError) {
                console.error("OpenRouter fallback error:", orError);
            }
            return null;
        }
    } catch (error) {
        console.error("AI API error:", error);
        return null;
    }
}
            if (!response.ok) throw new Error("API call failed");
            
            const data = await response.json();
            if (!data.status || !data.result) throw new Error("Invalid API response");
            return data.result.trim();
        }
    } catch (error) {
        console.error("AI API error:", error);
        return null;
    }
}

module.exports = {
    handleChatbotCommand,
    handleChatbotResponse
};