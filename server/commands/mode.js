const fs = require('fs');
const path = require('path');

const isOwnerOrSudo = require('../lib/isOwner');

async function modeCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const isOwner = await isOwnerOrSudo(senderId, sock, chatId);
        const isFromMe = message.key?.fromMe || false;
        
        if (!isFromMe && !isOwner) {
            await sock.sendMessage(chatId, { text: '❌ Only bot owner can use this command!' }, { quoted: message });
            return;
        }

        // Use the same data directory as other commands
        const dataDir = path.join(__dirname, '..', 'data');
        const modeFile = path.join(dataDir, 'messageCount.json');
        
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }

        let modeData = { isPublic: true };
        if (fs.existsSync(modeFile)) {
            try {
                modeData = JSON.parse(fs.readFileSync(modeFile, 'utf-8'));
            } catch (e) {}
        }

        const option = args && args.length > 0 ? args[0].toLowerCase() : '';

        if (option === 'public' || option === 'pub') {
            modeData.isPublic = true;
            fs.writeFileSync(modeFile, JSON.stringify(modeData, null, 2));
            await sock.sendMessage(chatId, { 
                text: '🌐 *Bot Mode: PUBLIC*\n\nAnyone can now use the bot commands.'
            }, { quoted: message });
        } else if (option === 'private' || option === 'priv') {
            modeData.isPublic = false;
            fs.writeFileSync(modeFile, JSON.stringify(modeData, null, 2));
            await sock.sendMessage(chatId, { 
                text: '🔒 *Bot Mode: PRIVATE*\n\nOnly owner and sudo users can use the bot.'
            }, { quoted: message });
        } else {
            const currentMode = modeData.isPublic ? '🌐 Public' : '🔒 Private';
            await sock.sendMessage(chatId, { 
                text: `*🤖 BOT MODE*\n\nCurrent Mode: ${currentMode}\n\n*Usage:*\n• .mode public - Everyone can use\n• .mode private - Only owner can use`
            }, { quoted: message });
        }
    } catch (error) {
        console.error('Error in mode command:', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to change mode.' }, { quoted: message });
    }
}

module.exports = modeCommand;
