const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

async function playCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const searchQuery = args && args.length > 0 ? args.join(' ').trim() : '';
        
        if (!searchQuery) {
            return await sock.sendMessage(chatId, { 
                text: "🎵 What song do you want to download?\n\nUsage: .play <song name>"
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, {
            text: "⏳ _Please wait, your download is in progress..._"
        }, { quoted: message });

        const tmpDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
        const fileName = `play_${Date.now()}.mp3`;
        const filePath = path.join(tmpDir, fileName);

        const command = `yt-dlp -x --audio-format mp3 --add-metadata --embed-thumbnail --output "${filePath}" "ytsearch1:${searchQuery}"`;
        
        exec(command, async (error, stdout, stderr) => {
            if (error) {
                console.error('yt-dlp error:', error);
                return await sock.sendMessage(chatId, { text: "❌ Download failed." }, { quoted: message });
            }

            // Get metadata using yt-dlp --print
            const metaCommand = `yt-dlp --print "%(title)s - %(uploader)s (%(view_count)s views)" "ytsearch1:${searchQuery}"`;
            exec(metaCommand, async (metaError, metaOut) => {
                const title = metaOut ? metaOut.trim() : "song.mp3";
                
                await sock.sendMessage(chatId, {
                    audio: { url: filePath },
                    mimetype: "audio/mpeg",
                    fileName: `${title}.mp3`
                }, { quoted: message });

                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });
        });

    } catch (error) {
        console.error('Error in play command:', error);
    }
}

module.exports = playCommand;
