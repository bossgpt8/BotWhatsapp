const fetch = require('node-fetch');

async function truthCommand(sock, chatId, message) {
    try {
        const truths = [
            "What is your biggest fear?",
            "What is the most embarrassing thing you've ever done?",
            "Who is your secret crush?",
            "What is the biggest lie you've ever told?",
            "Have you ever cheated on a test?",
            "What is one thing you would change about yourself?",
            "What is the most childish thing you still do?",
            "Who do you think is the most attractive person in this group?",
            "What is your most awkward date story?",
            "If you could be invisible for a day, what would you do?",
            "What is the most expensive thing you've ever stolen?",
            "Who was your first kiss?",
            "What is your biggest regret?",
            "Have you ever peed in a pool?",
            "What is the strangest dream you've ever had?"
        ];
        
        const truthMessage = truths[Math.floor(Math.random() * truths.length)];

        await sock.sendMessage(chatId, { 
            text: `╭━━〔 💡 *TRUTH* 〕━━╮\n\n${truthMessage}\n\n╰━━━━━━━━━━━━━━━╯`,
            contextInfo: {
                externalAdReply: {
                    title: "BOSS UNIT - TRUTH",
                    body: "Answer honestly!",
                    thumbnailUrl: "https://files.catbox.moe/p94pgh.jpg",
                    mediaType: 1
                }
            }
        }, { quoted: message });
    } catch (error) {
        console.error('Error in truth command:', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to get truth. Please try again later!' }, { quoted: message });
    }
}

module.exports = { truthCommand };
