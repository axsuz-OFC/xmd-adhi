import { cmd } from "../command.js";

cmd({
    pattern: "ping",
    alias: ["p"],
    desc: "Check bot response speed",
    category: "system",
    filename: "ping.js"
}, async ({ reply }) => {
    const start = Date.now();
    const sent = await reply("🏓 Pinging...");
    const ms = Date.now() - start;
    await reply(`🏓 Pong! *${ms}ms*`);
});