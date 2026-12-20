import { cmd } from "../../command.js";
import { searchYouTube } from "../../utils/yt-search.js";
import { getNextImage } from "../../utils/image-rotator.js";

cmd({
    pattern: "song",
    alias: ["ytmp3", "ytplay", "ytaudio", "ytmusic"],
    desc: "Search and download song",
    category: "songs",
    usage: "song <name>",
    cooldown: 5,
    filename: "song.js"
}, async ({ sock, from, mek, reply, text }) => {
    if (!text) return await reply("❌ Please provide a song name.\n\nExample: `.song Believer`");

    const results = await searchYouTube(text, 9);
    if (!results.length) return await reply("❌ No results found.");

    const main = results[0];
    const caption =
`╭───〔 𝗬𝗢𝗨𝗧𝗨𝗕𝗘 𝗦𝗢𝗡𝗚 〕───╮
│
│ 🎵 *Title:* ${main.title}
│ 👤 *Author:* ${main.author}
│ ⏱ *Duration:* ${main.duration}
│ 👁 *Views:* ${main.views}
│
╰─────────────────╯

*Select a result below* 👇`;

    // පළවෙනි result එකේ thumbnail එක උඩින්
    await sock.sendMessage(from, {
        image: { url: main.thumbnail },
        caption
    }, { quoted: mek });

    // List Message (9 rows)
    const rows = results.map((r, idx) => ({
        title: `${idx + 1}. ${r.title.slice(0, 50)}`,
        description: `${r.author} • ${r.duration}`,
        rowId: `yt_audio_${r.videoId}`
    }));

    await sock.sendMessage(from, {
        text: "🎧 *Select a song to download*",
        footer: "𝗫𝗠𝗗 𝗔𝗗𝗛𝗜",
        buttonText: "📋 Select Song",
        sections: [
            {
                title: "Search Results",
                rows
            }
        ]
    }, { quoted: mek });
});