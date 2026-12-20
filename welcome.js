import { ui } from "./ui.js";
import config from "./config.js";
import { sendImageMessage } from "./utils/image-rotator.js";

function formatUptime() {
    const s = Math.floor(process.uptime());
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h}h ${m}m ${sec}s`;
}

export async function sendWelcome(sock, cleanNumber) {
    try {
        const botJid = `${cleanNumber}@s.whatsapp.net`;

        let userName = "User";
        let userNumber = `+${cleanNumber}`;

        try {
            const status = await sock.fetchStatus(botJid);
            if (status?.status) userName = status.status.split(" ")[0] || "User";
        } catch {}

        const text = ui.buildWelcome({
            userName,
            userNumber,
            uptime: formatUptime(),
            prefix: config.PREFIX
        });

        // 🌟 Image + Caption (rotate කරන image එක)
        await sendImageMessage(sock, botJid, text);
        console.log(`👋 Welcome sent to ${botJid}`);

    } catch (e) {
        console.error("Welcome error:", e);
    }
}

export async function handleButtonReply(sock, mek, cleanNumber) {
    try {
        const btnId = mek.message?.buttonsResponseMessage?.selectedButtonId
            || mek.message?.templateButtonReplyMessage?.selectedId
            || mek.message?.listResponseMessage?.singleSelectReply?.selectedRowId;
        if (!btnId) return false;

        const from = mek.key.remoteJid;
        const prefix = config.PREFIX;

        const map = {
            btn_menu: `${prefix}menu`,
            btn_setting: `${prefix}setting`,
            btn_allcmds: `${prefix}allcmds`
        };

        const cmdText = map[btnId];
        if (!cmdText) return false;

        mek.message = { conversation: cmdText };
        await import("./handler.js").then(m => m.handleMessage(sock, mek, cleanNumber));
        return true;

    } catch (e) {
        console.error("Button reply error:", e);
        return false;
    }
}