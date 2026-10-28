import {
  ASSISTANT_IMAGE_TYPES,
  MAX_ASSISTANT_IMAGE_BYTES,
  MAX_ASSISTANT_IMAGE_EDGE,
  MAX_ORIGINAL_IMAGE_BYTES,
} from "@shared/assistant-image";

export type PreparedAssistantImage = {
  dataUrl: string;
  name: string;
  width: number;
  height: number;
};

export async function prepareAssistantImage(
  file: File
): Promise<PreparedAssistantImage> {
  if (!(ASSISTANT_IMAGE_TYPES as readonly string[]).includes(file.type))
    throw new Error(
      "اختاري صورة PNG أو JPEG أو WebP فقط؛ ملفات PDF وHEIC غير مدعومة هنا."
    );
  if (file.size > MAX_ORIGINAL_IMAGE_BYTES || file.size === 0)
    throw new Error("حجم الصورة الأصلية يجب أن يكون أقل من ١٠ ميغابايت.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("تعذرت قراءة الصورة. جرّبي تصديرها بصيغة JPEG أو PNG.");
  }
  try {
    if (
      bitmap.width < 16 ||
      bitmap.height < 16 ||
      bitmap.width * bitmap.height > 24_000_000
    )
      throw new Error(
        "أبعاد الصورة غير مناسبة. قصّي المسألة أو التقطي صورة أوضح أقل من ٢٤ مليون بكسل."
      );
    const scale = Math.min(
      1,
      MAX_ASSISTANT_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("تعذر تجهيز الصورة في هذا المتصفح.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob: Blob | null = null;
    for (const quality of [0.92, 0.82, 0.7, 0.58]) {
      blob = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, "image/jpeg", quality)
      );
      if (blob && blob.size <= MAX_ASSISTANT_IMAGE_BYTES) break;
    }
    if (!blob || blob.size > MAX_ASSISTANT_IMAGE_BYTES)
      throw new Error(
        "الصورة أكبر من حد الإرسال بعد التجهيز. قصّي الجزء الذي يحتوي المسألة."
      );
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        typeof reader.result === "string"
          ? resolve(reader.result)
          : reject(new Error("تعذرت قراءة الصورة المجهزة."));
      reader.onerror = () => reject(new Error("تعذرت قراءة الصورة المجهزة."));
      reader.readAsDataURL(blob);
    });
    return {
      dataUrl,
      name: file.name.slice(0, 120),
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    bitmap.close();
  }
}
