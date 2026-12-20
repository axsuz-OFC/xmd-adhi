import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);
let db = null;

export async function connectDB() {
    if (db) return db;
    await client.connect();
    db = client.db("xmd_adhi");

    // 🌟 TTL index - දවස් 10කට පස්සේ auto delete
    await db.collection("meta").createIndex(
        { createdAt: 1 },
        { expireAfterSeconds: 10 * 24 * 60 * 60, name: "ttl_10days" }
    );

    console.log("✅ MongoDB connected");
    return db;
}

export function getDB() {
    if (!db) throw new Error("DB not connected");
    return db;
}
