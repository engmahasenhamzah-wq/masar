import { useEffect, useRef } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import {
  prepareAssistantImage,
  type PreparedAssistantImage,
} from "@/lib/prepare-assistant-image";

export default function ImageAttachmentPicker({
  value,
  onChange,
  busy,
  preparing,
  onPreparing,
  available,
  onError,
}: {
  value: PreparedAssistantImage | null;
  onChange: (value: PreparedAssistantImage | null) => void;
  busy: boolean;
  preparing: boolean;
  onPreparing: (value: boolean) => void;
  available: boolean;
  onError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const generationRef = useRef(0);
  useEffect(
    () => () => {
      generationRef.current++;
    },
    []
  );
  const selectFile = async (file: File) => {
    const generation = ++generationRef.current;
    onChange(null);
    onError("");
    onPreparing(true);
    try {
      const image = await prepareAssistantImage(file);
      if (generation === generationRef.current) {
        onChange(image);
        onError("");
      }
    } catch (error) {
      if (generation === generationRef.current)
        onError(error instanceof Error ? error.message : "تعذر تجهيز الصورة.");
    } finally {
      if (generation === generationRef.current) onPreparing(false);
    }
  };
  return (
    <div className="assistant-attachments">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label="اختيار صورة المسألة"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void selectFile(file);
        }}
      />
      <button
        className="assistant-attach-button"
        type="button"
        disabled={busy || preparing || !available}
        onClick={() => inputRef.current?.click()}
        title={
          available
            ? "PNG / JPEG / WebP — حتى 10 ميغابايت قبل التجهيز"
            : "تجري تهيئة خدمة قراءة الصور أو أنها غير متاحة"
        }
      >
        {preparing ? (
          <Loader2 size={17} className="assistant-spin" />
        ) : (
          <ImagePlus size={17} />
        )}
        {preparing
          ? "أجهّز الصورة…"
          : value
            ? "تغيير الصورة"
            : "أضيفي صورة المسألة"}
      </button>
      <small>
        {available
          ? "PNG · JPEG · WebP، صورة لكل رسالة. تُصغّر وتُزال بياناتها الوصفية قبل الإرسال."
          : "قراءة الصور غير متاحة حاليًا؛ اكتبي نص المسألة بدل إرفاق صورة."}
      </small>
      {value && (
        <div className="assistant-image-preview">
          <img
            src={value.dataUrl}
            alt="معاينة صورة المسألة المرفقة قبل الإرسال"
          />
          <div>
            <strong>صورة جاهزة للإرسال</strong>
            <span>
              {value.width > 0
                ? `${value.width} × ${value.height} بكسل`
                : "المرفق محفوظ في ذاكرة هذه الجلسة لإعادة المحاولة"}
            </span>
            <small>تأكدي من وضوح الأرقام، ولا ترفقي بيانات شخصية.</small>
          </div>
          <button
            type="button"
            className="assistant-icon-button"
            aria-label="إزالة الصورة المرفقة"
            disabled={busy}
            onClick={() => {
              generationRef.current++;
              onChange(null);
              onPreparing(false);
            }}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
