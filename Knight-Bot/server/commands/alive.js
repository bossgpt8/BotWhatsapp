const settings = require("../settings");
async function aliveCommand(sock, chatId, message) {
    try {
        const message1 = `╭━━〔 ⚔️ *BOSS UNIT* ⚔️ 〕━━╮\n` +
                       `┃ 🤖 *SYSTEM*  : \`ACTIVE\`\n` +
                       `┃ 🔖 *VERSION* : \`${settings.version}\`\n` +
                       `┃ 🛡️ *MODE*    : \`PUBLIC\`\n` +
                       `╰━━━━━━━━━━━━━━━━━━━╯\n\n` +
                       `*🔥 COMMAND CENTER IS LIVE*\n` +
                       `Type *.menu* to access all features.\n\n` +
                       `*Powered by Israel*`;

        await sock.sendMessage(chatId, {
            text: message1,
            contextInfo: {
                externalAdReply: {
                    title: "BOSS UNIT - ONLINE",
                    body: "System Status: Stable",
                    thumbnailUrl: "https://files.catbox.moe/p94pgh.jpg",
                    mediaType: 1,
                    showAdAttribution: true
                }
            }
        }, { quoted: message });
    } catch (error) {
        console.error('Error in alive command:', error);
        await sock.sendMessage(chatId, { text: 'Bot is alive and running!' }, { quoted: message });
    }
}

module.exports = aliveCommand;