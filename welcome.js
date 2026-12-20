import { ui } from "./ui.js";
import config from "./config.js";

// Uptime format: 2h 15m 30s
function formatUptime() {
    const s = Math.floor(process.uptime());
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h}h ${m}m ${sec}s`;
}

// Welcome message යවන්න
export async function sendWelcome(sock, cleanNumber) {
    try {
        // Bot එකේම JID එක (message එක යවන්නේ "You" chat එකට හෝ own number එකට)
        const botJid = `${cleanNumber}@s.whatsapp.net`;

        let userName = "User";
        let userNumber = cleanNumber;

        // Profile name ගන්න try කරන්න
        try {
            const status = await sock.fetchStatus(botJid);
            if (status?.status) userName = status.status.split(" ")[0] || "User";
        } catch {}

        try {
            const biz = await sock.getBusinessProfile(botJid);
            if (biz?.description) userName = biz.description.split(" ")[0] || "User";
        } catch {}

        const text = ui.buildWelcome({
            userName,
            userNumber: `+${cleanNumber}`,
            uptime: formatUptime(),
            prefix: config.PREFIX
        });

        // 🌟 Interactive Buttons එකෙන් යවන්න
        try {
            const buttons = ui.buildWelcomeButtons();
            buttons.text = text;

            await sock.sendMessage(botJid, {
                text: text,
                footer: buttons.footer,
                buttons: buttons.buttons,
                headerType: 1,
                viewOnce: false
            });
            console.log(`👋 Welcome (buttons) sent to ${botJid}`);
            return;
        } catch (btnErr) {
            console.log(`⚠️ Buttons failed, falling back to text: ${btnErr.message}`);
        }

        // Fallback: normal text
        await sock.sendMessage(botJid, { text });
        console.log(`👋 Welcome (text) sent to ${botJid}`);

    } catch (e) {
        console.error("Welcome error:", e);
    }
}

// Button click handle කරන්න
export async function handleButtonReply(sock, mek, cleanNumber) {
    try {
        const btnId = mek.message?.buttonsResponseMessage?.selectedButtonId
            || mek.message?.templateButtonReplyMessage?.selectedId;
        if (!btnId) return false;

        const from = mek.key.remoteJid;
        const prefix = config.PREFIX;

        // Button → Command mapping
        const map = {
            btn_menu: `${prefix}menu`,
            btn_setting: `${prefix}setting`,
            btn_allcmds: `${prefix}allcmds`
        };

        const cmdText = map[btnId];
        if (!cmdText) return false;

        // Command එකක් විදියට simulate කරනවා
        mek.message = { conversation: cmdText };
        await import("./handler.js").then(m => m.handleMessage(sock, mek, cleanNumber));
        return true;

    } catch (e) {
        console.error("Button reply error:", e);
        return false;
    }
}