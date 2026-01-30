const axios = require('axios');
const yts = require('yt-search');

const AXIOS_DEFAULTS = {
    timeout: 60000,
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*'
    }
};

async function tryRequest(getter, attempts = 3) {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            return await getter();
        } catch (err) {
            lastError = err;
            if (attempt < attempts) {
                await new Promise(r => setTimeout(r, 1000 * attempt));
            }
        }
    }
    throw lastError;
}

async function downloadAudioBuffer(url) {
    try {
        const response = await axios.get(url, {
            ...AXIOS_DEFAULTS,
            responseType: 'arraybuffer',
            maxContentLength: 50 * 1024 * 1024
        });
        return Buffer.from(response.data);
    } catch (e) {
        throw e;
    }
}

async function getAudioDownload(youtubeUrl) {
    const apis = [
        async () => {
            const res = await axios.get(`https://api.yupra.my.id/api/downloader/ytmp3?url=${encodeURIComponent(youtubeUrl)}`, AXIOS_DEFAULTS);
            if (res?.data?.success && res?.data?.data?.download_url) {
                return { url: res.data.data.download_url, title: res.data.data.title, thumb: res.data.data.thumbnail };
            }
            throw new Error('No data');
        },
        async () => {
            const res = await axios.get(`https://okatsu-rolezapiiz.vercel.app/downloader/ytmp3?url=${encodeURIComponent(youtubeUrl)}`, AXIOS_DEFAULTS);
            if (res?.data?.dl) {
                return { url: res.data.dl, title: res.data.title, thumb: res.data.thumb };
            }
            throw new Error('No data');
        },
        async () => {
            const res = await axios.get(`https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(youtubeUrl)}`, AXIOS_DEFAULTS);
            if (res?.data?.data?.dl) {
                return { url: res.data.data.dl, title: res.data.data.title };
            }
            throw new Error('No data');
        }
    ];

    for (const api of apis) {
        try {
            return await tryRequest(api);
        } catch (e) {
            continue;
        }
    }
    throw new Error('All APIs failed');
}

async function songCommand(sock, chatId, senderId, mentionedJids, message, args) {
    try {
        const searchQuery = args && args.length > 0 ? args.join(' ').trim() : '';
        
        if (!searchQuery) {
            await sock.sendMessage(chatId, { text: '🎵 *Song Downloader*\n\nUsage: .song <song name or YouTube link>\nExample: .song Calm Down by Rema' }, { quoted: message });
            return;
        }

        let video;
        if (searchQuery.includes('youtube.com') || searchQuery.includes('youtu.be')) {
            video = { url: searchQuery, title: 'Song', thumbnail: null, timestamp: 'N/A' };
        } else {
            const search = await yts(searchQuery);
            if (!search || !search.videos.length) {
                await sock.sendMessage(chatId, { text: '❌ No results found.' }, { quoted: message });
                return;
            }
            video = search.videos[0];
        }

        if (video.thumbnail) {
            await sock.sendMessage(chatId, {
                image: { url: video.thumbnail },
                caption: `🎵 Downloading: *${video.title}*\n⏱ Duration: ${video.timestamp || video.duration?.timestamp || 'N/A'}`
            }, { quoted: message });
        } else {
            await sock.sendMessage(chatId, { text: `🎵 Downloading: *${video.title}*...` }, { quoted: message });
        }

        try {
            const audioData = await getAudioDownload(video.url);
            const audioUrl = audioData.url;

            // Download the audio as buffer first
            const audioBuffer = await downloadAudioBuffer(audioUrl);
            
            if (!audioBuffer || audioBuffer.length < 1000) {
                throw new Error('Audio buffer too small');
            }

            await sock.sendMessage(chatId, {
                audio: audioBuffer,
                mimetype: 'audio/mpeg',
                fileName: `${audioData.title || video.title || 'song'}.mp3`
            }, { quoted: message });

        } catch (downloadError) {
            console.error('Audio download error:', downloadError.message);
            
            // Fallback: send the link
            await sock.sendMessage(chatId, { 
                text: `🎵 *${video.title}*\n\n📎 Link: ${video.url}\n\n❌ Audio download APIs are currently unavailable. Please try the link directly.`
            }, { quoted: message });
        }

    } catch (err) {
        console.error('Song command error:', err);
        await sock.sendMessage(chatId, { text: '❌ Failed to download song. Please try again later.' }, { quoted: message });
    }
}

module.exports = songCommand;
