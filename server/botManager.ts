import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  type WASocket,
  type ConnectionState,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";
import fs from "fs";
import path from "path";
import { storage } from "./storage";
import { handleCommand } from "./commands";

export class BotManager {
  private sock: WASocket | null = null;
  private qr: string | null = null;
  private pairingCode: string | null = null;
  private status: "offline" | "starting" | "online" | "error" = "offline";
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private authDir = path.join(process.cwd(), "session");

  constructor() {
    if (!fs.existsSync(this.authDir)) {
      fs.mkdirSync(this.authDir, { recursive: true });
    }
  }

  public getStatus() {
    return {
      status: this.status,
      qr: this.qr,
      pairingCode: this.pairingCode,
      uptime: process.uptime(),
    };
  }

  public async start(phoneNumber?: string, forceNewSession: boolean = true) {
    if (this.status === "online" || this.status === "starting") return;

    this.status = "starting";
    this.pairingCode = null;
    this.qr = null;
    this.log("info", "Starting Boss Bot...");

    try {
      if (forceNewSession && fs.existsSync(this.authDir)) {
        this.log("info", "Clearing previous session for fresh connection...");
        fs.rmSync(this.authDir, { recursive: true, force: true });
      }
      
      if (!fs.existsSync(this.authDir)) {
        fs.mkdirSync(this.authDir, { recursive: true });
      }

      const { state, saveCreds } = await useMultiFileAuthState(this.authDir);
      const { version } = await fetchLatestBaileysVersion();

      this.sock = makeWASocket({
        version,
        logger: pino({ level: "silent" }) as any,
        printQRInTerminal: false,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "silent" }) as any),
        },
        browser: ["BOSS BOT", "Chrome", "20.0.04"],
        generateHighQualityLinkPreview: true,
        msgRetryCounterCache: new Map() as any,
        defaultQueryTimeoutMs: 60000,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
        markOnlineOnConnect: true,
        syncFullHistory: false,
        retryRequestDelayMs: 5000,
      });

      const targetPhoneNumber = phoneNumber;
      let pairingCodeRequested = false;
      
      this.sock.ev.on("creds.update", saveCreds);
      
      if (targetPhoneNumber) {
        this.log("info", `Will request pairing code for ${targetPhoneNumber}...`);
      } else {
        this.log("info", "Waiting for QR code from WhatsApp...");
      }
      
      // Request pairing code helper function
      const requestPairingCode = async () => {
        if (pairingCodeRequested) return;
        
        try {
          if (this.sock && !this.sock.authState.creds.registered && targetPhoneNumber) {
            pairingCodeRequested = true;
            this.log("info", "Socket ready - Requesting pairing code from WhatsApp...");
            const cleanNumber = targetPhoneNumber.replace(/\D/g, '');
            
            // Small delay to ensure socket is fully ready
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            const code = await this.sock.requestPairingCode(cleanNumber);
            if (code) {
              this.pairingCode = code;
              this.log("info", `Pairing code generated: ${this.pairingCode}`);
              this.log("info", "Go to WhatsApp > Settings > Linked Devices > Link a Device > Link with phone number");
              this.qr = null;
            }
          }
        } catch (err: any) {
          this.log("error", `Failed to get pairing code: ${err.message || err}`);
          pairingCodeRequested = false; // Allow retry
        }
      };

      this.sock.ev.on("connection.update", async (update: Partial<ConnectionState>) => {
        const { connection, lastDisconnect, qr } = update;

        // Request pairing code when socket is connecting and ready (not open yet)
        if (connection === "connecting" && targetPhoneNumber && !pairingCodeRequested) {
          // Wait for socket to be ready then request pairing code
          setTimeout(requestPairingCode, 5000);
        }

        if (connection === "open") {
          const user = this.sock?.user;
          if (user) {
            const connectedNumber = user.id.split(":")[0];
            this.log("info", `Connected! Automatically updating owner number to: ${connectedNumber}`);
            await storage.updateSettings({ ownerNumber: connectedNumber });
          }
        }

        if (qr && !targetPhoneNumber) {
          this.qr = qr;
          this.pairingCode = null;
          this.log("info", "QR Code generated. Scan with WhatsApp to connect.");
        } else if (qr && targetPhoneNumber && !pairingCodeRequested) {
          // QR received but we want pairing code - request it now
          requestPairingCode();
        }

        if (connection === "close") {
          const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
          const errorMessage = (lastDisconnect?.error as any)?.message || 'Unknown error';
          
          // More permissive reconnection logic - reconnect for most errors
          const shouldReconnect = statusCode !== DisconnectReason.loggedOut && 
                                statusCode !== DisconnectReason.connectionReplaced;

          if (statusCode === DisconnectReason.connectionReplaced) {
            this.log("error", "Conflict detected: This session is being used elsewhere. Please make sure you are not using the same number on another bot instance.");
          }

          this.log(
            "warn",
            `Connection closed: ${errorMessage}, status: ${statusCode}, reconnecting: ${shouldReconnect}`
          );

          this.status = "offline";
          this.qr = null;
          this.pairingCode = null;

          if (shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = Math.min(2000 * this.reconnectAttempts, 10000); // Faster reconnection
            this.log("info", `Attempting reconnection (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${delay/1000}s...`);
            setTimeout(() => this.start(undefined, false), delay); 
          } else {
             if (statusCode === DisconnectReason.loggedOut) {
               this.log("info", "Logged out from device. Session cleared.");
               if (fs.existsSync(this.authDir)) {
                 fs.rmSync(this.authDir, { recursive: true, force: true });
               }
               this.sock = null;
               this.status = "offline";
             } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
               this.log("error", "Max reconnection attempts reached. Please restart manually.");
               this.reconnectAttempts = 0;
               this.status = "error";
             }
          }
        } else if (connection === "open") {
          this.status = "online";
          this.qr = null;
          this.reconnectAttempts = 0;
          this.log("info", "Connected to WhatsApp!");
          
          const user = this.sock?.user;
          if (user) {
            this.log("info", `Logged in as ${user.id.split(":")[0]}`);
          }
        }
      });

      // Handle group participants update (welcome/goodbye)
      this.sock.ev.on("group-participants.update", async (ev) => {
        try {
          const { id, participants, action } = ev;
          if (action === 'add') {
            const welcomeModule = require("./commands/welcome.js");
            if (welcomeModule.handleJoinEvent) {
              await welcomeModule.handleJoinEvent(this.sock, id, participants);
            }
          } else if (action === 'remove') {
            const goodbyeModule = require("./commands/goodbye.js");
            if (goodbyeModule.handleLeaveEvent) {
              await goodbyeModule.handleLeaveEvent(this.sock, id, participants);
            }
          }
        } catch (e) {
          console.error("Welcome/Goodbye error:", e);
        }
      });

      // Handle messages
      // Handle message revocation (antidelete)
      this.sock.ev.on("messages.upsert", async (m) => {
        if (m.type === "notify") {
          for (const msg of m.messages) {
            if (msg.message?.protocolMessage?.type === 0) {
              const remoteJid = msg.key.remoteJid;
              if (remoteJid && this.sock) {
                const antideleteModule = require("./commands/antidelete.js");
                if (antideleteModule.handleMessageRevocation) {
                  await antideleteModule.handleMessageRevocation(this.sock, msg);
                }
              }
            }
          }
        }
      });

      this.sock.ev.on("messages.upsert", async (m) => {
        if (m.type === "notify") {
          for (const msg of m.messages) {
            if (this.sock) {
              const remoteJid = msg.key.remoteJid;
              if (!remoteJid) continue;

              // Handle autostatus - view status updates
              try {
                if (remoteJid === 'status@broadcast') {
                  const autostatusModule = require("./commands/autostatus.js");
                  await autostatusModule.handleStatusUpdate(this.sock, m);
                }
              } catch (e) {}

              // Handle autotyping
              try {
                const settings = await storage.getSettings();
                if (settings.autoRead && this.sock) {
                   // Typing indicator before reading/responding
                   await this.sock.sendPresenceUpdate('composing', remoteJid);
                }
              } catch (e) {}

              // Handle autoread
              try {
                const settings = await storage.getSettings();
                if (settings.autoRead && this.sock) {
                  await this.sock.readMessages([msg.key]);
                }
              } catch (e) {}

              // Handle antidelete - store messages
              try {
                const antideleteModule = require("./commands/antidelete.js");
                if (antideleteModule.storeMessage) {
                  await antideleteModule.storeMessage(this.sock, msg);
                }
              } catch (e) {}

              // Status View - Autostatus
              if (remoteJid === 'status@broadcast') {
                try {
                  await this.sock.readMessages([msg.key]);
                  this.log("info", `Automatically viewed status from ${msg.pushName || 'someone'}`);
                } catch (e) {}
              }

              // Handle PM blocker
              try {
                const isPrivate = remoteJid && !remoteJid.endsWith('@g.us') && !remoteJid.endsWith('@broadcast');
                const isFromMe = msg.key.fromMe;
                
                if (isPrivate && !isFromMe) {
                  const pmblockerModule = require("./commands/pmblocker.js");
                  const state = pmblockerModule.readState();
                  if (state.enabled) {
                    const isOwnerOrSudo = require('./lib/isOwner');
                    const senderId = msg.key.participant || msg.key.remoteJid || "";
                    const isOwner = await isOwnerOrSudo(senderId, this.sock, remoteJid);
                    if (!isOwner) {
                      await this.sock.sendMessage(remoteJid, { text: state.message });
                      // Wait a bit then block or just skip processing
                      continue; 
                    }
                  }
                }
              } catch (e) {}

              // Handle message revocation (antidelete)
              try {
                if (msg.message?.protocolMessage?.type === 0) {
                  const antideleteModule = require("./commands/antidelete.js");
                  if (antideleteModule.handleMessageRevocation) {
                    await antideleteModule.handleMessageRevocation(this.sock, msg);
                  }
                }
              } catch (e) {}

              await handleCommand(this.sock, msg);
            }
          }
        }
      });

      // Handle call events for anticall
      this.sock.ev.on("call", async (calls) => {
        try {
          const anticallModule = require("./commands/anticall.js");
          const state = anticallModule.readState();
          
          if (state.enabled && this.sock) {
            for (const call of calls) {
              if (call.status === "offer") {
                await this.sock.rejectCall(call.id, call.from);
                const callerNumber = call.from.split('@')[0];
                await this.sock.sendMessage(call.from, { 
                  text: `❌ *Call Rejected*\n\nCalls are blocked on this bot. Please send a text message instead.`
                });
                this.log("info", `Rejected call from ${callerNumber}`);
              }
            }
          }
        } catch (e) {
          console.error("Anticall error:", e);
        }
      });

    } catch (err: any) {
      this.log("error", `Failed to start bot: ${err.message}`);
      this.status = "error";
    }
  }

  public async stop() {
    if (this.sock) {
      this.sock.end(undefined);
      this.sock = null;
      this.status = "offline";
      this.qr = null;
      this.log("info", "Bot stopped.");
    }
  }

  public async logout() {
    if (this.sock) {
      await this.sock.logout();
      this.sock = null;
      this.status = "offline";
      this.qr = null;
      fs.rmSync(this.authDir, { recursive: true, force: true });
      this.log("info", "Logged out and session cleared.");
    }
  }

  private async log(level: "info" | "warn" | "error", message: string) {
    console.log(`[${level.toUpperCase()}] ${message}`);
    await storage.addLog(level, message);
  }
}

export const botManager = new BotManager();
