const fetch = require('node-fetch');

async function flirtCommand(sock, chatId, message) {
    try {
        const flirts = [
            "Are you a magician? Because whenever I look at you, everyone else disappears.",
            "Do you have a map? I just got lost in your eyes.",
            "Is your name Google? Because you have everything I'm searching for.",
            "If you were a triangle, you'd be acute one.",
            "Are you made of copper and tellurium? Because you're CuTe.",
            "If I could rearrange the alphabet, I’d put ‘U’ and ‘I’ together.",
            "Is it hot in here, or is it just you?",
            "Are you a campfire? Because you're hot and I want s'more.",
            "Do you believe in love at first sight, or should I walk by again?",
            "Your hand looks heavy—can I hold it for you?",
            "Are you a Wi-Fi signal? Because I’m feeling a strong connection.",
            "If you were a fruit, you’d be a fine-apple.",
            "I'm not a photographer, but I can definitely picture us together.",
            "Did it hurt? When you fell from heaven?",
            "Are you an interior decorator? Because when you walked in, the room became beautiful."
        ];
        
        const flirtMessage = flirts[Math.floor(Math.random() * flirts.length)];

        await sock.sendMessage(chatId, { 
            text: `╭━━〔 💖 *FLIRT* 〕━━╮\n\n${flirtMessage}\n\n╰━━━━━━━━━━━━━━━╯`,
            contextInfo: {
                externalAdReply: {
                    title: "BOSS UNIT - FLIRT",
                    body: "Smooth operator...",
                    thumbnailUrl: "https://files.catbox.moe/p94pgh.jpg",
                    mediaType: 1
                }
            }
        }, { quoted: message });
    } catch (error) {
        console.error('Error in flirt command:', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to get flirt message. Please try again later!' }, { quoted: message });
    }
}

module.exports = { flirtCommand }; 