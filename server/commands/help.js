const settings = require("../settings");

const BOT_IMAGE =
  "https://raw.githubusercontent.com/bossgpt8/BossAI/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

async function helpCommand(sock, chatId, message) {
  const helpMessage = `
✨💎✨╔══════════════════╗✨💎✨
✨💎✨║🤖 *BOSS UNIT* 🤖 ║✨💎✨
✨💎✨╚══════════════════╝✨💎✨
📦 Version: ${settings.version || "2.0.0"}
👑 Owner: ${settings.botOwner || "Israel"}

🌐 *GENERAL*
🆘 .help / .menu
📡 .ping
💓 .alive
👑 .owner
⏱️ .runtime / .uptime
😂 .joke  ✨ .quote  📘 .fact
🌦️ .weather <city>
📰 .news  🎵 .lyrics
🎱 .8ball

👮 *ADMIN*
🚫 .ban   👢 .kick   ♻️ .unban
⬆️ .promote   ⬇️ .demote
🔇 .mute   🔊 .unmute
🗑️ .delete   ⚠️ .warn
🔗 .antilink   🏷️ .antitag
👋 .welcome   👋 .goodbye
📢 .tagall   👻 .hidetag

🤖 *AI*
🧠 .ai   💬 .gpt
🎨 .imagine   🚀 .sora

📥 *DOWNLOADS*
🎶 .play   🎵 .song
🎬 .video
🎵 .tiktok
📘 .facebook
📸 .instagram
🎧 .spotify

🎯 *FUN*
💖 .compliment
😈 .insult
😘 .flirt
💞 .ship

💡 *Use commands with prefix "."*
*Powered by Boss Unit* ✨🤖✨
`;

  try {
    await sock.sendMessage(
      chatId,
      {
        image: { url: BOT_IMAGE },
        caption: helpMessage,
      },
      { quoted: message },
    );
  } catch (err) {
    console.error("Help command error:", err);
    await sock.sendMessage(chatId, { text: helpMessage });
  }
}

module.exports = helpCommand;
