const settings = require('../settings');

const BOT_IMAGE = "https://raw.githubusercontent.com/bossgpt8/Boss-Unit-bot/refs/heads/main/file_00000000055471f494730c8bc5e74b5a.png";

async function helpCommand(sock, chatId, senderId, mentionedJids, message, args) {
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
┃ ⚔️ .runtime / .uptime
┃ ⚔️ .joke / .quote / .fact
┃ ⚔️ .weather <city>
┃ ⚔️ .news / .lyrics <title>
┃ ⚔️ .8ball <question>
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 👮 *ADMIN* 〕━━━╮
┃ ⚔️ .ban / .kick / .unban
┃ ⚔️ .promote / .demote
┃ ⚔️ .mute / .unmute
┃ ⚔️ .delete / .warn
┃ ⚔️ .warnings
┃ ⚔️ .antilink / .antitag
┃ ⚔️ .antibadword
┃ ⚔️ .welcome / .goodbye
┃ ⚔️ .tagall / .hidetag
┃ ⚔️ .chatbot / .vv
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🔒 *OWNER* 〕━━━╮
┃ ⚔️ .mode <pub/priv>
┃ ⚔️ .public / .private
┃ ⚔️ .clearsession
┃ ⚔️ .antidelete
┃ ⚔️ .update / .settings
┃ ⚔️ .autoread / .anticall
┃ ⚔️ .autostatus
┃ ⚔️ .autotyping / .sudo
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🤖 *AI* 〕━━━╮
┃ ⚔️ .ai / .gpt
┃ ⚔️ .imagine / .sora
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🎨 *STAMP/IMG* 〕━━━╮
┃ ⚔️ .sticker / .s
┃ ⚔️ .removebg / .remini
┃ ⚔️ .blur / .simage
┃ ⚔️ .meme / .take
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 📥 *DOWNLOAD* 〕━━━╮
┃ ⚔️ .play / .song / .video
┃ ⚔️ .tiktok / .facebook
┃ ⚔️ .instagram / .spotify
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🎮 *GAMES* 〕━━━╮
┃ ⚔️ .tictactoe / .trivia
┃ ⚔️ .hangman / .truth
┃ ⚔️ .dare / .8ball
╰━━━━━━━━━━━━━━━━━━━╯

╭━━━〔 🎯 *FUN* 〕━━━╮
┃ ⚔️ .compliment / .insult
┃ ⚔️ .flirt / .shayari
┃ ⚔️ .ship / .simp
┃ ⚔️ .wasted / .stupid
╰━━━━━━━━━━━━━━━━━━━╯

*💡 Tip: Use the commands with prefix '.'*
*Powered by Boss Unit*`;

    try {
        await sock.sendMessage(chatId, {
            image: { url: BOT_IMAGE },
            caption: helpMessage
        }, { quoted: message });
    } catch (error) {
        console.error('Error in help command:', error);
        await sock.sendMessage(chatId, { text: helpMessage }, { quoted: message });
    }
}

module.exports = helpCommand;
