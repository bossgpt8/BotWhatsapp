import { type WASocket, type proto } from "@whiskeysockets/baileys";
import { storage } from "./storage";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { createRequire } from "module";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const COMMANDS_DIR = path.join(__dirname, "commands");
const loadedCommands = new Map<string, Function>();

// Load commands on module initialization
function initCommands() {
  if (fs.existsSync(COMMANDS_DIR)) {
    const files = fs.readdirSync(COMMANDS_DIR).filter(f => f.endsWith(".js"));
    for (const file of files) {
      try {
        const commandName = path.basename(file, ".js");
        const filePath = path.join(COMMANDS_DIR, file);
        
        // Use require for the JS files as they are likely CommonJS
        const cmdModule = require(filePath);
        
        // Improved command resolution logic
        let cmdFunc = null;
        if (typeof cmdModule === 'function') {
          cmdFunc = cmdModule;
        } else if (cmdModule.execute && typeof cmdModule.execute === 'function') {
          cmdFunc = cmdModule.execute;
        } else if (cmdModule.default && typeof cmdModule.default === 'function') {
          cmdFunc = cmdModule.default;
        } else {
          // Look for any function that might be the command handler
          const possibleFunc = Object.values(cmdModule).find(v => typeof v === 'function');
          if (possibleFunc) {
            cmdFunc = possibleFunc;
          }
        }
        
        if (cmdFunc) {
          loadedCommands.set(commandName, cmdFunc);
          console.log(`[INFO] Loaded command: ${commandName}`);
        } else {
          console.warn(`[WARN] No valid function found for command: ${commandName}`);
        }
      } catch (err) {
        console.error(`Failed to load command ${file}:`, err);
      }
    }
  }
}

// Initial call
initCommands();

export async function handleCommand(sock: WASocket, msg: proto.IWebMessageInfo) {
  const remoteJid = msg.key.remoteJid;
  if (!remoteJid || !msg.message) return;

  const sender = msg.key.participant || msg.key.remoteJid || "";
  
  // Bot's own ID normalization for comparison
  const botId = sock.user?.id.split(':')[0];
  const senderNumber = sender.split('@')[0].split(':')[0];
  const isFromMe = msg.key.fromMe || (botId && senderNumber === botId);

  const content = msg.message.conversation || 
                  msg.message.extendedTextMessage?.text || 
                  msg.message.imageMessage?.caption ||
                  msg.message.videoMessage?.caption ||
                  "";
  
  const prefix = "."; 
  if (!content.startsWith(prefix)) {
    // Handle chatbot response if enabled (for non-commands)
    // Chatbot should ignore its own messages to avoid loops, unless it's a mention
    if (isFromMe) return;

    try {
      const chatbotModule = require("./commands/chatbot.js");
      if (chatbotModule && chatbotModule.handleChatbotResponse) {
        await chatbotModule.handleChatbotResponse(sock, remoteJid, msg, content, sender);
      }
    } catch (err) {
      console.error("Error in chatbot response handler:", err);
    }
    return;
  }

  const args = content.slice(prefix.length).trim().split(/\s+/);
  const commandName = args.shift()?.toLowerCase();
  if (!commandName) return;

  // Only allow commands from others or owner, ignore bot's own prefix messages to avoid loops
  if (isFromMe && commandName !== 'ping' && commandName !== 'alive' && commandName !== 'menu' && commandName !== 'help') return;

  // Core Commands (ping/alive) override dynamic commands for reliability
  if (commandName === "ping") {
    await sock.sendMessage(remoteJid, { text: "Pong! 🏓 Bot is active and running." });
    await storage.addLog("info", `Command 'ping' triggered by ${sender}`);
    return;
  }

  if (commandName === "alive") {
    await sock.sendMessage(remoteJid, { text: "*BOSS BOT IS ALIVE* 🤖\n\nOwner: Israel\nStatus: Online\nType: .menu to see commands" });
    await storage.addLog("info", `Command 'alive' triggered by ${sender}`);
    return;
  }

  // 1. Try dynamic commands first
  if (loadedCommands.has(commandName)) {
    try {
      const cmdFunc = loadedCommands.get(commandName);
      await storage.addLog("info", `Executing command: ${commandName} for ${sender}`);
      console.log(`[DEBUG] Calling dynamic command function for: ${commandName}`);
      
      // Ensure the command function exists and handle potential async issues
      if (typeof cmdFunc === 'function') {
        await (cmdFunc as any)(sock, remoteJid, msg, args);
        return;
      } else {
        // Handle common JS export patterns
        const targetFunc = (cmdFunc as any).execute || (cmdFunc as any).default || 
                         (typeof cmdFunc === 'object' && Object.values(cmdFunc).find(v => typeof v === 'function'));
        
        if (typeof targetFunc === 'function') {
          await (targetFunc as any)(sock, remoteJid, msg, args);
          return;
        }
        console.error(`[ERROR] Command ${commandName} is not a function`);
      }
    } catch (err) {
      console.error(`Error in command ${commandName}:`, err);
      await storage.addLog("error", `Error in command ${commandName}: ${err}`);
    }
  }

  // 2. Fallback to hardcoded core commands
  switch (commandName) {
    case "hi":
    case "hello":
      await sock.sendPresenceUpdate('composing', remoteJid);
      await sock.sendMessage(remoteJid, { text: "Hello! I am BOSS. How can I help you today?" });
      await storage.addLog("info", `Command 'hi' triggered by ${sender}`);
      break;

    case "help":
    case "menu":
      const coreCommandsList = [".hi", ".ping", ".status", ".owner", ".menu", ".stats", ".runtime", ".uptime", ".reboot", ".alive"];
      const dynamicList = Array.from(loadedCommands.keys()).sort().join(", ");
      const menuText = `*BOSS UNIT COMMAND CENTER* 
      
*Core Commands:*
${coreCommandsList.join(", ")}

*Advanced Commands:*
${dynamicList || "No advanced commands loaded."}

_Total Commands: ${loadedCommands.size + coreCommandsList.length}_`;
      await sock.sendMessage(remoteJid, { text: menuText });
      break;

    case "ping":
      await sock.sendMessage(remoteJid, { text: "Pong! 🏓" });
      break;

    case "reboot":
      await sock.sendMessage(remoteJid, { text: "Restarting system... 🔄" });
      setTimeout(() => process.exit(1), 1000);
      break;
    
    case "status":
      const settings = await storage.getSettings();
      await sock.sendMessage(remoteJid, { text: `Bot Name: ${settings.botName}\nStatus: Online 🚀` });
      break;

    case "owner":
      const settingsOwner = await storage.getSettings();
      await sock.sendMessage(remoteJid, { text: `Owner Number: ${settingsOwner.ownerNumber}\nDeveloped by Boss Unit.` });
      break;
  }
}
