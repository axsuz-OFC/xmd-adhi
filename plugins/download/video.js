import { cmd } from "../../command.js";
import { searchYouTube } from "../../utils/yt-search.js";

cmd({
    pattern: "video",
    alias: ["ytmp4", "videomp4"],
    desc: "Search and download video",
    category: "download",
    usage: "video <name>",
    cooldown: 5,
    filename: "video.js"
}, async ({ sock, from, mek, reply, text }) => {
    if (!text) return await reply("❌ Please provide a video name.");

    const results = await searchYouTube(text, 9);
    if (!results.length) return await reply("❌ No results found.");

    const main = results[0];
    const caption =
`╭───〔 𝗬𝗢𝗨𝗧𝗨𝗕𝗘 𝗩𝗜𝗗𝗘𝗢 〕───╮
│
│ 🎬 *Title:* ${main.title}
│ 👤 *Author:* ${main.author}
│ ⏱ *Duration:* ${main.duration}
│ 👁 *Views:* ${main.views}
│
╰─────────────────╯

*Select a result below* 👇`;

    await sock.sendMessage(from, {
        image: { url: main.thumbnail },
        caption
    }, { quoted: mek });

    const rows = results.map((r, idx) => ({
        title: `${idx + 1}. ${r.title.slice(0, 50)}`,
        description: `${r.author} • ${r.duration}`,
        rowId: `yt_video_${r.videoId}`
    }));

    await sock.sendMessage(from, {
        text: "🎬 *Select a video to download*",
        footer: "𝗫𝗠𝗗 𝗔𝗗𝗛𝗜",
        buttonText: "📋 Select Video",
        sections: [{ title: "Search Results", rows }]
    }, { quoted: mek });
});
