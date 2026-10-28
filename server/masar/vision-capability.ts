export interface VisionEvidence {
  model: string;
  checkedAt: string;
  catalogSupportsVision: boolean;
  pilotStatus: number;
  pilotImageRead: boolean;
}

export const VERIFIED_VISION_EVIDENCE: VisionEvidence = {
  model: "gpt-6.1-sol",
  checkedAt: "2026-10-28T12:56:40Z",
  catalogSupportsVision: true,
  pilotStatus: 200,
  pilotImageRead: true,
};

export function resolveVisionCapability(
  model: { id: string; capabilities?: unknown } | undefined,
  evidence: VisionEvidence,
  now = Date.now()
): boolean {
  const checkedAt = Date.parse(evidence.checkedAt);
  const evidenceAge = now - checkedAt;
  if (
    !model ||
    model.id !== evidence.model ||
    !evidence.catalogSupportsVision ||
    evidence.pilotStatus !== 200 ||
    !evidence.pilotImageRead ||
    !Number.isFinite(checkedAt) ||
    evidenceAge < 0 ||
    evidenceAge > 7 * 24 * 60 * 60 * 1000
  )
    return false;
  const caps = model.capabilities as Record<string, unknown> | undefined;
  const explicit = caps?.supports_vision ?? caps?.vision;
  if (explicit === false) return false;
  if (explicit === true) return true;
  const modalities = caps?.input_modalities;
  if (Array.isArray(modalities)) return modalities.includes("image");
  // The project catalog currently advertises tools only, not input modalities.
  // The exact model is therefore gated on the separately recorded live catalog + image pilot.
  return true;
}
