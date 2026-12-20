import { cmd, groupByCategory, commands } from "../command.js";
import config from "../config.js";

cmd({
    pattern: "menu",
    alias: ["help", "cmds"],
    desc: "List all commands",
    category: "basic",
    usage: "menu",
    cooldown: 3,
    filename: "menu.js"
}, async ({ reply, prefix }) => {
    const groups = groupByCategory();
    let content = "";

    for (const [cat, list] of Object.entries(groups)) {
        content += `\n╭───〔 ${cat.toUpperCase()} 〕───╮\n│\n`;
        for (const c of list) {
            content += `│ ▸ ${prefix}${c.pattern}\n`;
        }
        content += `│\n╰─────────────────╯\n`;
    }

    const text =
`╭───〔 𝗫𝗠𝗗_𝗔𝗗𝗛𝗜 𝗠𝗘𝗡𝗨 〕───╮
│
│ 👤 User : ${config.BOT_NAME}
│ ⚡ Prefix : ${prefix}
│ 📦 Total : ${commands.length}
│
╰─────────────────╯
${content}
> 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐏𝐇𝐈𝐂𝐘𝐗 𝐍𝐄𝐓
> 𝒉𝒕𝒕𝒑𝒔://𝒙𝒎𝒅-𝒂𝒅𝒉𝒊.𝒔𝒊𝒕𝒆`;

    await reply(text);
});