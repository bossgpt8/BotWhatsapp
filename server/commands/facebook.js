const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

async function facebookCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const url = args && args.length > 0 ? args[0].trim() : '';
        
        if (!url || !url.includes('facebook.com')) {
            return await sock.sendMessage(chatId, { 
                text: "Please provide a Facebook video URL.\nExample: .fb https://www.facebook.com/..."
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, {
            text: "⏳ _Downloading Facebook video..._"
        }, { quoted: message });

        const tmpDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
        const filePath = path.join(tmpDir, `fb_${Date.now()}.mp4`);

        const command = `yt-dlp --output "${filePath}" "${url}"`;
        
        exec(command, async (error) => {
            if (error) {
                return await sock.sendMessage(chatId, { text: "❌ Facebook download failed." }, { quoted: message });
            }

            await sock.sendMessage(chatId, {
                video: { url: filePath },
                mimetype: "video/mp4",
                caption: "𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗗 𝗕𝗬 𝗕𝗢𝗦𝗦-𝗕𝗢𝗧"
            }, { quoted: message });

            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });

    } catch (error) {
        console.error('Error in FB command:', error);
    }
}

module.exports = facebookCommand;