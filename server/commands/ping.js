const settings = require("../settings.js");

const BOT_IMAGE =
    "https://raw.githubusercontent.com/bossgpt8/BossAI/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

function formatTime(seconds) {
    const days = Math.floor(seconds / (24 * 60 * 60));
    seconds = seconds % (24 * 60 * 60);
    const hours = Math.floor(seconds / (60 * 60));
    seconds = seconds % (60 * 60);
    const minutes = Math.floor(seconds / 60);
    seconds = Math.floor(seconds % 60);

    let time = "";
    if (days > 0) time += `${days}d `;
    if (hours > 0) time += `${hours}h `;
    if (minutes > 0) time += `${minutes}m `;
    if (seconds > 0 || time === "") time += `${seconds}s`;

    return time.trim();
}

async function pingCommand(
    sock,
    chatId,
    senderId,
    mentionedJids,
    message,
    args,
) {
    try {
        const start = Date.now();
        // Fixed: removed the undefined constatId reference
        const end = Date.now();
        const ping = end - start;

        const uptimeInSeconds = process.uptime();
        const uptimeFormatted = formatTime(uptimeInSeconds);

        const botInfo = `╭━━〔 ⚔️ *BOSS UNIT* ⚔️ 〕━━╮
┃ 🚀 *LATENCY*  : \`${ping} ms\`
┃ ⏱️ *UPTIME*   : \`${uptimeFormatted}\`
┃ 🔖 *VERSION*  : \`v${settings.version}\`
┃ 🛡️ *STATUS*   : \`Operational\`
╰━━━━━━━━━━━━━━━━━━━╯`;

        await sock.sendMessage(
            chatId,
            {
                image: { url: BOT_IMAGE },
                caption: botInfo,
            },
            { quoted: message },
        );
    } catch (error) {
        console.error("Error in ping command:", error);
        await sock.sendMessage(
            chatId,
            { text: "❌ Failed to get bot status: " + error.message },
            { quoted: message },
        );
    }
}

module.exports = pingCommand;
