import { cmd } from "../command.js";
import config from "../config.js";

cmd({
    pattern: "alive",
    alias: ["status"],
    desc: "Check if bot is alive",
    category: "system",
    filename: "alive.js"
}, async ({ reply, number }) => {
    const uptime = process.uptime();
    const h = Math.floor(uptime / 3600);
    const m = Math.floor((uptime % 3600) / 60);
    const s = Math.floor(uptime % 60);

    const text = `
*${config.BOT_NAME}* is Online 🟢

👤 Owner: ${number}
⏱ Uptime: ${h}h ${m}m ${s}s
📦 Memory: ${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB
⚡ Node: ${process.version}
    `.trim();

    await reply(text);
});