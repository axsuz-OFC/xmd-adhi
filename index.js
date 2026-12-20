import baileys from "@whiskeysockets/baileys";
const {
    default: makeWASocket,
    DisconnectReason,
    Browsers,
    fetchLatestWaWebVersion,
    makeCacheableSignalKeyStore,
} = baileys;

import P from "pino";
import path from "path";
import express from "express";
import bodyParser from "body-parser";
import config from "./config.js";
import { fileURLToPath } from "url";
import { connectDB, getDB } from "./mongo.js";
import { useMongoAuthState } from "./mongo-auth.js";
import { loadPlugins } from "./plugin-loader.js";
import { handleMessage } from "./handler.js";
import { sendWelcome } from "./welcome.js";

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

const PAIR_TIMEOUT_MS = 90 * 1000;
const LOGOUT_CLEANUP_DAYS = 2;

const activeSockets = new Map();

// ═══════════════════════════════════════
async function cleanupLoggedOut() {
    const db = getDB();
    const now = Date.now();
    const expired = await db.collection("meta").find({
        loggedOutAt: { $ne: null, $lt: new Date(now - LOGOUT_CLEANUP_DAYS * 86400000) }
    }).toArray();

    for (const meta of expired) {
        console.log(`🗑️ [${meta._id}] Logout cleanup`);
        await db.collection("creds").deleteOne({ _id: `${meta._id}:creds` });
        await db.collection("keys").deleteMany({ _id: { $regex: `^${meta._id}:` } });
        await db.collection("meta").deleteOne({ _id: meta._id });
    }
}

function attachMessageHandler(sock, cleanNumber) {
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (type !== "notify") return;
        for (const mek of messages) {
            await handleMessage(sock, mek, cleanNumber);
        }
    });
}

// ═══════════════════════════════════════
app.post("/api/pair", async (req, res) => {
    const { number } = req.body;
    if (!number) return res.status(400).json({ error: "Number is required" });

    const cleanNumber = number.replace(/[^0-9]/g, "");
    const db = getDB();

    try {
        const existingMeta = await db.collection("meta").findOne({ _id: cleanNumber });
        if (existingMeta) {
            console.log(`🔄 [${cleanNumber}] Existing session — reconnect...`);
            const ok = await connectExisting(cleanNumber, res);
            if (ok) return;
        }

        const { state, saveCreds, clearAll } = await useMongoAuthState(cleanNumber);

        let version;
        try { version = (await fetchLatestWaWebVersion()).version; }
        catch { version = [2, 3000, 1023223821]; }

        const sock = makeWASocket({
            logger,
            printQRInTerminal: false,
            browser: Browsers.ubuntu("Chrome"),
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger),
            },
            version,
            syncFullHistory: false,
        });

        sock.ev.on("creds.update", saveCreds);

        let pairingCodeRequested = false;
        let isLinked = false;
        let expireTimer = null;

        const clearTimer = () => {
            if (expireTimer) {
                clearTimeout(expireTimer);
                expireTimer = null;
            }
        };

        sock.ev.on("connection.update", async (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr && !pairingCodeRequested) {
                pairingCodeRequested = true;
                try {
                    const code = await sock.requestPairingCode(cleanNumber);
                    console.log(`\n🔑 [${cleanNumber}] CODE: ${code} (Expires in 90s)\n`);

                    if (!res.headersSent) {
                        res.json({ code, number: cleanNumber, expiresIn: 90 });
                    }

                    await db.collection("meta").updateOne(
                        { _id: cleanNumber },
                        {
                            $set: {
                                number: cleanNumber,
                                createdAt: new Date(),
                                lastConnectedAt: null,
                                loggedOutAt: null,
                                prefix: config.PREFIX,
                            }
                        },
                        { upsert: true }
                    );

                    expireTimer = setTimeout(async () => {
                        if (isLinked) return;
                        console.log(`⏰ [${cleanNumber}] Pairing code expired!`);
                        try { sock.end(new Error("Pairing timeout")); } catch {}
                        try { await clearAll(); } catch {}
                        await db.collection("meta").deleteOne({ _id: cleanNumber });
                    }, PAIR_TIMEOUT_MS);

                } catch (e) {
                    console.error("Pair Error:", e);
                    clearTimer();
                    if (!res.headersSent) res.status(500).json({ error: e.message });
                }
            }

            if (connection === "open") {
                isLinked = true;
                clearTimer();
                console.log(`✅ [${cleanNumber}] ${config.BOT_NAME} LINKED!`);

                await db.collection("meta").updateOne(
                    { _id: cleanNumber },
                    { $set: { lastConnectedAt: new Date(), loggedOutAt: null } },
                    { upsert: true }
                );

                activeSockets.set(cleanNumber, sock);
                attachMessageHandler(sock, cleanNumber);

                // 🌟 Welcome message යවන්න
                setTimeout(() => sendWelcome(sock, cleanNumber), 2000);

                setInterval(async () => {
                    try { await sock.sendPresenceUpdate("available"); } catch {}
                }, 30000);
            }

            if (connection === "close") {
                clearTimer();
                activeSockets.delete(cleanNumber);
                const statusCode = lastDisconnect?.error?.output?.statusCode;

                if (statusCode === DisconnectReason.loggedOut) {
                    console.log(`❌ [${cleanNumber}] Logged out`);
                    await db.collection("meta").updateOne(
                        { _id: cleanNumber },
                        { $set: { loggedOutAt: new Date() } }
                    );
                } else {
                    console.log(`🔄 [${cleanNumber}] Disconnected — reconnecting...`);
                    setTimeout(() => connectExisting(cleanNumber), 5000);
                }
            }
        });

    } catch (e) {
        console.error("Pair Error:", e);
        if (!res.headersSent) res.status(500).json({ error: e.message });
    }
});

