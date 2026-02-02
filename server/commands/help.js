const settings = require('../settings');

const BOT_IMAGE = "https://raw.githubusercontent.com/bossgpt8/Boss-Unit-bot/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

async function helpCommand(sock, chatId, senderId, mentionedJids, message) {
  try {
    await sock.sendMessage(
      chatId,
      {
        image: { url: BOT_IMAGE },
        caption: `⚔️ *BOSS UNIT HELP*

📦 Version: ${settings.version || '3.0.0'}
👑 Owner: ${settings.botOwner || 'Israel'}

👇 Select a category below`,
        footer: 'Boss Unit • Smart WhatsApp Bot',
        buttons: [
          { buttonId: 'help_general', buttonText: { displayText: '🌐 General' }, type: 1 },
          { buttonId: 'help_admin', buttonText: { displayText: '👮 Admin' }, type: 1 },
          { buttonId: 'help_ai', buttonText: { displayText: '🤖 AI' }, type: 1 },
          { buttonId: 'help_download', buttonText: { displayText: '📥 Downloads' }, type: 1 },
          { buttonId: 'help_fun', buttonText: { displayText: '🎯 Fun & Games' }, type: 1 }
        ],
        headerType: 4
      },
      { quoted: message }
    );
  } catch (err) {
    console.error('Help error:', err);
  }
}

async function sendGeneralHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🌐 *GENERAL COMMANDS*

🆘 .help / .menu
📡 .ping
💓 .alive
👑 .owner
⏱️ .runtime / .uptime
😂 .joke   ✨ .quote   📘 .fact
🌦️ .weather <city>
📰 .news   🎵 .lyrics
🎱 .8ball`
  }, { quoted: message });
}

async function sendAdminHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `👮 *ADMIN COMMANDS*

🚫 .ban   👢 .kick   ♻️ .unban
⬆️ .promote   ⬇️ .demote
🔇 .mute   🔊 .unmute
🗑️ .delete   ⚠️ .warn
🔗 .antilink   🏷️ .antitag
👋 .welcome   👋 .goodbye
📢 .tagall   👻 .hidetag`
  }, { quoted: message });
}

async function sendAIHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🤖 *AI COMMANDS*

🧠 .ai
💬 .gpt
🎨 .imagine
🚀 .sora`
  }, { quoted: message });
}

async function sendDownloadHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `📥 *DOWNLOAD COMMANDS*

🎶 .play   🎵 .song
🎬 .video
🎵 .tiktok
📘 .facebook
📸 .instagram
🎧 .spotify`
  }, { quoted: message });
}

async function sendFunHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🎯 *FUN & GAMES*

❌⭕ .tictactoe
🧠 .trivia
🪢 .hangman
😈 .truth   😜 .dare
💖 .compliment
😈 .insult
😘 .flirt
💞 .ship`
  }, { quoted: message });
}

module.exports = {
  execute: helpCommand,
  sendGeneralHelp,
  sendAdminHelp,
  sendAIHelp,
  sendDownloadHelp,
  sendFunHelp
};