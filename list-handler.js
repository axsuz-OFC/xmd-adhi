import { downloadAudio, downloadVideo } from "./utils/yt-download.js";
import { ui } from "./ui.js";

// List reply එකේ selectedRowId එකෙන් action එක ගන්න
export async function handleListReply(sock, mek, cleanNumber) {
    try {
        const listReply = mek.message?.listResponseMessage;
        if (!listReply) return false;

        const rowId = listReply.singleSelectReply?.selectedRowId;
        if (!rowId) return false;

        const from = mek.key.remoteJid;
        const reply = async (text) => sock.sendMessage(from, { text }, { quoted: mek });

        // Row ID format: yt_audio_<videoId> | yt_video_<videoId>
        if (rowId.startsWith("yt_audio_") || rowId.startsWith("yt_video_")) {
            const isAudio = rowId.startsWith("yt_audio_");
            const videoId = rowId.split("_").slice(2).join("_");
            const url = `https://www.youtube.com/watch?v=${videoId}`;

            await reply(`⏳ Downloading ${isAudio ? "audio" : "video"}...`);

            try {
                const res = isAudio
                    ? await downloadAudio(url)
                    : await downloadVideo(url);

                if (isAudio) {
                    await sock.sendMessage(from, {
                        audio: res.buffer,
                        mimetype: "audio/mpeg",
                        fileName: res.fileName
                    }, { quoted: mek });
                } else {
                    await sock.sendMessage(from, {
                        video: res.buffer,
                        mimetype: "video/mp4",
                        caption: `🎬 ${res.title}`
                    }, { quoted: mek });
                }
            } catch (e) {
                console.error("Download error:", e);
                await reply(`❌ Download failed.\n\n🔗 Link: ${url}`);
            }
            return true;
        }

        return false;
    } catch (e) {
        console.error("List handler error:", e);
        return false;
    }
}