// ═══════════════════════════════════════
async function connectExisting(cleanNumber, res = null) {
    try {
        const { state, saveCreds } = await useMongoAuthState(cleanNumber);
        if (!state.creds.registered) return false;

        let version;
        try { version = (await fetchLatestWaWebVersion()).version; }
        catch { version = [2, 3000, 1023223821]; }

        const sock = makeWASocket({
            logger,
            printQRInTerminal: false,
            browser: Browsers.ubuntu("Chrome"),
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger),
            },
            version,
            syncFullHistory: false,
        });

        sock.ev.on("creds.update", saveCreds);

        let attached = false;

        sock.ev.on("connection.update", async (update) => {
            const { connection, lastDisconnect } = update;

            if (connection === "open") {
                console.log(`✅ [${cleanNumber}] Reconnected!`);
                await getDB().collection("meta").updateOne(
                    { _id: cleanNumber },
                    { $set: { lastConnectedAt: new Date(), loggedOutAt: null } }
                );

                activeSockets.set(cleanNumber, sock);
                if (!attached) {
                    attachMessageHandler(sock, cleanNumber);
                    attached = true;
                }

                // 🌟 Welcome message on reconnect
                setTimeout(() => sendWelcome(sock, cleanNumber), 2000);
            }

            if (connection === "close") {
                activeSockets.delete(cleanNumber);
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                if (statusCode === DisconnectReason.loggedOut) {
                    await getDB().collection("meta").updateOne(
                        { _id: cleanNumber },
                        { $set: { loggedOutAt: new Date() } }
                    );
                } else {
                    setTimeout(() => connectExisting(cleanNumber), 5000);
                }
            }
        });

        if (res && !res.headersSent) {
            res.json({ status: "reconnecting", number: cleanNumber });
        }
        return true;
    } catch (e) {
        console.error("Reconnect error:", e);
        return false;
    }
}

// ═══════════════════════════════════════
async function restoreAllSessions() {
    const db = getDB();
    const metas = await db.collection("meta").find({ loggedOutAt: null }).toArray();
    console.log(`🔄 Restoring ${metas.length} session(s)...`);
    for (const meta of metas) {
        await connectExisting(meta._id);
    }
}

// ═══════════════════════════════════════
await connectDB();
await loadPlugins();

app.listen(PORT, async () => {
    console.log(`🌐 Server running on port ${PORT}`);
    await cleanupLoggedOut();
    setInterval(cleanupLoggedOut, 12 * 60 * 60 * 1000);
    await restoreAllSessions();
});