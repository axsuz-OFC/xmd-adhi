import { cmd } from "../../command.js";
import yts from "yt-search";

cmd({
    pattern: "ytpp",
    desc: "Search YouTube and show profile pic",
    category: "download",
    usage: "ytpp <name>",
    cooldown: 4,
    filename: "ytpp.js"
}, async ({ reply, text, sock, from, mek }) => {
    if (!text) return await reply("❌ Provide channel/video name.");

    const res = await yts(text);
    const ch = res.channels?.[0];
    const vid = res.videos?.[0];

    const thumb = ch?.thumbnail || vid?.thumbnail;
    if (!thumb) return await reply("❌ Not found.");

    await sock.sendMessage(from, {
        image: { url: thumb },
        caption: `🖼 *${ch?.name || vid?.title}*`
    }, { quoted: mek });
});