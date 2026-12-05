import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, MessageCircle, Send, X } from "lucide-react";
import { useMasar } from "@/contexts/MasarContext";
import { sendMasarChat, type AssistantMessage } from "@/lib/assistant-api";
import { Streamdown } from "streamdown";
import MathText from "@/components/masar/MathText";
import { normalizeMathMarkdown } from "@/lib/math-text";

export default function MiniAssistant() {
  const { studyScope } = useMasar();
  const [enabled, setEnabled] = useState(() => localStorage.getItem("masar.mini-assistant") !== "off");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const sync = () => setEnabled(localStorage.getItem("masar.mini-assistant") !== "off");
    window.addEventListener("storage", sync);
    window.addEventListener("masar-mini-toggle", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("masar-mini-toggle", sync);
    };
  }, []);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  if (!enabled) return null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt || busy) return;
    const next = [...messages, { role: "user" as const, content: prompt }];
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const reply = await sendMasarChat({
        messages: next.slice(-8),
        grade: studyScope.grade,
        academicYear: studyScope.academicYear,
        editionYear: studyScope.editionYear,
        editionNumber: studyScope.editionNumber,
        semester: studyScope.semester,
        unit: studyScope.unit,
        mode: "explain",
        search: true,
      });
      setMessages(current => [...current, { role: "assistant" as const, content: reply.reply }].slice(-12));
    } catch (value) {
      setError(value instanceof Error ? value.message : "تعذر الوصول إلى المساعد. أعيدي المحاولة.");
    } finally { setBusy(false); }
  };

  return <div className="mini-assistant">
    <button type="button" className="mini-assistant-trigger" aria-label={open ? "إغلاق مساعد مسار المصغر" : "فتح مساعد مسار المصغر"} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <img src="/manus-storage/async-images/LUvDDJQyqIWnZGKG7ppdRf/image-1.webp" alt="" />
      <span>اسألي المساعد</span>
    </button>
    {open && <section className="mini-assistant-panel" aria-label="محادثة مساعد مسار المصغّر">
      <header><div><strong>مساعد مسار</strong><small>يستخدم خدمة المساعد الحالية</small></div><button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="إغلاق"><X size={17}/></button></header>
      <p className="mini-assistant-notice">يستخدم مساعد مسار استرجاعًا محليًا لمحتوى الكتاب حيث تتوفر مطابقة. إن لم يظهر سند موثق في سياق السؤال، سيصرح المساعد بذلك.</p>
      <div className="mini-assistant-messages" aria-live="polite">
        {messages.length === 0 && <p className="mini-assistant-empty">اكتبي سؤالًا قصيرًا. يمكنك فتح المساعد الكامل للصور والتلميحات والشرح المفصل.</p>}
        {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`mini-message mini-${message.role}`}><span>{message.role === "user" ? "أنتِ" : "مساعد مسار"}</span>{message.role === "assistant" ? <div className="assistant-markdown"><Streamdown>{normalizeMathMarkdown(message.content)}</Streamdown></div> : <MathText text={message.content} />}</div>)}
        {busy && <p className="mini-message mini-assistant-status"><LoaderCircle size={16} className="mini-spin"/> جارٍ إعداد الرد…</p>}
      </div>
      {error && <p className="mini-assistant-error" role="alert">{error}</p>}
      <form onSubmit={submit} className="mini-assistant-form"><input ref={inputRef} value={draft} maxLength={1200} onChange={event => setDraft(event.target.value)} placeholder="اكتبي سؤالك…" aria-label="سؤالك للمساعد"/><button type="submit" className="btn btn-primary btn-small" disabled={busy || !draft.trim()} aria-label="إرسال السؤال"><Send size={16}/></button></form>
      <a className="mini-assistant-full" href="/assistant">فتح المحادثة الكاملة <MessageCircle size={15}/></a>
    </section>}
  </div>;
}
