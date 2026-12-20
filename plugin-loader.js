import fs from "fs";
import path from "path";
import { commands } from "./command.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Recursive function — subfolders වලත් .js files හොයනවා
function collectJsFiles(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results = results.concat(collectJsFiles(full));
        } else if (entry.isFile() && entry.name.endsWith(".js")) {
            results.push(full);
        }
    }
    return results;
}

export async function loadPlugins() {
    const pluginDir = path.join(__dirname, "plugins");
    if (!fs.existsSync(pluginDir)) fs.mkdirSync(pluginDir);

    const files = collectJsFiles(pluginDir);

    for (const fullPath of files) {
        const rel = path.relative(pluginDir, fullPath);
        try {
            // pathToFileURL එකෙන් Windows/Linux දෙකටම වැඩ කරන import
            const url = new URL(`file://${fullPath}`).href;
            await import(url);
            console.log(`📦 Loaded: ${rel}`);
        } catch (e) {
            console.error(`❌ Failed ${rel}:`, e.message);
        }
    }

    console.log(`✅ Total commands loaded: ${commands.length}`);
}