import {
  MAX_ASSISTANT_IMAGE_BYTES,
  MAX_ASSISTANT_IMAGE_EDGE,
  MAX_IMAGE_DATA_URL_LENGTH,
} from "../../shared/assistant-image";

export function inspectAssistantImage(
  dataUrl: string
): {
  mime: "image/jpeg" | "image/png";
  width: number;
  height: number;
  bytes: number;
} | null {
  if (dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) return null;
  const match = dataUrl.match(
    /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/
  );
  if (!match || match[2].length % 4 !== 0) return null;
  const buffer = Buffer.from(match[2], "base64");
  if (
    buffer.length < 32 ||
    buffer.length > MAX_ASSISTANT_IMAGE_BYTES ||
    buffer.toString("base64") !== match[2]
  )
    return null;
  let width = 0;
  let height = 0;
  if (match[1] === "image/png") {
    if (
      !buffer
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      buffer.toString("ascii", 12, 16) !== "IHDR" ||
      buffer.readUInt32BE(8) !== 13 ||
      !buffer
        .subarray(-8)
        .equals(Buffer.from([73, 69, 78, 68, 174, 66, 96, 130]))
    )
      return null;
    width = buffer.readUInt32BE(16);
    height = buffer.readUInt32BE(20);
  } else {
    if (
      buffer[0] !== 0xff ||
      buffer[1] !== 0xd8 ||
      buffer.at(-2) !== 0xff ||
      buffer.at(-1) !== 0xd9
    )
      return null;
    const sof = new Set([
      0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce,
      0xcf,
    ]);
    let offset = 2;
    while (offset < buffer.length - 4) {
      if (buffer[offset] !== 0xff) return null;
      while (buffer[offset] === 0xff) offset++;
      const marker = buffer[offset++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > buffer.length) return null;
      const length = buffer.readUInt16BE(offset);
      if (length < 2 || offset + length > buffer.length) return null;
      if (sof.has(marker)) {
        if (length < 8) return null;
        height = buffer.readUInt16BE(offset + 3);
        width = buffer.readUInt16BE(offset + 5);
        break;
      }
      offset += length;
    }
  }
  if (
    width < 16 ||
    height < 16 ||
    width > MAX_ASSISTANT_IMAGE_EDGE ||
    height > MAX_ASSISTANT_IMAGE_EDGE
  )
    return null;
  return {
    mime: match[1] as "image/jpeg" | "image/png",
    width,
    height,
    bytes: buffer.length,
  };
}
