const { ttdl } = require("ruhend-scraper");
const axios = require('axios');

const processedMessages = new Set();

async function tiktokCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        if (processedMessages.has(message.key.id)) return;
        processedMessages.add(message.key.id);
        setTimeout(() => processedMessages.delete(message.key.id), 5 * 60 * 1000);

        const url = args && args.length > 0 ? args.join(' ').trim() : '';
        
        if (!url) {
            return await sock.sendMessage(chatId, { 
                text: "📥 *TikTok Downloader*\n\nUsage: .tiktok <link>\nExample: .tiktok https://vm.tiktok.com/..."
            }, { quoted: message });
        }

        const tiktokPatterns = [
            /https?:\/\/(?:www\.)?tiktok\.com\//,
            /https?:\/\/(?:vm\.)?tiktok\.com\//,
            /https?:\/\/(?:vt\.)?tiktok\.com\//,
            /https?:\/\/(?:www\.)?tiktok\.com\/@/
        ];

        const isValidUrl = tiktokPatterns.some(pattern => pattern.test(url));
        
        if (!isValidUrl) {
            return await sock.sendMessage(chatId, { 
                text: "❌ That is not a valid TikTok link."
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, { react: { text: '🔄', key: message.key } });
        await sock.sendMessage(chatId, { text: '⏳ Downloading TikTok video...' }, { quoted: message });

        const apis = [
            `https://api.siputzx.my.id/api/d/tiktok?url=${encodeURIComponent(url)}`,
            `https://api.hanggts.xyz/download/tiktok?url=${encodeURIComponent(url)}`,
            `https://vapis.my.id/api/tiktok?url=${encodeURIComponent(url)}`
        ];

        let videoUrl = null;
        let title = "TikTok Video";

        for (const apiUrl of apis) {
            try {
                const response = await axios.get(apiUrl, { timeout: 15000 });
                const d = response.data;
                if (d.status || d.success || d.data) {
                    videoUrl = d.data?.urls?.[0] || d.data?.video_url || d.result?.video || d.url || d.data?.url;
                    title = d.data?.metadata?.title || d.result?.title || d.data?.title || title;
                    if (videoUrl) break;
                }
            } catch (e) { continue; }
        }

        if (!videoUrl) {
            try {
                const downloadData = await ttdl(url);
                if (downloadData?.data?.length > 0) {
                    for (const media of downloadData.data.slice(0, 5)) {
                        if (media.type === 'video' || /\.(mp4|mov)$/i.test(media.url)) {
                            videoUrl = media.url;
                            break;
                        }
                    }
                }
            } catch (e) {}
        }

        if (videoUrl) {
            await sock.sendMessage(chatId, {
                video: { url: videoUrl },
                mimetype: "video/mp4",
                caption: `📥 *Downloaded by Boss MD*\n\n📝 ${title}`
            }, { quoted: message });
            return;
        }

        await sock.sendMessage(chatId, { 
            text: "❌ Failed to download TikTok video. Please try again with a different link."
        }, { quoted: message });

    } catch (error) {
        console.error('Error in TikTok command:', error);
        await sock.sendMessage(chatId, { 
            text: "❌ An error occurred. Please try again later."
        }, { quoted: message });
    }
}

module.exports = tiktokCommand;
