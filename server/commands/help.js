const settings = require('../settings');

const BOT_IMAGE = "https://raw.githubusercontent.com/bossgpt8/Boss-Unit-bot/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

async function helpCommand(sock, chatId, senderId, mentionedJids, message, args) {
  try {
    const category = args && args[0] ? args[0].toLowerCase() : null;
    
    if (category === 'admin') {
      return sendAdminHelp(sock, chatId, message);
    } else if (category === 'ai') {
      return sendAIHelp(sock, chatId, message);
    } else if (category === 'download' || category === 'downloads') {
      return sendDownloadHelp(sock, chatId, message);
    } else if (category === 'fun' || category === 'games') {
      return sendFunHelp(sock, chatId, message);
    } else if (category === 'general') {
      return sendGeneralHelp(sock, chatId, message);
    } else if (category === 'owner') {
      return sendOwnerHelp(sock, chatId, message);
    } else if (category === 'sticker') {
      return sendStickerHelp(sock, chatId, message);
    } else if (category === 'tools') {
      return sendToolsHelp(sock, chatId, message);
    }

    const menuText = `╔═══════════════════╗
║   ⚔️ *BOSS UNIT BOT* ⚔️   
╠═══════════════════╣
║ 📦 Version: ${settings.version || '3.0.0'}
║ 👑 Owner: ${settings.botOwner || 'Israel'}
║ ⏱️ Runtime: Active
╠═══════════════════╣
║      📋 *MENU CATEGORIES*
╠═══════════════════╣
║
║ 🌐 *.menu general*
║ General commands like ping, alive
║
║ 👮 *.menu admin*
║ Group admin commands
║
║ 🤖 *.menu ai*
║ AI-powered commands
║
║ 📥 *.menu download*
║ Media download commands
║
║ 🎯 *.menu fun*
║ Fun & games commands
║
║ 👑 *.menu owner*
║ Bot owner commands
║
║ 🎨 *.menu sticker*
║ Sticker creation commands
║
║ 🔧 *.menu tools*
║ Utility tools
║
╠═══════════════════╣
║ 💡 *Example:* .menu admin
║ 📱 *Prefix:* . (dot)
╚═══════════════════╝

_Type a category to see commands_`;

    await sock.sendMessage(
      chatId,
      {
        image: { url: BOT_IMAGE },
        caption: menuText
      },
      { quoted: message }
    );
  } catch (err) {
    console.error('Help error:', err);
    await sock.sendMessage(chatId, { 
      text: `❌ Error loading menu. Try: .menu general` 
    }, { quoted: message });
  }
}

async function sendGeneralHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🌐 *GENERAL COMMANDS*

📋 *Information*
├ .help / .menu - Show this menu
├ .ping - Check bot response
├ .alive - Check if bot is active
├ .owner - Show bot owner info
├ .runtime / .uptime - Bot uptime
└ .update - Check for updates

🎭 *Entertainment*
├ .joke - Get a random joke
├ .quote - Get an inspiring quote
├ .fact - Random interesting fact
├ .news - Latest news headlines
├ .lyrics <song> - Get song lyrics
└ .8ball <question> - Magic 8 ball

🌦️ *Utilities*
├ .weather <city> - Weather info
├ .translate <text> - Translate text
├ .tts <text> - Text to speech
└ .url <link> - Shorten URL`
  }, { quoted: message });
}

async function sendAdminHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `👮 *ADMIN COMMANDS*

👥 *Member Management*
├ .kick @user - Remove member
├ .ban @user - Ban from group
├ .unban @user - Unban member
├ .promote @user - Make admin
├ .demote @user - Remove admin
├ .mute - Mute group chat
├ .unmute - Unmute group chat
└ .warn @user - Warn a member

📢 *Announcements*
├ .tagall - Tag all members
├ .hidetag <msg> - Hidden tag all
├ .tag @users - Tag specific users
└ .mention <msg> - Mention with message

🛡️ *Protection*
├ .antilink on/off - Block links
├ .antibadword on/off - Block bad words
├ .antitag on/off - Prevent @all spam
└ .welcome on/off - Welcome messages

