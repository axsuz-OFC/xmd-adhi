import yts from "yt-search";

// 🌟 Search + related 8 (API key නෑ, yt-search scrape කරනවා)
export async function searchYouTube(query, limit = 9) {
    try {
        const res = await yts(query);
        const videos = res.videos.slice(0, limit).map(v => ({
            videoId: v.videoId,
            title: v.title,
            url: v.url,
            thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
            duration: v.timestamp,
            views: v.views,
            author: v.author?.name || "Unknown",
            ago: v.ago
        }));
        return videos;
    } catch (e) {
        console.error("yt-search error:", e.message);
        return [];
    }
}

// 🌟 Channel search
export async function searchChannel(query, limit = 8) {
    try {
        const res = await yts({ query, category: "channels" });
        return res.channels.slice(0, limit).map(c => ({
            name: c.name,
            url: c.url,
            thumbnail: c.thumbnail,
            subs: c.subCount,
            videos: c.videoCount,
            desc: c.description
        }));
    } catch (e) {
        console.error("yt-channel error:", e.message);
        return [];
    }
}