const settings = require('../settings');
const fs = require('fs');
const path = require('path');

async function helpCommand(sock, chatId, message) {
    const helpMessage = `╭━━〔 ⚔️ *BOSS UNIT* ⚔️ 〕━━╮
┃  *COMMAND CENTER* 
┃  Version: \`${settings.version || '3.0.0'}\`
┃  Owner: \`${settings.botOwner || 'Israel'}\`
╰━━━━━━━━━━━━━━━━━━━╯

*🔥 COMMAND LIST*

╭━━━〔 🌐 *GENERAL* 〕━━━╮
┃ ⚔️ .menu / .help
┃ ⚔️ .ping
┃ ⚔️ .alive
┃ ⚔️ .owner
┃ ⚔️ .stats
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 👮 *ADMIN* 〕━━━╮
┃ ⚔️ .kick / .ban
┃ ⚔️ .promote / .demote
┃ ⚔️ .mute / .unmute
┃ ⚔️ .tagall / .hidetag
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🤖 *AI* 〕━━━╮
┃ ⚔️ .gpt / .gemini
┃ ⚔️ .imagine / .flux
┃ ⚔️ .sora
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 📥 *DOWNLOAD* 〕━━━╮
┃ ⚔️ .play / .song
┃ ⚔️ .tiktok / .facebook
┃ ⚔️ .instagram
╰━━━━━━━━━━━━━━━━━━━╯

*💡 Tip: Use the commands with prefix '.'*
*Powered by Boss Unit*`;

    try {
        await sock.sendMessage(chatId, {
            text: helpMessage,
            contextInfo: {
                externalAdReply: {
                    title: "BOSS UNIT COMMAND CENTER",
                    body: "Choose a command from the list above",
                    thumbnailUrl: "https://files.catbox.moe/p94pgh.jpg",
                    mediaType: 1,
                    showAdAttribution: true
                }
            }
        },{ quoted: message });
    } catch (error) {
        console.error('Error in help command:', error);
        await sock.sendMessage(chatId, { text: helpMessage });
    }
}

module.exports = helpCommand;