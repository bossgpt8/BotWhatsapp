
async function runtimeCommand(sock, chatId, message) {
    const seconds = process.uptime();
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor(seconds % (3600 * 24) / 3600);
    const m = Math.floor(seconds % 3600 / 60);
    const s = Math.floor(seconds % 60);
    
    const uptime = `${d}d ${h}h ${m}m ${s}s`;
    
    await sock.sendMessage(chatId, { 
        text: `╭━━〔 ⏱️ *SYSTEM RUNTIME* 〕━━╮\n┃\n┃ 🚀 *Uptime:* ${uptime}\n┃ ⚡ *Status:* Operational\n┃\n╰━━━━━━━━━━━━━━━━━━━╯`,
        contextInfo: {
            externalAdReply: {
                title: "BOSS UNIT - SYSTEM STATS",
                body: `System has been online for ${uptime}`,
                thumbnailUrl: "https://files.catbox.moe/p94pgh.jpg",
                mediaType: 1
            }
        }
    }, { quoted: message });
}

module.exports = runtimeCommand;
