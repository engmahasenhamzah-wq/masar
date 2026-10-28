export const MAX_ASSISTANT_IMAGE_BYTES = 1_500_000;
export const MAX_ASSISTANT_IMAGES = 2;
export const MAX_ASSISTANT_IMAGE_EDGE = 2200;
export const MAX_ORIGINAL_IMAGE_BYTES = 10_000_000;
export const MAX_IMAGE_DATA_URL_LENGTH =
  Math.ceil(MAX_ASSISTANT_IMAGE_BYTES / 3) * 4 + 64;
export const ASSISTANT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