⚙️ *Group Settings*
├ .groupinfo - Group information
├ .setpp <image> - Set group picture
├ .resetlink - Reset group link
├ .delete - Delete bot message
└ .clear - Clear group chat`
  }, { quoted: message });
}

async function sendAIHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🤖 *AI COMMANDS*

💬 *Chat AI*
├ .ai <prompt> - Chat with AI
├ .gpt <prompt> - GPT conversation
├ .chatbot on/off/all - Toggle chatbot
└ .character <name> - Set AI character

🎨 *Image Generation*
├ .imagine <prompt> - Generate image
├ .sora <prompt> - Advanced AI image
├ .remini <reply> - Enhance image
└ .removebg <reply> - Remove background

📝 *Text AI*
├ .translate <text> - Translate text
└ .tts <text> - Text to speech`
  }, { quoted: message });
}

async function sendDownloadHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `📥 *DOWNLOAD COMMANDS*

🎵 *Music*
├ .play <query> - Search & play music
├ .song <query> - Download as MP3
├ .spotify <url> - Spotify download
└ .lyrics <song> - Get song lyrics

🎬 *Video*
├ .video <query> - Download video
├ .yt <url> - YouTube download
└ .tiktok <url> - TikTok download

📱 *Social Media*
├ .instagram <url> - Instagram media
├ .facebook <url> - Facebook video
├ .igs <username> - IG story download
└ .github <user/repo> - GitHub info`
  }, { quoted: message });
}

async function sendFunHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🎯 *FUN & GAMES*

🎮 *Games*
├ .tictactoe @user - Play TicTacToe
├ .trivia - Trivia questions
├ .hangman - Word guessing game
└ .truth / .dare - Truth or dare

💕 *Social*
├ .ship @user @user - Ship two people
├ .compliment @user - Give compliment
├ .insult @user - Roast someone
├ .flirt - Get pickup line
└ .simp @user - Simp meter

🎲 *Random*
├ .8ball <question> - Magic 8 ball
├ .meme - Random meme
├ .anime - Random anime image
├ .wasted @user - Wasted effect
├ .stupid @user - Stupidometer
└ .gif <query> - Search for GIF`
  }, { quoted: message });
}

async function sendOwnerHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `👑 *OWNER COMMANDS*

⚙️ *Bot Settings*
├ .mode public/private - Bot mode
├ .autoread on/off - Auto read msgs
├ .autotyping on/off - Typing indicator
├ .autostatus on/off - View statuses
├ .anticall on/off - Reject calls
├ .antidelete on/off - Recover deleted
└ .pmblocker on/off - Block PMs

👥 *User Management*
├ .sudo add/remove @user - Add sudo
├ .staff add/remove @user - Add staff
├ .ban @user - Global ban
├ .unban @user - Global unban
└ .warnings @user - Check warnings

🔧 *Maintenance*
├ .clearsession - Clear sessions
├ .cleartmp - Clear temp files
├ .reboot - Restart bot
└ .settings - View all settings`
  }, { quoted: message });
}

async function sendStickerHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🎨 *STICKER COMMANDS*

📌 *Create Stickers*
├ .sticker / .s - Create sticker
├ .stickercrop - Crop to sticker
├ .stickertelegram <url> - TG sticker
├ .take <pack> <author> - Rename sticker
└ .attp <text> - Animated text sticker

🖼️ *Image Effects*
├ .simage - Sticker to image
├ .emojimix 😀+😎 - Mix emojis
├ .textmaker <style> <text> - Styled text
├ .img-blur - Blur image
└ .pies <image> - Add effects`
  }, { quoted: message });
}

async function sendToolsHelp(sock, chatId, message) {
  await sock.sendMessage(chatId, {
    text: `🔧 *TOOLS & UTILITIES*

🖼️ *Image Tools*
├ .remini - Enhance image quality
├ .removebg - Remove background
├ .img-blur - Blur image
└ .ss <url> - Website screenshot

🔗 *Link Tools*
├ .url <link> - Shorten URL
├ .viewonce / .vv - View once media
└ .topmembers - Active members list

📊 *Information*
├ .weather <city> - Weather info
├ .translate <text> - Translate
└ .github <user> - GitHub profile

📝 *Text Tools*
├ .tts <text> - Text to speech
└ .shayari - Random poetry`
  }, { quoted: message });
}

module.exports = {
  execute: helpCommand,
  sendGeneralHelp,
  sendAdminHelp,
  sendAIHelp,
  sendDownloadHelp,
  sendFunHelp,
  sendOwnerHelp,
  sendStickerHelp,
  sendToolsHelp
};