const BOT_IMAGE =
    "https://raw.githubusercontent.com/bossgpt8/BossAI/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

async function uptimeCommand(
    sock,
    chatId,
    senderId,
    mentionedJids,
    message,
    args,
) {
    try {
        const uptimeSeconds = process.uptime();
        const d = Math.floor(uptimeSeconds / (3600 * 24));
        const h = Math.floor((uptimeSeconds % (3600 * 24)) / 3600);
        const m = Math.floor((uptimeSeconds % 3600) / 60);
        const s = Math.floor(uptimeSeconds % 60);

        const uptime = `${d}d ${h}h ${m}m ${s}s`;

        await sock.sendMessage(
            chatId,
            {
                image: { url: BOT_IMAGE },
                caption: `╭━━〔 ⏱️ *BOT UPTIME* 〕━━╮
┃
┃ 🕐 *Runtime:* ${uptime}
┃ ⚡ *Status:* Online
┃
╰━━━━━━━━━━━━━━━━━━━╯`,
            },
            { quoted: message },
        );
    } catch (error) {
        console.error("Error in uptime command:", error);
        await sock.sendMessage(
            chatId,
            { text: "❌ Failed to get uptime." },
            { quoted: message },
        );
    }
}

module.exports = uptimeCommand;
