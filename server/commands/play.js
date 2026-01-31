const yts = require('yt-search');
const axios = require('axios');

async function playCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const searchQuery = args && args.length > 0 ? args.join(' ').trim() : '';
        
        if (!searchQuery) {
            return await sock.sendMessage(chatId, { 
                text: "🎵 What song do you want to download?\n\nUsage: .play <song name>"
            }, { quoted: message });
        }

        const { videos } = await yts(searchQuery);
        if (!videos || videos.length === 0) {
            return await sock.sendMessage(chatId, { 
                text: "❌ No songs found for: " + searchQuery
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, {
            text: "⏳ _Please wait, your download is in progress..._"
        }, { quoted: message });

        const video = videos[0];
        const urlYt = video.url;

        const apis = [
            `https://api.siputzx.my.id/api/dwnld/ytmp3?url=${encodeURIComponent(urlYt)}`,
            `https://apis-keith.vercel.app/download/dlmp3?url=${encodeURIComponent(urlYt)}`,
            `https://api.lolhuman.xyz/api/ytaudio?apikey=free&url=${encodeURIComponent(urlYt)}`
        ];

        let audioUrl = null;
        let title = video.title;

        for (const apiUrl of apis) {
            try {
                const response = await axios.get(apiUrl, { timeout: 30000 });
                const data = response.data;
                
                if (data.status && data.data?.dl) {
                    audioUrl = data.data.dl;
                    title = data.data.title || title;
                    break;
                } else if (data.result?.downloadUrl) {
                    audioUrl = data.result.downloadUrl;
                    title = data.result.title || title;
                    break;
                } else if (data.result?.link) {
                    audioUrl = data.result.link;
                    break;
                }
            } catch (e) {
                continue;
            }
        }

        if (!audioUrl) {
            return await sock.sendMessage(chatId, { 
                text: `🎵 *${title}*\n\n📎 Link: ${urlYt}\n\n❌ Audio download APIs are currently unavailable. Please try the link directly.`
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, {
            audio: { url: audioUrl },
            mimetype: "audio/mpeg",
            fileName: `${title}.mp3`
        }, { quoted: message });

    } catch (error) {
        console.error('Error in play command:', error);
        await sock.sendMessage(chatId, { 
            text: "❌ Download failed. Please try again later."
        }, { quoted: message });
    }
}

module.exports = playCommand;
