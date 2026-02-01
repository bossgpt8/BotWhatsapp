const settings = require("../settings");
const fs = require("fs");
const path = require("path");

const BOT_IMAGE =
    "https://raw.githubusercontent.com/bossgpt8/BossAI/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

async function aliveCommand(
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

        let mode = "PUBLIC";
        try {
            const modeFile = path.join(
                process.cwd(),
                "data",
                "messageCount.json",
            );
            if (fs.existsSync(modeFile)) {
                const modeData = JSON.parse(fs.readFileSync(modeFile, "utf-8"));
                mode = modeData.isPublic ? "PUBLIC" : "PRIVATE";
            }
        } catch (e) {}

        await sock.sendMessage(
            chatId,
            {
                image: { url: BOT_IMAGE },
                caption: `╭━━〔 ⚔️ *BOSS UNIT* ⚔️ 〕━━╮
┃ 🤖 *SYSTEM*  : \`ACTIVE\`
┃ 🔖 *VERSION* : \`${settings.version}\`
┃ ⏱️ *UPTIME*  : \`${uptime}\`
┃ 🛡️ *MODE*    : \`${mode}\`
╰━━━━━━━━━━━━━━━━━━━╯

*🔥 COMMAND CENTER IS LIVE*
Type *.menu* to access all features.

*Powered by Israel*`,
            },
            { quoted: message },
        );
    } catch (error) {
        console.error("Error in alive command:", error);
        await sock.sendMessage(
            chatId,
            { text: "Bot is alive and running!" },
            { quoted: message },
        );
    }
}

module.exports = aliveCommand;
