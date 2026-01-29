const fs = require('fs');
const path = require('path');
const isAdmin = require('../lib/isAdmin');

async function banCommand(sock, chatId, senderId, mentionedJids, message, args, quotedParticipant) {
    const isGroup = chatId.endsWith('@g.us');
    
    if (isGroup) {
        const { isSenderAdmin, isBotAdmin } = await isAdmin(sock, chatId, senderId);
        if (!isBotAdmin) {
            await sock.sendMessage(chatId, { text: '❌ Please make the bot an admin to use .ban' }, { quoted: message });
            return;
        }
        if (!isSenderAdmin && !message.key.fromMe) {
            await sock.sendMessage(chatId, { text: '❌ Only group admins can use .ban' }, { quoted: message });
            return;
        }
    } else {
        if (!message.key.fromMe) {
            await sock.sendMessage(chatId, { text: '❌ Only owner can use .ban in private chat' }, { quoted: message });
            return;
        }
    }

    let userToBan;
    
    if (mentionedJids && mentionedJids.length > 0) {
        userToBan = mentionedJids[0];
    } else if (quotedParticipant) {
        userToBan = quotedParticipant;
    } else if (message.message?.extendedTextMessage?.contextInfo?.participant) {
        userToBan = message.message.extendedTextMessage.contextInfo.participant;
    }
    
    if (!userToBan) {
        await sock.sendMessage(chatId, { 
            text: '❌ Please mention the user or reply to their message to ban!\n\nUsage: .ban @user'
        }, { quoted: message });
        return;
    }

    try {
        const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
        if (userToBan === botId) {
            await sock.sendMessage(chatId, { text: '❌ You cannot ban the bot account.' }, { quoted: message });
            return;
        }
    } catch {}

    try {
        const dataDir = path.join(process.cwd(), 'data');
        const bannedFile = path.join(dataDir, 'banned.json');
        
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
        
        let bannedUsers = [];
        if (fs.existsSync(bannedFile)) {
            bannedUsers = JSON.parse(fs.readFileSync(bannedFile, 'utf-8'));
        }
        
        if (!bannedUsers.includes(userToBan)) {
            bannedUsers.push(userToBan);
            fs.writeFileSync(bannedFile, JSON.stringify(bannedUsers, null, 2));
            
            await sock.sendMessage(chatId, { 
                text: `✅ Successfully banned @${userToBan.split('@')[0]}!`,
                mentions: [userToBan]
            });
        } else {
            await sock.sendMessage(chatId, { 
                text: `⚠️ @${userToBan.split('@')[0]} is already banned!`,
                mentions: [userToBan]
            });
        }
    } catch (error) {
        console.error('Error in ban command:', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to ban user!' }, { quoted: message });
    }
}

module.exports = banCommand;
