import baileys from "@whiskeysockets/baileys";
const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    Browsers,
    fetchLatestWaWebVersion
} = baileys;

import P from "pino";
import fs from "fs";
import path from "path";
import express from "express";
import bodyParser from "body-parser";
import config from "./config.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logger = P({ level: "silent" });

const app = express();
app.use(bodyParser.json());
app.use(express.static(__dirname));

// 🌟 මේක අලුතෙන් එකතු කරන්න
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "pair.html"));
});

const PORT = process.env.PORT || 3000;

// Health check (Render sleep වෙන්නේ නැති වෙන්න)
app.get("/health", (req, res) => res.send("OK"));

// Pairing API - Level 1
app.post("/api/pair", async (req, res) => {
    const { number } = req.body;

    if (!number) {
        return res.status(400).json({ error: "Number is required" });
    }

    const cleanNumber = number.replace(/[^0-9]/g, "");

    try {
        const sessionDir = path.join(__dirname, `auth_${cleanNumber}`);
        const { state, saveCreds } = await useMultiFileAuthState(sessionDir);

        let version;
        try {
            version = (await fetchLatestWaWebVersion()).version;
        } catch {
            version = [2, 3000, 1023223821];
        }

        const sock = makeWASocket({
            logger,
            printQRInTerminal: false,
            // 🌟 LINUX ලෙස Linked Devices වල පෙන්වන්න
            browser: Browsers.ubuntu("Desktop"),
            auth: state,
            version
        });

        sock.ev.on("creds.update", saveCreds);

        // Pairing code ඉල්ලන්න
        const code = await sock.requestPairingCode(cleanNumber);
        console.log(`\n🔑 [${cleanNumber}] CODE: ${code}\n`);

        // Link වුණාම status එක පෙන්වන්න
        sock.ev.on("connection.update", (update) => {
            const { connection, lastDisconnect } = update;

            if (connection === "open") {
                console.log(`✅ [${cleanNumber}] ${config.BOT_NAME} LINKED!`);
            }

            if (connection === "close") {
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                if (statusCode === DisconnectReason.loggedOut) {
                    console.log(`❌ [${cleanNumber}] Logged out`);
                    fs.rmSync(sessionDir, { recursive: true, force: true });
                } else {
                    console.log(`🔄 [${cleanNumber}] Disconnected (re-pair needed on restart)`);
                }
            }
        });

        res.json({ code, number: cleanNumber });

    } catch (e) {
        console.error("Pair Error:", e);
        res.status(500).json({ error: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`🌐 Server running on port ${PORT}`);
});