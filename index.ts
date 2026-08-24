interface AutoCorrectEntry {
    before: string;
    after: string;
}
type AutoCorrectList = Array<AutoCorrectEntry>

const aclList = await parseACL("MSO0127.acl");

const cpNameMap = new Map<number, string>();
await fetch("https://www.unicode.org/Public/UNIDATA/UnicodeData.txt")
    .then(res => res.text())
    .then(text => text.split("\n").forEach(line => {
        const parts = line.split(";");
        cpNameMap.set(parseInt(parts[0]!, 16), parts[1]!);
    }))

const dictFile = Bun.file("SKK-JISYO.math");
if (await dictFile.exists()) {
    await dictFile.unlink();
}
const writer = dictFile.writer();

await writer.write(";;; -*- coding: utf-8 -*-\n;; okuri-ari entries.\n;; okuri-nasi entries.\n");
for (const entry of aclList) {
    if (entry.before.startsWith("\\")) {
        await writer.write(entry.before.slice(1));
    } else {
        await writer.write(entry.before);
    }
    await writer.write(` /${entry.after};${cpNameMap.get(entry.after.codePointAt(0)!) || ""}/\n`);
}

async function parseACL(aclFile: string): Promise<AutoCorrectList> {
    const dataView = await Bun.file(aclFile).arrayBuffer().then(buffer => new DataView(buffer));

    if (!(dataView.getUint8(0) === 0x04 && dataView.getUint8(1) === 0x01 && dataView.getUint8(2) === 0x96)) {
        throw new Error("Invalid header?");
    }
    // const entryCount = dataView.getUint32(12, true);
    // const functionCount = dataView.getUint32(16, true);

    const list: AutoCorrectList = [];
    const utf16Decoder = new TextDecoder("utf-16");

    let pointer = 0x14;
    while (pointer < dataView.byteLength) {
        const beforeLength = dataView.getUint16(pointer, true);
        if (beforeLength === 0) {
            break;
        }
        pointer += 2;
        const before = utf16Decoder.decode(dataView.buffer.slice(pointer, pointer + 2 * beforeLength));
        pointer += 2 * beforeLength;
        pointer += 2; // NULL
        const afterLength = dataView.getUint16(pointer, true);
        pointer += 2;
        const after = utf16Decoder.decode(dataView.buffer.slice(pointer, pointer + 2 * afterLength));
        pointer += 2 * afterLength;
        pointer += 2; // NULL
        list.push({ before, after });
        // console.log(`before: ${before}, after: ${after}`);
    }
    // console.log(`autocorrect count: ${list.length}`);

    // pointer += 2; // 0x00

    // while (pointer < dataView.byteLength) {
    //     const nazoLength = dataView.getUint16(pointer, true);
    //     if (nazoLength === 0) {
    //         break;
    //     }
    //     pointer += 2;
    //     const nazo = utf16Decoder.decode(dataView.buffer.slice(pointer, pointer + 2 * nazoLength));
    //     pointer += 2 * nazoLength;
    //     pointer += 2; // NULL
    //     console.log(`nazo: ${nazo}`);
    // }

    // pointer += 6; // 0x000000

    // let functionCount = 0;
    // while (pointer < dataView.byteLength) {
    //     const functionLength = dataView.getUint16(pointer, true);
    //     if (functionLength === 0) {
    //         break;
    //     }
    //     pointer += 2;
    //     const functionName = utf16Decoder.decode(dataView.buffer.slice(pointer, pointer + 2 * functionLength));
    //     pointer += 2 * functionLength;
    //     pointer += 2; // NULL
    //     console.log(`function: ${functionName}`);
    //     functionCount++;
    // }

    // 0x00

    return list;
}