
async function uptimeCommand(sock, chatId, message) {
    const uptimeSeconds = process.uptime();
    const uptimeString = new Date(uptimeSeconds * 1000).toISOString().substr(11, 8);
    
    await sock.sendMessage(chatId, { 
        text: `*BOSS BOT UPTIME:* ${uptimeString} ⚡`,
    }, { quoted: message });
}

module.exports = uptimeCommand;
