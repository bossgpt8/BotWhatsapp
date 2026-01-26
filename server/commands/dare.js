const fetch = require('node-fetch');

async function dareCommand(sock, chatId, message) {
    try {
        const dares = [
            "Do a dance for 30 seconds and send a video.",
            "Send a screenshot of your search history.",
            "Prank call a friend and record it.",
            "Text your crush 'I love you' and send a screenshot of the reaction.",
            "Send the 5th picture in your gallery.",
            "Eat a spoonful of hot sauce or mustard.",
            "Send a voice note singing your favorite song.",
            "Change your profile picture to something embarrassing for 24 hours.",
            "Let someone in the group write a status for you.",
            "Send an audio of you bark like a dog.",
            "Tell the person you like why you like them.",
            "Show your last 5 messages in another chat.",
            "Send a video of you doing 20 pushups.",
            "Send a selfie without any filters.",
            "Ask a random person for their number."
        ];
        
        const dareMessage = dares[Math.floor(Math.random() * dares.length)];

        await sock.sendMessage(chatId, { 
            text: `╭━━〔 🔥 *DARE* 〕━━╮\n\n${dareMessage}\n\n╰━━━━━━━━━━━━━━━╯`,
            contextInfo: {
                externalAdReply: {
                    title: "BOSS UNIT - DARE",
                    body: "No backing out now!",
                    thumbnailUrl: "https://files.catbox.moe/p94pgh.jpg",
                    mediaType: 1
                }
            }
        }, { quoted: message });
    } catch (error) {
        console.error('Error in dare command:', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to get dare. Please try again later!' }, { quoted: message });
    }
}

module.exports = { dareCommand };
