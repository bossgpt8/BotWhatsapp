const BOT_IMAGE =
    "https://raw.githubusercontent.com/bossgpt8/BossAI/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

async function runtimeCommand(
    sock,
    chatId,
    senderId,
    mentionedJids,
    message,
    args,
) {
    try {
        const seconds = process.uptime();
        const d = Math.floor(seconds / (3600 * 24));
        const h = Math.floor((seconds % (3600 * 24)) / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);

        const uptime = `${d}d ${h}h ${m}m ${s}s`;

        await sock.sendMessage(
            chatId,
            {
                image: { url: BOT_IMAGE },
                caption: `╭━━〔 ⏱️ *SYSTEM RUNTIME* 〕━━╮
┃
┃ 🚀 *Uptime:* ${uptime}
┃ ⚡ *Status:* Operational
┃
╰━━━━━━━━━━━━━━━━━━━╯`,
            },
            { quoted: message },
        );
    } catch (error) {
        console.error("Error in runtime command:", error);
        await sock.sendMessage(
            chatId,
            { text: "❌ Failed to get runtime." },
            { quoted: message },
        );
    }
}

module.exports = runtimeCommand;
