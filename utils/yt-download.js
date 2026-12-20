import * as ytdl from "@distube/ytdl-core";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import fs from "fs";
import path from "path";
import os from "os";

ffmpeg.setFfmpegPath(ffmpegPath);

// 🌟 Audio (mp3) download + convert
export async function downloadAudio(url) {
    const info = await ytdl.getInfo(url);
    const title = info.videoDetails.title.replace(/[^\w\s-]/g, "").slice(0, 50) || "audio";
    const tmpIn = path.join(os.tmpdir(), `${Date.now()}.m4a`);
    const tmpOut = path.join(os.tmpdir(), `${Date.now()}.mp3`);

    await new Promise((resolve, reject) => {
        const stream = ytdl(url, { filter: "audioonly", quality: "highestaudio" });
        const ws = fs.createWriteStream(tmpIn);
        stream.pipe(ws);
        ws.on("finish", resolve);
        ws.on("error", reject);
        stream.on("error", reject);
    });

    await new Promise((resolve, reject) => {
        ffmpeg(tmpIn)
            .toFormat("mp3")
            .audioBitrate(128)
            .save(tmpOut)
            .on("end", resolve)
            .on("error", reject);
    });

    const buffer = fs.readFileSync(tmpOut);
    try { fs.unlinkSync(tmpIn); } catch {}
    try { fs.unlinkSync(tmpOut); } catch {}

    return {
        buffer,
        title,
        mimetype: "audio/mpeg",
        fileName: `${title}.mp3`
    };
}

// 🌟 Video (mp4) download
export async function downloadVideo(url, quality = "360p") {
    const info = await ytdl.getInfo(url);
    const title = info.videoDetails.title.replace(/[^\w\s-]/g, "").slice(0, 50) || "video";
    const tmpOut = path.join(os.tmpdir(), `${Date.now()}.mp4`);

    const format = info.formats
        .filter(f => f.hasVideo && f.hasAudio && f.container === "mp4")
        .find(f => f.qualityLabel === quality)
        || info.formats.find(f => f.hasVideo && f.hasAudio && f.container === "mp4")
        || info.formats.find(f => f.hasVideo && f.hasAudio);

    if (!format) throw new Error("No playable format found");

    await new Promise((resolve, reject) => {
        const stream = ytdl(url, { format });
        const ws = fs.createWriteStream(tmpOut);
        stream.pipe(ws);
        ws.on("finish", resolve);
        ws.on("error", reject);
        stream.on("error", reject);
    });

    const buffer = fs.readFileSync(tmpOut);
    try { fs.unlinkSync(tmpOut); } catch {}

    return {
        buffer,
        title,
        mimetype: "video/mp4",
        fileName: `${title}.mp4`
    };
}