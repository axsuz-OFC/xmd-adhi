import baileys from "@whiskeysockets/baileys";
const { initAuthCreds, BufferJSON, proto } = baileys;

import { getDB } from "./mongo.js";

export async function useMongoAuthState(number) {
    const db = getDB();
    const credsCol = db.collection("creds");
    const keysCol = db.collection("keys");

    const readData = async (col, id) => {
        const doc = await col.findOne({ _id: id });
        return doc ? JSON.parse(JSON.stringify(doc.data), BufferJSON.reviver) : null;
    };

    const writeData = async (col, id, data) => {
        const str = JSON.stringify(data, BufferJSON.replacer);
        await col.updateOne(
            { _id: id },
            { $set: { data: JSON.parse(str), updatedAt: new Date() } },
            { upsert: true }
        );
    };

    const removeData = async (col, id) => {
        await col.deleteOne({ _id: id });
    };

    const credsId = `${number}:creds`;
    let creds = await readData(credsCol, credsId);
    if (!creds) {
        creds = initAuthCreds();
        await writeData(credsCol, credsId, creds);
    }

    const state = {
        creds,
        keys: {
            get: async (type, ids) => {
                const data = {};
                for (const id of ids) {
                    const keyId = `${number}:${type}:${id}`;
                    const val = await readData(keysCol, keyId);
                    if (val) {
                        if (type === "app-state-sync-key" && val.keyData) {
                            data[id] = proto.Message.AppStateSyncKeyData.fromObject(val.keyData);
                        } else {
                            data[id] = val;
                        }
                    }
                }
                return data;
            },
            set: async (data) => {
                for (const [type, ids] of Object.entries(data)) {
                    for (const [id, value] of Object.entries(ids)) {
                        const keyId = `${number}:${type}:${id}`;
                        if (value) {
                            await writeData(keysCol, keyId, value);
                        } else {
                            await removeData(keysCol, keyId);
                        }
                    }
                }
            },
        },
    };

    const saveCreds = async () => {
        await writeData(credsCol, credsId, state.creds);
    };

    const clearAll = async () => {
        await credsCol.deleteOne({ _id: credsId });
        await keysCol.deleteMany({ _id: { $regex: `^${number}:` } });
    };

    return { state, saveCreds, clearAll };
}