const settings = require('../settings');

async function ownerCommand(sock, chatId, message) {
    const vcard = 'BEGIN:VCARD\n' // metadata of the contact card
                + 'VERSION:3.0\n' 
                + 'FN:' + settings.botOwner + '\n' // full name
                + 'ORG:Boss Unit;\n' // the organization of the contact
                + 'TEL;type=CELL;type=VOICE;waid=' + settings.ownerNumber + ':+' + settings.ownerNumber + '\n' // WhatsApp ID + phone number
                + 'END:VCARD';

    await sock.sendMessage(
        chatId,
        { 
            contacts: { 
                displayName: settings.botOwner, 
                contacts: [{ vcard }] 
            }
        },
        { quoted: message }
    );
}

module.exports = ownerCommand;
