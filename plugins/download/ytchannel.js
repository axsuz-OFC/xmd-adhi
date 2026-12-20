import { cmd } from "../../command.js";
import { searchChannel } from "../../utils/yt-search.js";

cmd({
    pattern: "ytchannel",
    desc: "Search YouTube channel",
    category: "download",
    usage: "ytchannel <name>",
    cooldown: 5,
    filename: "ytchannel.js"
}, async ({ reply, text, sock, from, mek }) => {
    if (!text) return await reply("❌ Provide channel name.");

    const chs = await searchChannel(text, 8);
    if (!chs.length) return await reply("❌ No channels found.");

    const list = chs.map((c, i) =>
        `*${i + 1}.* ${c.name}\n   👥 ${c.subs || "N/A"} subs • 🎬 ${c.videos || "N/A"} videos\n   🔗 ${c.url}`
    ).join("\n\n");

    await sock.sendMessage(from, {
        image: { url: chs[0].thumbnail },
        caption: `╭───〔 𝗬𝗧 𝗖𝗛𝗔𝗡𝗡𝗘𝗟𝗦 〕───╮\n│\n${list}\n│\n╰─────────────────╯`
    }, { quoted: mek });
});