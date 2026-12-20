import { findCommand } from "./command.js";
import { getDB } from "./mongo.js";
import { ui } from "./ui.js";
import config from "./config.js";
import { handleButtonReply } from "./welcome.js";
import { handleListReply } from "./list-handler.js";

const cooldowns = new Map();

export async function handleMessage(sock, mek, cleanNumber) {
    try {
        if (!mek.message) return;
        if (mek.key.remoteJid === "status@broadcast") return;
        if (mek.key.fromMe) return;

        // 🌟 1. List reply (download selection) — මුලින්ම
        const handledList = await handleListReply(sock, mek, cleanNumber);
        if (handledList) return;

        // 🌟 2. Button reply (welcome buttons / menu buttons)
        const handledBtn = await handleButtonReply(sock, mek, cleanNumber);
        if (handledBtn) return;

        const from = mek.key.remoteJid;
        const isGroup = from.endsWith("@g.us");
        const sender = isGroup ? mek.key.participant : mek.key.remoteJid;
        const senderNumber = sender.split("@")[0].split(":")[0];
        const isOwner = senderNumber === cleanNumber || senderNumber === config.OWNER_NUMBER;

        const type = Object.keys(mek.message)[0];
        let body = "";
        if (type === "conversation") body = mek.message.conversation;
        else if (type === "extendedTextMessage") body = mek.message.extendedTextMessage.text;
        else if (type === "imageMessage") body = mek.message.imageMessage.caption || "";
        else if (type === "videoMessage") body = mek.message.videoMessage.caption || "";

        if (!body) return;

        const db = getDB();
        const meta = await db.collection("meta").findOne({ _id: cleanNumber });
        const prefix = meta?.prefix || config.PREFIX;

        if (!body.startsWith(prefix)) return;

        const trimmed = body.slice(prefix.length).trim();
        if (!trimmed) return;

        const parts = trimmed.split(/\s+/);
        const cmdName = parts[0].toLowerCase();
        const args = parts.slice(1);
        const text = args.join(" ");

        const command = findCommand(cmdName);
        if (!command) return;

        // Checks
        if (command.isOwner && !isOwner) {
            return await sock.sendMessage(from, { text: ui.error ? ui.error("Owner only!") : "❌ Owner only!" }, { quoted: mek });
        }
        if (command.isGroup && !isGroup) {
            return await sock.sendMessage(from, { text: "❌ Group only!" }, { quoted: mek });
        }
        if (command.isPrivate && isGroup) {
            return await sock.sendMessage(from, { text: "❌ Private only!" }, { quoted: mek });
        }

        // Cooldown
        const cdKey = `${cleanNumber}:${senderNumber}:${cmdName}`;
        const now = Date.now();
        const cdMs = (command.cooldown || 3) * 1000;
        if (cooldowns.has(cdKey)) {
            const remaining = cdMs - (now - cooldowns.get(cdKey));
            if (remaining > 0) {
                const sec = Math.ceil(remaining / 1000);
                return await sock.sendMessage(from, {
                    text: `⚠️ Please wait *${sec}s*`
                }, { quoted: mek });
            }
        }
        cooldowns.set(cdKey, now);

        if (command.react) {
            try { await sock.sendMessage(from, { react: { text: "⏳", key: mek.key } }); } catch {}
        }

        const reply = async (content) => {
            if (typeof content === "string") {
                return await sock.sendMessage(from, { text: content }, { quoted: mek });
            }
            return await sock.sendMessage(from, content, { quoted: mek });
        };

        const react = async (emoji) => {
            try { await sock.sendMessage(from, { react: { text: emoji, key: mek.key } }); } catch {}
        };

        const ctx = {
            sock, mek, from, args, text, reply, react, prefix,
            commandName: cmdName, number: cleanNumber,
            isOwner, isGroup, isPrivate: !isGroup, senderNumber, senderJid: sender,
        };

        try {
            await command.function(ctx);
            if (command.react) await react("✅");
        } catch (e) {
            console.error(`❌ Error in .${cmdName}:`, e);
            if (command.react) await react("❌");
            await reply("❌ Command failed!");
        }

    } catch (e) {
        console.error("Handler error:", e);
    }
}