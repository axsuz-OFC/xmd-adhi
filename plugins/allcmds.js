import { cmd, commands } from "../command.js";

cmd({
    pattern: "allcmds",
    alias: ["allcommands", "list"],
    desc: "All commands list",
    category: "basic",
    usage: "allcmds",
    cooldown: 3,
    filename: "allcmds.js"
}, async ({ reply, prefix }) => {
    const list = commands
        .filter(c => !c.dontAddCommandList)
        .map((c, i) => `│ ${i + 1}. ${prefix}${c.pattern} — ${c.desc || "No desc"}`)
        .join("\n");

    const text =
`╭───〔 𝗔𝗟𝗟 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦 〕───╮
│
${list}
│
╰─────────────────╯

> 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐏𝐇𝐈𝐂𝐘𝐗 𝐍𝐄𝐓`;

    await reply(text);
});