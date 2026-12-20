import { cmd } from "../../command.js";
import { searchYouTube } from "../../utils/yt-search.js";

cmd({
    pattern: "yt",
    alias: ["ytdl", "ytv", "ytshort"],
    desc: "YouTube search",
    category: "download",
    usage: "yt <name>",
    cooldown: 4,
    filename: "yt.js"
}, async ({ sock, from, mek, reply, text }) => {
    if (!text) return await reply("❌ Provide search query.");

    const results = await searchYouTube(text, 9);
    if (!results.length) return await reply("❌ No results.");

    const rows = results.map((r, idx) => ({
        title: `${idx + 1}. ${r.title.slice(0, 50)}`,
        description: `${r.author} • ${r.duration}`,
        rowId: `yt_audio_${r.videoId}`
    }));

    await sock.sendMessage(from, {
        text: "🔎 *Select a result*",
        footer: "𝗫𝗠𝗗 𝗔𝗗𝗛𝗜",
        buttonText: "📋 Results",
        sections: [{ title: "YouTube Search", rows }]
    }, { quoted: mek });
});