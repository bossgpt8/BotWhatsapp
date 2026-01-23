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

  public async start(phoneNumber?: string) {
    if (this.status === "online" || this.status === "starting") return;

    this.status = "starting";
    this.pairingCode = null;
    this.qr = null;
    this.log("info", "Starting Boss Bot...");

    try {
      const { state, saveCreds } = await useMultiFileAuthState(this.authDir);
      const { version } = await fetchLatestBaileysVersion();

      this.sock = makeWASocket({
        version,
        logger: pino({ level: "debug" }) as any,
        printQRInTerminal: true,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "silent" }) as any),
        },
        browser: ["Knight-Bot", "Chrome", "20.0.04"],
        generateHighQualityLinkPreview: true,
        // Anti-ban safety: random delays and real-looking device
        msgRetryCounterCache: new Map(),
        defaultQueryTimeoutMs: 60000,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
      });

      if (phoneNumber && !this.sock.authState.creds.registered) {
        this.log("info", `Requesting pairing code for ${phoneNumber}...`);
        // Increased delay and added a check to ensure we only request once
        setTimeout(async () => {
          try {
            if (this.sock && !this.sock.authState.creds.registered && !this.pairingCode) {
              const code = await this.sock.requestPairingCode(phoneNumber);
              this.pairingCode = code?.match(/.{1,4}/g)?.join("-") || code || null;
              this.log("info", `Pairing code generated: ${this.pairingCode}`);
            }
          } catch (err) {
            this.log("error", `Failed to generate pairing code: ${err}`);
          }
        }, 5000);
      }

      this.sock.ev.on("creds.update", saveCreds);

      this.sock.ev.on("connection.update", (update: Partial<ConnectionState>) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          this.qr = qr;
          this.log("info", "QR Code generated. Scan to connect.");
        }

        if (connection === "close") {
          const shouldReconnect =
            (lastDisconnect?.error as Boom)?.output?.statusCode !==
            DisconnectReason.loggedOut;

          this.log(
            "warn",
            `Connection closed due to ${lastDisconnect?.error}, reconnecting: ${shouldReconnect}`
          );

          this.status = "offline";
          this.qr = null;

          if (shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => this.start(), 3000); // Retry
          } else if (shouldReconnect) {
             this.log("error", "Max reconnect attempts reached.");
             this.status = "error";
          } else {
             this.log("info", "Logged out.");
             this.status = "offline";
             // Clean up session?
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
            if (!msg.key.fromMe && this.sock) {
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
