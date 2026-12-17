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

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "pair.html"));
});

const PORT = process.env.PORT || 3000;
app.get("/health", (req, res) => res.send("OK"));

const PAIR_TIMEOUT_MS = 90 * 1000; // 🌟 තත්පර 90 (විනාඩි 1 තත්පර 30)

app.post("/api/pair", async (req, res) => {
    const { number } = req.body;
    if (!number) return res.status(400).json({ error: "Number is required" });

    const cleanNumber = number.replace(/[^0-9]/g, "");

    try {
        const sessionDir = path.join(__dirname, `auth_${cleanNumber}`);
        const { state, saveCreds } = await useMultiFileAuthState(sessionDir);

        let version;
        try { version = (await fetchLatestWaWebVersion()).version; }
        catch { version = [2, 3000, 1023223821]; }

        const sock = makeWASocket({
            logger,
            printQRInTerminal: false,
            browser: Browsers.ubuntu("Chrome"),
            auth: state,
            version
        });

        sock.ev.on("creds.update", saveCreds);

        let pairingCodeRequested = false;
        let isLinked = false;
        let expireTimer = null;

        // 🌟 Timer එක clear කරන helper
        const clearExpireTimer = () => {
            if (expireTimer) {
                clearTimeout(expireTimer);
                expireTimer = null;
            }
        };

        sock.ev.on("connection.update", async (update) => {
            const { connection, lastDisconnect, qr } = update;

            // Socket ready වුණාම pairing code ඉල්ලනවා
            if (qr && !pairingCodeRequested) {
                pairingCodeRequested = true;
                try {
                    const code = await sock.requestPairingCode(cleanNumber);
                    console.log(`\n🔑 [${cleanNumber}] CODE: ${code} (Expires in 90s)\n`);

                    if (!res.headersSent) {
                        res.json({
                            code,
                            number: cleanNumber,
                            expiresIn: 90
                        });
                    }

                    // 🌟 තත්පර 90කට පස්සේ expire කරන timer එක
                    expireTimer = setTimeout(async () => {
                        if (isLinked) return; // Link වෙලා නම් මුකුත් කරන්නේ නෑ

                        console.log(`⏰ [${cleanNumber}] Pairing code expired!`);

                        try {
                            sock.end(new Error("Pairing timeout"));
                        } catch {}

                        // Auth folder එක delete කරනවා
                        try {
                            fs.rmSync(sessionDir, { recursive: true, force: true });
                        } catch {}
                    }, PAIR_TIMEOUT_MS);

                } catch (e) {
                    console.error("Pair Error:", e);
                    clearExpireTimer();
                    if (!res.headersSent) res.status(500).json({ error: e.message });
                }
            }

            if (connection === "open") {
                isLinked = true;
                clearExpireTimer(); // 🌟 Link වුණාම timer එක නවත්වනවා
                console.log(`✅ [${cleanNumber}] ${config.BOT_NAME} LINKED!`);
            }

            if (connection === "close") {
                clearExpireTimer();
                const statusCode = lastDisconnect?.error?.output?.statusCode;

                if (isLinked && statusCode === DisconnectReason.loggedOut) {
                    console.log(`❌ [${cleanNumber}] Logged out`);
                    fs.rmSync(sessionDir, { recursive: true, force: true });
                } else if (!isLinked) {
                    console.log(`🔄 [${cleanNumber}] Connection closed before linking.`);
                    // Pair වෙන්න කලින් close වුණා නම් auth folder එකේ ඉතුරු files පිරිසිදු කරන්න
                    try {
                        fs.rmSync(sessionDir, { recursive: true, force: true });
                    } catch {}
                }
            }
        });

    } catch (e) {
        console.error("Pair Error:", e);
        if (!res.headersSent) res.status(500).json({ error: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`🌐 Server running on port ${PORT}`);
});