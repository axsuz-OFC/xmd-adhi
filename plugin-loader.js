import fs from "fs";
import path from "path";
import { commands } from "./command.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function loadPlugins() {
    const pluginDir = path.join(__dirname, "plugins");
    if (!fs.existsSync(pluginDir)) fs.mkdirSync(pluginDir);

    const files = fs.readdirSync(pluginDir).filter(f => f.endsWith(".js"));

    for (const file of files) {
        try {
            const mod = await import(`./plugins/${file}`);
            // plugin එකේ cmd() call වෙනවා import වෙද්දීම
            console.log(`📦 Loaded plugin: ${file}`);
        } catch (e) {
            console.error(`❌ Failed to load ${file}:`, e.message);
        }
    }

    console.log(`✅ Total commands loaded: ${commands.length}`);
}