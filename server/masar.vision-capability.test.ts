import { describe, expect, it } from "vitest";
import {
  resolveVisionCapability,
  VERIFIED_VISION_EVIDENCE,
} from "./masar/vision-capability";

const now = Date.parse(VERIFIED_VISION_EVIDENCE.checkedAt) + 1_000;

describe("live-catalog and pilot gated vision", () => {
  it("allows the verified model only while its evidence is fresh", () => {
    expect(
      resolveVisionCapability(
        { id: "gpt-6.1-sol" },
        VERIFIED_VISION_EVIDENCE,
        now
      )
    ).toBe(true);
  });
  it("fails closed when the live catalog explicitly disables vision", () => {
    expect(
      resolveVisionCapability(
        { id: "gpt-6.1-sol", capabilities: { supports_vision: false } },
        VERIFIED_VISION_EVIDENCE,
        now
      )
    ).toBe(false);
  });
  it("honors an explicit input modality list", () => {
    expect(
      resolveVisionCapability(
        { id: "gpt-6.1-sol", capabilities: { input_modalities: ["text"] } },
        VERIFIED_VISION_EVIDENCE,
        now
      )
    ).toBe(false);
    expect(
      resolveVisionCapability(
        {
          id: "gpt-6.1-sol",
          capabilities: { input_modalities: ["text", "image"] },
        },
        VERIFIED_VISION_EVIDENCE,
        now
      )
    ).toBe(true);
  });
  it("fails closed without a successful pilot, catalog evidence, or fresh timestamp", () => {
    expect(
      resolveVisionCapability(
        { id: "gpt-6.1-sol" },
        { ...VERIFIED_VISION_EVIDENCE, pilotStatus: 500 },
        now
      )
    ).toBe(false);
    expect(
      resolveVisionCapability(
        { id: "gpt-6.1-sol" },
        { ...VERIFIED_VISION_EVIDENCE, catalogSupportsVision: false },
        now
      )
    ).toBe(false);
    expect(
      resolveVisionCapability(
        { id: "gpt-6.1-sol" },
        VERIFIED_VISION_EVIDENCE,
        now + 8 * 24 * 60 * 60 * 1000
      )
    ).toBe(false);
  });
});
