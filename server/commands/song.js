const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

async function songCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const searchQuery = args && args.length > 0 ? args.join(' ').trim() : '';
        
        if (!searchQuery) {
            return await sock.sendMessage(chatId, { 
                text: "🎵 What song do you want to download?\n\nUsage: .song <song name>"
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, {
            text: "⏳ _Downloading song..._"
        }, { quoted: message });

        const tmpDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
        const filePath = path.join(tmpDir, `song_${Date.now()}.mp3`);

        const command = `yt-dlp -x --audio-format mp3 --output "${filePath}" "ytsearch1:${searchQuery}"`;
        
        exec(command, async (error) => {
            if (error) {
                return await sock.sendMessage(chatId, { text: "❌ Song download failed." }, { quoted: message });
            }

            await sock.sendMessage(chatId, {
                audio: { url: filePath },
                mimetype: "audio/mpeg",
                fileName: `song.mp3`
            }, { quoted: message });

            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });

    } catch (error) {
        console.error('Error in song command:', error);
    }
}

module.exports = songCommand;