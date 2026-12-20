import { cmd } from "../command.js";
import { ui } from "../ui.js";
import { getDB } from "../mongo.js";

cmd({
    pattern: "setting",
    alias: ["settings", "config"],
    desc: "Bot settings",
    category: "basic",
    usage: "setting",
    cooldown: 2,
    filename: "setting.js"
}, async ({ reply, number }) => {
    const db = getDB();
    const meta = await db.collection("meta").findOne({ _id: number });
    const prefix = meta?.prefix || ".";

    const text =
`╭───〔 𝗕𝗢𝗧 𝗦𝗘𝗧𝗧𝗜𝗡𝗚𝗦 〕───╮
│
│ ▸ *Prefix:* ${prefix}
│ ▸ *Bot Name:* 𝗫𝗠𝗗 𝗔𝗗𝗛𝗜
│ ▸ *Mode:* Public
│ ▸ *Auto Read:* Off
│ ▸ *Always Online:* On
│
╰─────────────────╯

${ui.bold("More options coming soon...")}`;

    await reply(text);
});