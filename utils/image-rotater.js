import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IMAGE_DIR = path.join(__dirname, "..", "images");
const TOTAL_IMAGES = 12;
let currentIndex = 1;

// 🌟 ඊළඟ image එකේ path එක ගන්න (image_1.jpg → image_12.jpg → ආයේ 1)
export function getNextImage() {
    for (let i = 0; i < TOTAL_IMAGES; i++) {
        const idx = ((currentIndex - 1 + i) % TOTAL_IMAGES) + 1;
        const filePath = path.join(IMAGE_DIR, `image_${idx}.jpg`);
        if (fs.existsSync(filePath)) {
            currentIndex = (idx % TOTAL_IMAGES) + 1;
            return fs.readFileSync(filePath);
        }
    }
    return null; // images නැත්නම්
}

// 🌟 System message (image + caption) යවන්න
export async function sendImageMessage(sock, jid, caption, options = {}) {
    const img = getNextImage();
    if (img) {
        return await sock.sendMessage(jid, {
            image: img,
            caption,
            ...options
        });
    }
    // Image නැත්නම් text fallback
    return await sock.sendMessage(jid, { text: caption, ...options });
}