const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

const USER_GROUP_DATA = path.join(__dirname, '../data/userGroupData.json');
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const chatMemory = {
    messages: new Map(),
    userInfo: new Map()
};

function loadUserGroupData() {
    try {
        if (!fs.existsSync(USER_GROUP_DATA)) {
            const dir = path.dirname(USER_GROUP_DATA);
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            const defaultData = { groups: [], chatbot: {} };
            fs.writeFileSync(USER_GROUP_DATA, JSON.stringify(defaultData));
            return defaultData;
        }
        return JSON.parse(fs.readFileSync(USER_GROUP_DATA));
    } catch (error) {
        console.error('Error loading user group data:', error.message);
        return { groups: [], chatbot: {} };
    }
}

function saveUserGroupData(data) {
    try {
        fs.writeFileSync(USER_GROUP_DATA, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error saving user group data:', error.message);
    }
}

function getRandomDelay() {
    return Math.floor(Math.random() * 2000) + 1000;
}

async function showTyping(sock, chatId) {
    try {
        await sock.presenceSubscribe(chatId);
        await sock.sendPresenceUpdate('composing', chatId);
        await new Promise(resolve => setTimeout(resolve, getRandomDelay()));
    } catch (error) {}
}

function extractUserInfo(message) {
    const info = {};
    if (message.toLowerCase().includes('my name is')) {
        info.name = message.split('my name is')[1].trim().split(' ')[0];
    }
    return info;
}

async function handleChatbotCommand(sock, chatId, senderId, mentionedJids, message, args) {
    const match = args && args.length > 0 ? args[0].toLowerCase() : '';
    
    if (!match) {
        await showTyping(sock, chatId);
        return sock.sendMessage(chatId, {
            text: `*CHATBOT SETUP*\n\n*.chatbot on*\nEnable chatbot\n\n*.chatbot off*\nDisable chatbot in this chat`
        }, { quoted: message });
    }

    const data = loadUserGroupData();
    const isOwnerOrSudo = require('../lib/isOwner');
    const isOwner = await isOwnerOrSudo(senderId, sock, chatId);
    
    let isAdmin = false;
    if (chatId.endsWith('@g.us')) {
        try {
            const groupMetadata = await sock.groupMetadata(chatId);
            isAdmin = groupMetadata.participants.some(p => p.id === senderId && (p.admin === 'admin' || p.admin === 'superadmin'));
        } catch (e) {}
    }

    if (!isAdmin && !isOwner && chatId.endsWith('@g.us')) {
        await showTyping(sock, chatId);
        return sock.sendMessage(chatId, { text: '❌ Only group admins or the bot owner can use this command.' }, { quoted: message });
    }

    if (match === 'on') {
        await showTyping(sock, chatId);
        if (data.chatbot[chatId]) {
            return sock.sendMessage(chatId, { text: '*Chatbot is already enabled for this chat*' }, { quoted: message });
        }
        data.chatbot[chatId] = true;
        saveUserGroupData(data);
        return sock.sendMessage(chatId, { text: '*Chatbot has been enabled for this chat*' }, { quoted: message });
    }

    if (match === 'off') {
        await showTyping(sock, chatId);
        data.chatbot[chatId] = false;
        saveUserGroupData(data);
        return sock.sendMessage(chatId, { text: '*Chatbot has been disabled for this chat*' }, { quoted: message });
    }

    await showTyping(sock, chatId);
    return sock.sendMessage(chatId, { text: '*Invalid command. Use .chatbot to see usage*' }, { quoted: message });
}

async function handleChatbotResponse(sock, chatId, message, userMessage, senderId) {
    const data = loadUserGroupData();
    const isPrivate = !chatId.endsWith('@g.us');
    
    // CHECK IF CHATBOT IS ENABLED FOR THIS CHAT
    // For groups: must be explicitly enabled
    // For private chats: must be explicitly enabled (chatbot[chatId] === true)
    if (data.chatbot[chatId] === false) {
        return; // Chatbot explicitly disabled
    }
    
    // For groups, chatbot must be enabled (true). For private chats, auto-respond if not explicitly disabled
    if (!isPrivate && !data.chatbot[chatId]) {
        return; // Group chat and chatbot not enabled
    }

    try {
        const botId = sock.user.id;
        const botNumber = botId.split(':')[0];
        const botLid = sock.user.lid;
        const botJids = [botId, `${botNumber}@s.whatsapp.net`, `${botNumber}@whatsapp.net`, botLid].filter(Boolean);

        let shouldRespond = false;
        if (isPrivate) {
            const senderNumber = senderId.split('@')[0].split(':')[0];
            if (senderNumber !== botNumber) shouldRespond = true;
        } else {
            let isBotMentioned = false;
            let isReplyToBot = false;
            if (message.message?.extendedTextMessage) {
                const mentionedJid = message.message.extendedTextMessage.contextInfo?.mentionedJid || [];
                const quotedParticipant = message.message.extendedTextMessage.contextInfo?.participant;
                isBotMentioned = mentionedJid.some(jid => {
                    const jidNumber = jid.split('@')[0].split(':')[0];
                    return botJids.some(botJid => jidNumber === botJid.split('@')[0].split(':')[0]);
                });
                if (quotedParticipant) {
                    const cleanQuoted = quotedParticipant.replace(/[:@].*$/, '');
                    isReplyToBot = botJids.some(botJid => botJid.replace(/[:@].*$/, '') === cleanQuoted);
                }
            } else if (message.message?.conversation) {
                isBotMentioned = userMessage.includes(`@${botNumber}`);
            }
            shouldRespond = isBotMentioned || isReplyToBot;
        }

        if (!shouldRespond) return;

        let cleanedMessage = userMessage;
        if (!isPrivate) cleanedMessage = cleanedMessage.replace(new RegExp(`@${botNumber}`, 'g'), '').trim();

        if (!chatMemory.messages.has(senderId)) {
            chatMemory.messages.set(senderId, []);
            chatMemory.userInfo.set(senderId, {});
        }

        const userInfo = extractUserInfo(cleanedMessage);
        if (Object.keys(userInfo).length > 0) {
            chatMemory.userInfo.set(senderId, { ...chatMemory.userInfo.get(senderId), ...userInfo });
        }

        const messages = chatMemory.messages.get(senderId);
        messages.push(cleanedMessage);
        if (messages.length > 10) messages.shift();
        chatMemory.messages.set(senderId, messages);

        await showTyping(sock, chatId);
        const response = await getAIResponse(cleanedMessage, { 
            messages: chatMemory.messages.get(senderId), 
            userInfo: chatMemory.userInfo.get(senderId) 
        });

        if (response) {
            await sock.sendMessage(chatId, { text: response }, { quoted: message });
        } else {
            await sock.sendMessage(chatId, { 
                text: "I'm having trouble thinking right now. Please try again in a moment." 
            }, { quoted: message });
        }
    } catch (error) {
        console.error('Error in chatbot response:', error.message);
    }
}

async function getAIResponse(userMessage, userContext) {
    const systemPrompt = `You are Boss, a friendly and helpful AI assistant. You speak naturally, use emojis occasionally, and are always helpful. Keep responses concise but informative.`;

    // Try OpenRouter first (qwen 2.5 and llama 3.1 405b)
    if (OPENROUTER_API_KEY) {
        const models = [
            'qwen/qwen-2.5-72b-instruct',
            'meta-llama/llama-3.1-405b-instruct',
            'qwen/qwen-2.5-7b-instruct'
        ];
        
        for (const model of models) {
            try {
                const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                        'Content-Type': 'application/json',
                        'HTTP-Referer': 'https://boss-unit.replit.app',
                        'X-Title': 'Boss Unit Bot'
                    },
                    body: JSON.stringify({
                        model: model,
                        messages: [
                            { role: 'system', content: systemPrompt },
                            { role: 'user', content: userMessage }
                        ],
                        max_tokens: 500,
                        temperature: 0.7
                    })
                });

                const data = await response.json();
                if (data.choices?.[0]?.message?.content) {
                    return data.choices[0].message.content.trim();
                }
            } catch (e) {
                console.error(`OpenRouter ${model} error:`, e.message);
                continue;
            }
        }
    }

    // Fallback to free APIs
    const freeApis = [
        `https://api.siputzx.my.id/api/ai/gemini-pro?content=${encodeURIComponent(userMessage)}`,
        `https://vapis.my.id/api/gemini?q=${encodeURIComponent(userMessage)}`,
        `https://zellapi.autos/ai/chatbot?text=${encodeURIComponent(userMessage)}`
    ];

    for (const apiUrl of freeApis) {
        try {
            const response = await fetch(apiUrl, { timeout: 30000 });
            const data = await response.json();
            
            if (data.message || data.data || data.answer || data.result) {
                return (data.message || data.data || data.answer || data.result).trim();
            }
        } catch (e) {
            continue;
        }
    }

    return null;
}

module.exports = { 
    execute: handleChatbotCommand,
    handleChatbotCommand, 
    handleChatbotResponse 
};
