import { describe, expect, it } from "vitest";
import { inspectAssistantImage } from "./masar/image-input";
import { MAX_ASSISTANT_IMAGE_BYTES } from "../shared/assistant-image";

function png(width = 100, height = 80) {
  const b = Buffer.alloc(45);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(b);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12);
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  Buffer.from([73, 69, 78, 68, 174, 66, 96, 130]).copy(b, 37);
  return `data:image/png;base64,${b.toString("base64")}`;
}
function jpeg() {
  const b = Buffer.alloc(40);
  b[0] = 255;
  b[1] = 216;
  b[2] = 255;
  b[3] = 192;
  b.writeUInt16BE(17, 4);
  b[6] = 8;
  b.writeUInt16BE(70, 7);
  b.writeUInt16BE(90, 9);
  b[38] = 255;
  b[39] = 217;
  return `data:image/jpeg;base64,${b.toString("base64")}`;
}
describe("bounded ephemeral image input", () => {
  it("accepts a normalized PNG/JPEG signature and dimensions", () => {
    expect(inspectAssistantImage(png())).toMatchObject({
      mime: "image/png",
      width: 100,
      height: 80,
    });
    expect(inspectAssistantImage(jpeg())).toMatchObject({
      mime: "image/jpeg",
      width: 90,
      height: 70,
    });
  });
  it("rejects arbitrary URLs, SVG, and a mismatched MIME", () => {
    expect(inspectAssistantImage("https://127.0.0.1/private.png")).toBeNull();
    expect(
      inspectAssistantImage("data:image/svg+xml;base64,PHN2Zy8+")
    ).toBeNull();
    expect(
      inspectAssistantImage(png().replace("image/png", "image/jpeg"))
    ).toBeNull();
  });
  it("rejects malformed padding or invalid base64", () => {
    expect(inspectAssistantImage(png() + "!")).toBeNull();
    expect(inspectAssistantImage("data:image/png;base64,AAAA=")).toBeNull();
  });
  it("rejects dimensions outside the normalized bounds", () => {
    expect(inspectAssistantImage(png(2201, 100))).toBeNull();
    expect(inspectAssistantImage(png(15, 100))).toBeNull();
  });
  it("rejects excessive decoded bytes", () => {
    const big = `data:image/png;base64,${Buffer.alloc(MAX_ASSISTANT_IMAGE_BYTES + 1).toString("base64")}`;
    expect(inspectAssistantImage(big)).toBeNull();
  });
});
