const settings = require('../settings');
const fs = require('fs');
const path = require('path');

async function helpCommand(sock, chatId, message) {
    const helpMessage = `╭━━〔 ⚔️ *BOSS UNIT* ⚔️ 〕━━╮
┃  *COMMAND CENTER* 
┃  Version: \`${settings.version || '3.0.0'}\`
┃  Owner: \`${settings.botOwner || 'Israel'}\`
╰━━━━━━━━━━━━━━━━━━━╯

*🔥 COMMAND LIST*

╭━━━〔 🌐 *GENERAL* 〕━━━╮
┃ ⚔️ .help / .menu
┃ ⚔️ .ping
┃ ⚔️ .alive
┃ ⚔️ .owner
┃ ⚔️ .runtime
┃ ⚔️ .uptime
┃ ⚔️ .joke
┃ ⚔️ .quote
┃ ⚔️ .fact
┃ ⚔️ .weather <city>
┃ ⚔️ .news
┃ ⚔️ .lyrics <title>
┃ ⚔️ .8ball <question>
┃ ⚔️ .jid / .url
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 👮 *ADMIN* 〕━━━╮
┃ ⚔️ .ban / .kick
┃ ⚔️ .promote / .demote
┃ ⚔️ .mute / .unmute
┃ ⚔️ .delete / .warn
┃ ⚔️ .warnings
┃ ⚔️ .antilink / .antitag
┃ ⚔️ .antibadword
┃ ⚔️ .welcome / .goodbye
┃ ⚔️ .tagall / .hidetag
┃ ⚔️ .chatbot
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🔒 *OWNER* 〕━━━╮
┃ ⚔️ .mode <pub/priv>
┃ ⚔️ .clearsession
┃ ⚔️ .antidelete
┃ ⚔️ .update / .settings
┃ ⚔️ .autoread / .anticall
┃ ⚔️ .autostatus
┃ ⚔️ .autotyping
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🤖 *AI* 〕━━━╮
┃ ⚔️ .gpt / .gemini
┃ ⚔️ .imagine / .flux
┃ ⚔️ .sora
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🎨 *STAMP/IMG* 〕━━━╮
┃ ⚔️ .sticker / .crop
┃ ⚔️ .removebg / .remini
┃ ⚔️ .blur / .simage
┃ ⚔️ .meme / .take
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 📥 *DOWNLOAD* 〕━━━╮
┃ ⚔️ .play / .song
┃ ⚔️ .tiktok / .facebook
┃ ⚔️ .instagram
┃ ⚔️ .video / .ytmp4
┃ ⚔️ .spotify
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🎮 *GAMES* 〕━━━╮
┃ ⚔️ .tictactoe / .trivia
┃ ⚔️ .hangman / .truth
┃ ⚔️ .dare
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🎯 *FUN* 〕━━━╮
┃ ⚔️ .compliment / .insult
┃ ⚔️ .flirt / .shayari
┃ ⚔️ .ship / .simp
┃ ⚔️ .wasted / .stupid
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🔤 *TEXTMAKER* 〕━━━╮
┃ ⚔️ .neon / .glitch
┃ ⚔️ .matrix / .fire
┃ ⚔️ .hacker / .thunder
┃ ⚔️ .ice / .snow
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🧩 *MISC* 〕━━━╮
┃ ⚔️ .heart / .horny
┃ ⚔️ .tweet / .passed
┃ ⚔️ .jail / .triggered
┃ ⚔️ .nom / .kiss / .hug
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 💻 *GITHUB* 〕━━━╮
┃ ⚔️ .git / .repo
┃ ⚔️ .sc / .script
╰━━━━━━━━━━━━━━━━━━━╯

*💡 Tip: Use the commands with prefix '.'*
*Powered by Boss Unit*`;

    try {
        await sock.sendMessage(chatId, {
            text: helpMessage,
            contextInfo: {
                externalAdReply: {
                    title: "BOSS UNIT COMMAND CENTER",
                    body: "Choose a command from the list above",
                    thumbnailUrl: "https://files.catbox.moe/p94pgh.jpg",
                    mediaType: 1,
                    showAdAttribution: true
                }
            }
        },{ quoted: message });
    } catch (error) {
        console.error('Error in help command:', error);
        await sock.sendMessage(chatId, { text: helpMessage });
    }
}

module.exports = helpCommand;