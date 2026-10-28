import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Bot, Globe2, RefreshCw, ShieldCheck } from "lucide-react";
import { getMasarStatus, type MasarStatus } from "@/lib/assistant-api";

export default function LiveServiceState() {
  const [state, setState] = useState<MasarStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const load = async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      setState(await getMasarStatus(signal));
    } catch (value) {
      if (!signal?.aborted)
        setError(
          value instanceof Error ? value.message : "تعذّر قراءة حالة الخدمة."
        );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);
  return (
    <section className="surface-card" aria-busy={loading}>
      <div className="learning-meta">
        <span className="track-icon">
          <Bot size={21} />
        </span>
        <span className="tag is-olive">حالة فعلية من الخادم</span>
      </div>
      <h2 style={{ margin: ".8rem 0 .3rem" }}>خدمة مساعد مسار</h2>
      {state ? (
        <>
          <p className="form-help">
            النموذج: <strong dir="ltr">{state.model}</strong> ·{" "}
            {state.live ? "متاح" : "غير متاح"}
          </p>
          <div className="learning-meta" style={{ margin: ".8rem 0" }}>
            <span className="tag">
              <Globe2 size={15} />{" "}
              {state.webSearchAvailable
                ? "بحث الويب متاح"
                : "بحث الويب غير متاح"}
            </span>
            <span className="tag">
              {state.catalogStats.sources} مصادر مفهرسة/مسجلة
            </span>
            <span className="tag">
              {state.catalogStats.verified2026} موثقة بسنة 2026
            </span>
          </div>
          <div className="inline-notice">
            <ShieldCheck size={17} />
            <p>
              المصادر تُستورد من النظام؛ المعلم والمدير ليسا ملزمين بإدراجها.
              الخدمة تستخدم أسرار الخادم ولا تعرضها هذه اللوحة العامة.{" "}
              {state.automaticSync.scheduleRegistered
                ? "جدول تحديث مسجل؛ تحقق من سجل آخر نجاح."
                : "لم يُسجل تحديث إنتاج مستمر بعد؛ يتطلب نشر التطبيق وتسجيل الجدولة."}
            </p>
          </div>
        </>
      ) : loading ? (
        <p role="status">جارٍ قراءة حالة المساعد…</p>
      ) : null}
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <div className="hero-actions" style={{ marginTop: ".8rem" }}>
        <Link href="/assistant" className="btn btn-primary btn-small">
          فتح المساعد
        </Link>
        <Link href="/feedback?review=sources" className="btn btn-secondary btn-small">
          مراجعة المصادر
        </Link>
        <button
          type="button"
          className="btn btn-quiet btn-small"
          disabled={loading}
          onClick={() => void load()}
        >
          <RefreshCw size={15} /> تحديث الحالة
        </button>
      </div>
    </section>
  );
}
