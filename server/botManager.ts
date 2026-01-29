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
  private maxReconnectAttempts = 5;
  private authDir = path.join(process.cwd(), "session");

  constructor() {
    // Ensure session directory exists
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
      // Only clear session when explicitly requested for a fresh QR/pairing code
      if (forceNewSession && fs.existsSync(this.authDir)) {
        this.log("info", "Clearing previous session for fresh connection...");
        fs.rmSync(this.authDir, { recursive: true, force: true });
      }
      
      // Ensure session directory exists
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
        browser: ["BOSS UNIT", "Chrome", "20.0.04"],
        generateHighQualityLinkPreview: true,
        msgRetryCounterCache: new Map() as any,
        defaultQueryTimeoutMs: 60000,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
        markOnlineOnConnect: true,
        syncFullHistory: false,
        retryRequestDelayMs: 5000,
      });

      // Store phone number for use in connection handler
      const targetPhoneNumber = phoneNumber;
      
      this.sock.ev.on("creds.update", saveCreds);
      
      // Request pairing code once WebSocket is ready (only if phone number provided)
      if (targetPhoneNumber) {
        this.log("info", `Will request pairing code for ${targetPhoneNumber}...`);
        
        // Wait for WebSocket to be fully initialized before requesting pairing code
        const requestPairingCode = async () => {
          try {
            if (this.sock && !this.sock.authState.creds.registered) {
              this.log("info", "Requesting pairing code from WhatsApp...");
              const code = await this.sock.requestPairingCode(targetPhoneNumber);
              if (code) {
                this.pairingCode = code;
                this.log("info", `Pairing code generated: ${this.pairingCode}`);
                this.log("info", "Go to WhatsApp > Settings > Linked Devices > Link a Device > Link with phone number");
                this.qr = null;
              }
            }
          } catch (err: any) {
            this.log("error", `Failed to get pairing code: ${err.message || err}`);
            this.status = "error";
          }
        };
        
        // Wait for connection to establish before requesting pairing code
        setTimeout(requestPairingCode, 5000);
      } else {
        this.log("info", "Waiting for QR code from WhatsApp...");
      }

      // Handle pairing successes to update the owner number dynamically
      this.sock.ev.on("connection.update", async (update: Partial<ConnectionState>) => {
        const { connection, lastDisconnect, qr } = update;

        if (connection === "open") {
          const user = this.sock?.user;
          if (user) {
            const connectedNumber = user.id.split(":")[0];
            this.log("info", `Connected! Automatically updating owner number to: ${connectedNumber}`);
            await storage.updateSettings({ ownerNumber: connectedNumber });
          }
        }

        // Generate QR code only if no phone number was provided (QR auth mode)
        if (qr && !targetPhoneNumber) {
          this.qr = qr;
          this.pairingCode = null;
          this.log("info", "QR Code generated. Scan with WhatsApp to connect.");
        }

        if (connection === "close") {
          const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
          const shouldReconnect = statusCode !== DisconnectReason.loggedOut && 
                                statusCode !== DisconnectReason.connectionClosed &&
                                statusCode !== DisconnectReason.connectionLost;

          this.log(
            "warn",
            `Connection closed due to ${lastDisconnect?.error}, status: ${statusCode}, reconnecting: ${shouldReconnect}`
          );

          this.status = "offline";
          this.qr = null;
          this.pairingCode = null;

          if (shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            this.log("info", `Attempting reconnection (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
            setTimeout(() => this.start(undefined, false), 5000); 
          } else {
             if (statusCode === DisconnectReason.loggedOut) {
               this.log("info", "Logged out from device.");
               // Clean session dir
               fs.rmSync(this.authDir, { recursive: true, force: true });
               this.sock = null;
               this.status = "offline";
             } else {
               this.log("error", "Connection failed permanently. Please try linking again.");
               this.status = "error";
             }
          }
        } else if (connection === "open") {
          this.status = "online";
          this.qr = null;
          this.reconnectAttempts = 0;
          this.log("info", "Connected to WhatsApp!");
          
          // Send a self-message or log info
          const user = this.sock?.user;
          if (user) {
            this.log("info", `Logged in as ${user.id.split(":")[0]}`);
          }
        }
      });

      this.sock.ev.on("messages.upsert", async (m) => {
        if (m.type === "notify") {
          for (const msg of m.messages) {
            if (this.sock) {
              await handleCommand(this.sock, msg);
            }
          }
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
      // Clean session dir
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
