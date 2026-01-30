const fs = require('fs');
const path = require('path');
const isOwnerOrSudo = require('../lib/isOwner');

function readJsonSafe(filePath, fallback) {
    try {
        if (fs.existsSync(filePath)) {
            const txt = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(txt);
        }
    } catch (_) {}
    return fallback;
}

async function settingsCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const isOwner = await isOwnerOrSudo(senderId, sock, chatId);
        const isFromMe = message.key?.fromMe || false;
        
        if (!isFromMe && !isOwner) {
            await sock.sendMessage(chatId, { text: '❌ Only bot owner can use this command!' }, { quoted: message });
            return;
        }

        const isGroup = chatId.endsWith('@g.us');
        const dataDir = path.join(__dirname, '..', 'data');

        const mode = readJsonSafe(path.join(dataDir, 'messageCount.json'), { isPublic: true });
        const autoStatus = readJsonSafe(path.join(dataDir, 'autoStatus.json'), { enabled: false });
        const autoread = readJsonSafe(path.join(dataDir, 'autoread.json'), { enabled: false });
        const autotyping = readJsonSafe(path.join(dataDir, 'autotyping.json'), { enabled: false });
        const pmblocker = readJsonSafe(path.join(dataDir, 'pmblocker.json'), { enabled: false });
        const anticall = readJsonSafe(path.join(dataDir, 'anticall.json'), { enabled: false });
        const userGroupData = readJsonSafe(path.join(dataDir, 'userGroupData.json'), {
            antilink: {}, antibadword: {}, welcome: {}, goodbye: {}, chatbot: {}, antitag: {}
        });

        const lines = [];
        lines.push('*📊 BOT SETTINGS*');
        lines.push('');
        lines.push(`• Mode: ${mode.isPublic === false ? '🔒 Private' : '🌐 Public'}`);
        lines.push(`• Auto Status: ${autoStatus.enabled ? '✅ ON' : '❌ OFF'}`);
        lines.push(`• Autoread: ${autoread.enabled ? '✅ ON' : '❌ OFF'}`);
        lines.push(`• Autotyping: ${autotyping.enabled ? '✅ ON' : '❌ OFF'}`);
        lines.push(`• PM Blocker: ${pmblocker.enabled ? '✅ ON' : '❌ OFF'}`);
        lines.push(`• Anticall: ${anticall.enabled ? '✅ ON' : '❌ OFF'}`);
        
        if (isGroup) {
            const groupId = chatId;
            lines.push('');
            lines.push('*📋 GROUP SETTINGS*');
            lines.push(`• Antilink: ${userGroupData.antilink?.[groupId] ? '✅ ON' : '❌ OFF'}`);
            lines.push(`• Antibadword: ${userGroupData.antibadword?.[groupId] ? '✅ ON' : '❌ OFF'}`);
            lines.push(`• Welcome: ${userGroupData.welcome?.[groupId] ? '✅ ON' : '❌ OFF'}`);
            lines.push(`• Goodbye: ${userGroupData.goodbye?.[groupId] ? '✅ ON' : '❌ OFF'}`);
            lines.push(`• Chatbot: ${userGroupData.chatbot?.[groupId] ? '✅ ON' : '❌ OFF'}`);
            lines.push(`• Antitag: ${userGroupData.antitag?.[groupId]?.enabled ? '✅ ON' : '❌ OFF'}`);
        }

        await sock.sendMessage(chatId, { text: lines.join('\n') }, { quoted: message });
    } catch (error) {
        console.error('Error in settings command:', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to read settings.' }, { quoted: message });
    }
}

module.exports = settingsCommand;
