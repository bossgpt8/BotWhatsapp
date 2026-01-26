const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

async function viewonceCommand(sock, chatId, message) {
    // Extract quoted message more robustly
    const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage || 
                   message.message?.imageMessage?.contextInfo?.quotedMessage ||
                   message.message?.videoMessage?.contextInfo?.quotedMessage;
                   
    const viewOnceMessage = quoted?.viewOnceMessage?.message || quoted?.viewOnceMessageV2?.message || quoted;
    const quotedImage = viewOnceMessage?.imageMessage;
    const quotedVideo = viewOnceMessage?.videoMessage;

    if (quotedImage) {
        // Download and send the image
        const stream = await downloadContentFromMessage(quotedImage, 'image');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        await sock.sendMessage(chatId, { image: buffer, caption: `🔓 *View Once Unlocked*\n\n${quotedImage.caption || ''}` }, { quoted: message });
    } else if (quotedVideo) {
        // Download and send the video
        const stream = await downloadContentFromMessage(quotedVideo, 'video');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        await sock.sendMessage(chatId, { video: buffer, caption: `🔓 *View Once Unlocked*\n\n${quotedVideo.caption || ''}` }, { quoted: message });
    } else {
        await sock.sendMessage(chatId, { text: '❌ Please reply to a view-once image or video.' }, { quoted: message });
    }
}

module.exports = viewonceCommand; 