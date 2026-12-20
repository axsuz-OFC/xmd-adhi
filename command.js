export const commands = [];

export function cmd(info, func) {
    const data = { ...info };
    data.function = func;

    if (!data.pattern) throw new Error("Command pattern is required");
    if (!data.dontAddCommandList) data.dontAddCommandList = false;
    if (!data.desc) data.desc = "";
    if (!data.category) data.category = "misc";
    if (!data.filename) data.filename = "Not Provided";
    if (!data.alias) data.alias = [];

    // Duplicate pattern check
    const exists = commands.find(c => c.pattern === data.pattern);
    if (exists) {
        console.log(`⚠️ Command "${data.pattern}" already registered, skipping.`);
        return data;
    }

    commands.push(data);
    return data;
}