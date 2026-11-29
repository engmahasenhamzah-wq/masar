import { Streamdown } from "streamdown";
import MathText from "@/components/masar/MathText";
import { normalizeMathMarkdown } from "@/lib/math-text";
import { Link } from "wouter";
import {
  BookOpen,
  ChevronDown,
  CircleHelp,
  ExternalLink,
  Globe2,
  ImageIcon,
  Loader2,
  Menu,
  MessageCircle,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useMasar } from "@/contexts/MasarContext";
import {
  getMasarStatus,
  isAbortError,
  sendMasarChat,
  type AssistantMode,
  type AssistantMessage,
  type MasarStatus,
} from "@/lib/assistant-api";
import GeoGebraPlot, {
  normalizeGeoGebraEquation,
} from "@/components/masar/GeoGebraPlot";
import StudyScopeFilters from "@/components/masar/StudyScopeFilters";
import ImageAttachmentPicker from "@/components/masar/ImageAttachmentPicker";
import type { PreparedAssistantImage } from "@/lib/prepare-assistant-image";
import type { GeoGebraPlan } from "@shared/geogebra";
import { MAX_ASSISTANT_IMAGES } from "@shared/assistant-image";

const SUGGESTIONS = [
  "اشرح لي الفكرة خطوة بخطوة",
  "أعطني تلميحًا دون كشف الحل كاملًا",
  "قارن بين طريقتين لحل هذه المسألة",
  "ما علاقة هذا المفهوم بمثال من الحياة؟",
];

const MODE_OPTIONS: Array<{
  value: AssistantMode;
  label: string;
  hint: string;
}> = [
  { value: "hint", label: "تلميح", hint: "وجّهني دون الحل الكامل" },
  { value: "solution", label: "حل", hint: "اعرض الحل مع الخطوات" },
  { value: "explain", label: "شرح", hint: "فسّر الفكرة والسياق" },
];

type WorkspaceMessage = AssistantMessage & {
  id: string;
  verifiedContext?: boolean;
  webUsed?: boolean;
  warnings?: string[];
  elapsedMs?: number;
  tools?: string[];
  model?: string;
  geoCommand?: string;
  geogebra?: GeoGebraPlan;
  imageRead?: boolean;
  imageName?: string;
};

type SessionChat = {
  id: string;
  title: string;
  messages: WorkspaceMessage[];
};

function newSession(): SessionChat {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "محادثة جديدة",
    messages: [],
  };
}

function titleFromPrompt(prompt: string) {
  const clean = prompt.replace(/\s+/g, " ").trim();
  return clean.length > 34 ? `${clean.slice(0, 34)}…` : clean;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function equationFromAnswer(text: string) {
  const match = text.match(
    /(?:^|[^A-Za-z])(?<label>f\s*\(\s*x\s*\)|y)\s*=\s*(?<expression>[^\n$`;]+)/i
  );
  if (!match?.groups?.label || !match.groups.expression) return undefined;
  const expression = match.groups.expression
    .replace(/\\(?:left|right)/g, "")
    .replace(/\\cdot/g, "*")
    .replace(/\\times/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\^\{([^}]+)\}/g, "^($1)")
    .replace(/[{}]/g, "")
    .replace(/[.،؛,\s]+$/g, "")
    .trim();
  const command = normalizeGeoGebraEquation(
    `${match.groups.label}=${expression}`
  );
  return command ?? undefined;
}

function safeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function apiErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return "تعذر تنفيذ الطلب. يمكنك المحاولة مرة أخرى.";
}

export default function AssistantWorkspace() {
  const { geoActivities, studyScope, updateStudyScope } = useMasar();
  const [sessions, setSessions] = useState<SessionChat[]>(() => [newSession()]);
  const [activeId, setActiveId] = useState(() => sessions[0]?.id ?? "");
  const [input, setInput] = useState("");
  const grade = studyScope.grade;
  const [mode, setMode] = useState<AssistantMode>("explain");
  const [search, setSearch] = useState(true);
  const [status, setStatus] = useState<MasarStatus | null>(null);
  const [statusError, setStatusError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [geoOpen, setGeoOpen] = useState(false);
  const [geoPlan, setGeoPlan] = useState<GeoGebraPlan | null>(null);
  const [autoPlot, setAutoPlot] = useState(true);
  const [selectedImage, setSelectedImage] =
    useState<PreparedAssistantImage | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = { ...studyScope };
    const requestedGrade = params.get("grade");
    const requestedYear = params.get("academicYear");
    const requestedEdition = params.get("editionYear");
    const requestedNumber = params.get("editionNumber");
    const requestedSemester = params.get("semester");
    const requestedUnit = params.get("unit");
    const requestedPrompt = params.get("prompt");
    if (requestedPrompt && requestedPrompt.length <= 6000)
      setInput(requestedPrompt);
    if (requestedGrade && /^(?:[1-9]|1[0-2])$/.test(requestedGrade))
      next.grade = requestedGrade;
    if (requestedYear && /^20\d{2}-20\d{2}$/.test(requestedYear))
      next.academicYear = requestedYear;
    if (requestedEdition && /^20\d{2}(?:-20\d{2})?$/.test(requestedEdition))
      next.editionYear = requestedEdition;
    if (requestedNumber && ["all", "first", "second"].includes(requestedNumber))
      next.editionNumber = requestedNumber as typeof next.editionNumber;
    if (requestedSemester && ["all", "1", "2"].includes(requestedSemester))
      next.semester = requestedSemester as typeof next.semester;
    if (requestedUnit && requestedUnit.length <= 120) next.unit = requestedUnit;
    updateStudyScope(next);
  }, []);
  const abortRef = useRef<AbortController | null>(null);
  const requestVersionRef = useRef(0);
  const activeIdRef = useRef(activeId);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeSession = useMemo(
    () => sessions.find(session => session.id === activeId) ?? sessions[0],
    [activeId, sessions]
  );
  const messages = activeSession?.messages ?? [];
  const inputLimit = status?.limits.inputCharacters ?? 12000;
  const conversationLimit = status?.limits.conversationCharacters ?? 48000;
  const messageLimit = status?.limits.messages ?? 50;
  const isWebReady = Boolean(status?.live && status.webSearchAvailable);
  const recentSessions = sessions
    .filter(session => session.messages.length > 0)
    .slice()
    .reverse()
    .slice(0, 6);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    const controller = new AbortController();
    void getMasarStatus(controller.signal)
      .then(nextStatus => {
        setStatus(nextStatus);
        setStatusError("");
        if (!nextStatus.webSearchAvailable) setSearch(false);
      })
      .catch(nextError => {
        if (!isAbortError(nextError))
          setStatusError(apiErrorMessage(nextError));
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const updateSession = useCallback(
    (sessionId: string, update: (session: SessionChat) => SessionChat) => {
      setSessions(current =>
        current.map(session =>
          session.id === sessionId ? update(session) : session
        )
      );
    },
    []
  );

  const openSession = (sessionId: string) => {
    requestVersionRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    activeIdRef.current = sessionId;
    setActiveId(sessionId);
    setIsLoading(false);
    setPendingPrompt("");
    setLastFailedPrompt("");
    setError("");
    setInfo("");
    const lastMessage = sessions
      .find(session => session.id === sessionId)
      ?.messages.at(-1);
    const unanswered = lastMessage?.role === "user" ? lastMessage : null;
    setInput(unanswered?.content ?? "");
    setSelectedImage(
      unanswered?.image
        ? {
            dataUrl: unanswered.image,
            name: unanswered.imageName ?? "صورة المسألة",
            width: 0,
            height: 0,
          }
        : null
    );
    setLastFailedPrompt(unanswered?.content ?? "");
    setIsPreparingImage(false);
    setGeoPlan(null);
    setGeoOpen(false);
    setSidebarOpen(false);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const startNewChat = () => {
    const session = newSession();
    setSessions(current => [...current, session]);
    openSession(session.id);
  };

  const sendPrompt = async (prompt: string, appendUser: boolean) => {
    const attached = appendUser ? selectedImage : null;
    const trimmedPrompt =
      prompt.trim() ||
      (attached
        ? "اقرئي المسألة في الصورة وساعديني وفق طريقة المساعدة المختارة."
        : "");
    const sessionId = activeIdRef.current;
    const session = sessions.find(item => item.id === sessionId);
    if (!trimmedPrompt || !session || isLoading || isPreparingImage) return;

    const currentMessages = session.messages;
    // Replace an unanswered failed/cancelled user turn rather than duplicating it.
    const baseMessages =
      currentMessages.at(-1)?.role === "user"
        ? currentMessages.slice(0, -1)
        : currentMessages;
    const outgoingMessages = appendUser
      ? [
          ...baseMessages,
          {
            id: `user-${Date.now()}`,
            role: "user" as const,
            content: trimmedPrompt,
            ...(attached
              ? { image: attached.dataUrl, imageName: attached.name }
              : {}),
          },
        ]
      : currentMessages;
    const apiMessages: AssistantMessage[] = outgoingMessages.map(
      ({ role, content, image }) => ({
        role,
        content,
        ...(image ? { image } : {}),
      })
    );
    const totalCharacters = apiMessages.reduce(
      (total, item) => total + item.content.length,
      0
    );

    if (apiMessages.length > messageLimit) {
      setError(
        `وصلت المحادثة إلى حد ${formatNumber(messageLimit)} رسالة. ابدأ محادثة جديدة للمتابعة.`
      );
      return;
    }
    if (
      trimmedPrompt.length > inputLimit ||
      totalCharacters > conversationLimit
    ) {
      setError(
        `حد السؤال ${formatNumber(inputLimit)} حرف، وحد المحادثة ${formatNumber(conversationLimit)} حرف. ابدئي محادثة جديدة أو اختصري السؤال.`
      );
      return;
    }
    if (
      apiMessages.filter(message => message.image).length > MAX_ASSISTANT_IMAGES
    ) {
      setError(
        "يمكن إرسال صورتين في المحادثة الواحدة؛ ابدئي محادثة جديدة لصورة أخرى."
      );
      return;
    }

    const requestVersion = ++requestVersionRef.current;
    const isCurrentRequest = () =>
      activeIdRef.current === sessionId &&
      requestVersionRef.current === requestVersion;

    if (appendUser) {
      updateSession(sessionId, current => ({
        ...current,
        title:
          current.messages.length === 0
            ? titleFromPrompt(trimmedPrompt)
            : current.title,
        messages: outgoingMessages,
      }));
      setInput("");
      setSelectedImage(null);
    }

    setError("");
    setInfo("");
    setLastFailedPrompt("");
    setPendingPrompt(trimmedPrompt);
    setIsLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await sendMasarChat(
        {
          messages: apiMessages,
          grade,
          academicYear: studyScope.academicYear,
          editionYear: studyScope.editionYear,
          editionNumber: studyScope.editionNumber,
          semester: studyScope.semester,
          unit: studyScope.unit,
          mode,
          search: isWebReady && search,
        },
        controller.signal
      );
      if (!isCurrentRequest()) return;
      const assistantMessage: WorkspaceMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.reply,
        verifiedContext: response.verifiedContext,
        webUsed: response.webUsed,
        warnings: response.warnings,
        elapsedMs: response.elapsedMs,
        tools: response.tools,
        model: response.model,
        geoCommand: equationFromAnswer(response.reply),
        geogebra: response.geogebra,
        imageRead: response.imageRead,
      };
      updateSession(sessionId, current => ({
        ...current,
        messages: [...current.messages, assistantMessage],
      }));
      if (response.geogebra && autoPlot && mode !== "hint") {
        setGeoPlan(response.geogebra);
        setGeoOpen(true);
      }
      setPendingPrompt("");
    } catch (nextError) {
      const imageTurn = outgoingMessages.at(-1);
      if (isCurrentRequest() && imageTurn?.image) {
        setSelectedImage({
          dataUrl: imageTurn.image,
          name: imageTurn.imageName ?? "صورة المسألة",
          width: 0,
          height: 0,
        });
      }
      if (isAbortError(nextError)) {
        if (isCurrentRequest()) {
          setInput(trimmedPrompt);
          setInfo(
            "أُلغي الطلب. بقي سؤالك في الحقل ويمكنك تعديله أو إرساله مجددًا."
          );
        }
        return;
      }
      if (isCurrentRequest()) {
        setInput(trimmedPrompt);
        setLastFailedPrompt(trimmedPrompt);
        setError(apiErrorMessage(nextError));
      }
    } finally {
      if (isCurrentRequest()) {
        setIsLoading(false);
        setPendingPrompt("");
        abortRef.current = null;
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if ((!input.trim() && !selectedImage) || isLoading || isPreparingImage)
      return;
    void sendPrompt(input, true);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if ((input.trim() || selectedImage) && !isLoading && !isPreparingImage)
        void sendPrompt(input, true);
    }
  };

  const cancelRequest = () => {
    if (!isLoading) return;
    const unanswered = activeSession?.messages.at(-1);
    requestVersionRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setPendingPrompt("");
    if (unanswered?.role === "user") {
      setInput(unanswered.content);
      setSelectedImage(
        unanswered.image
          ? {
              dataUrl: unanswered.image,
              name: unanswered.imageName ?? "صورة المسألة",
              width: 0,
              height: 0,
            }
          : null
      );
      setLastFailedPrompt(unanswered.content);
      setInfo(
        "أُلغي الطلب. بقي سؤالك ومرفقه في الجلسة ويمكنك إعادة المحاولة أو تعديلهما."
      );
    }
  };

  const changeAttachment = (image: PreparedAssistantImage | null) => {
    setSelectedImage(image);
    setError("");
    setLastFailedPrompt("");
    const sessionId = activeIdRef.current;
    updateSession(sessionId, session => {
      const last = session.messages.at(-1);
      if (last?.role !== "user") return session;
      const {
        image: _oldImage,
        imageName: _oldName,
        ...withoutOldImage
      } = last;
      return {
        ...session,
        messages: [
          ...session.messages.slice(0, -1),
          {
            ...withoutOldImage,
            ...(image ? { image: image.dataUrl, imageName: image.name } : {}),
          },
        ],
      };
    });
  };

  const assistantStatusLabel = status
    ? status.live
      ? "متصل"
      : "غير متصل"
    : statusError
      ? "تعذر التحقق"
      : "جارِ فحص الاتصال";

  return (
    <div className="assistant-page" dir="rtl">
      <div className="assistant-mobile-bar">
        <button
          className="assistant-icon-button"
          type="button"
          aria-label="فتح قائمة المحادثات"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen(true)}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <div className="assistant-mobile-brand">
          <span className="assistant-brand-mark" aria-hidden="true">
            <img src="/masar-logo.svg" alt="" width="36" height="36" />
          </span>
          <strong>مسار</strong>
        </div>
        <button
          className="assistant-icon-button"
          type="button"
          aria-label="محادثة جديدة"
          onClick={startNewChat}
        >
          <Plus size={20} aria-hidden="true" />
        </button>
      </div>

      {sidebarOpen && (
        <button
          className="assistant-sidebar-backdrop"
          type="button"
          aria-label="إغلاق قائمة المحادثات"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`assistant-sidebar${sidebarOpen ? " is-open" : ""}`}
        aria-label="مساحة محادثات مسار"
      >
        <div className="assistant-sidebar-top">
          <div className="assistant-sidebar-brand">
            <span className="assistant-brand-mark" aria-hidden="true">
              <img src="/masar-logo.svg" alt="" width="36" height="36" />
            </span>
            <div>
              <strong>مسار</strong>
              <span>مساعد للفهم المتدرّج</span>
            </div>
          </div>
          <button
            className="assistant-icon-button assistant-sidebar-close"
            type="button"
            aria-label="إغلاق قائمة المحادثات"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <button
          className="assistant-new-chat"
          type="button"
          onClick={startNewChat}
        >
          <Plus size={17} aria-hidden="true" />
          محادثة جديدة
        </button>

        <div className="assistant-sidebar-label">المحادثات الأخيرة</div>
        <div className="assistant-recent-list">
          {recentSessions.length ? (
            recentSessions.map(session => (
              <button
                className={`assistant-recent-item${session.id === activeId ? " is-active" : ""}`}
                type="button"
                key={session.id}
                aria-current={session.id === activeId ? "page" : undefined}
                onClick={() => openSession(session.id)}
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>
                  <MathText text={session.title} multiline={false} />
                </span>
              </button>
            ))
          ) : (
            <p className="assistant-sidebar-empty">
              ستظهر محادثاتك هنا خلال هذه الجلسة فقط.
            </p>
          )}
        </div>

        <nav className="assistant-sidebar-nav" aria-label="روابط مسار المساعدة">
          <Link
            href="/feedback?review=sources"
            onClick={() => setSidebarOpen(false)}
          >
            <CircleHelp size={17} aria-hidden="true" />
            اقتراح أو مراجعة مصدر
            <span className="assistant-nav-hint">الملاحظات</span>
          </Link>
          <Link href="/training" onClick={() => setSidebarOpen(false)}>
            <BookOpen size={17} aria-hidden="true" />
            التدريب
          </Link>
        </nav>

        <div className="assistant-sidebar-status">
          <div className="assistant-sidebar-status-title">
            <span
              className={`assistant-status-dot${status?.live ? " is-live" : ""}`}
              aria-hidden="true"
            />
            <span>حالة المساعد</span>
          </div>
          <strong>{assistantStatusLabel}</strong>
          <span className="assistant-sidebar-model">
            {status?.model || "لم يصل اسم النموذج بعد"}
          </span>
          {status && (
            <span className="assistant-sidebar-limit">
              {formatNumber(status.limits.messages)} رسالة ·{" "}
              {formatNumber(status.limits.inputCharacters)} حرف
            </span>
          )}
        </div>
      </aside>

      <main className="assistant-main">
        <header className="assistant-hero">
          <div>
            <div className="assistant-kicker">
              <span /> مساحة مسار الذكية
            </div>
            <h1>لنحوّل سؤالك إلى خطوة مفهومة</h1>
            <p>
              {status?.visionAvailable
                ? "اكتبي سؤالًا أو أرفقي صورة مسألة. سأقرأ ما يظهر بوضوح، وأشرح الحل، وأجهّز تمثيلًا رياضيًا عندما يفيد فهمك."
                : "اكتبي سؤالك، وسأشرح الحل خطوة بخطوة، وأجهّز تمثيلًا رياضيًا عندما يفيد فهمك."}
            </p>
          </div>
          <div className="assistant-hero-meta" aria-label="حالة خدمة المساعد">
            <div className="assistant-model-pill">
              <span
                className={`assistant-status-dot${status?.live ? " is-live" : ""}`}
                aria-hidden="true"
              />
              <span>{assistantStatusLabel}</span>
              <span className="assistant-model-name">
                {status?.model || "—"}
              </span>
            </div>
            <label
              className={`assistant-web-toggle${!isWebReady ? " is-disabled" : ""}`}
            >
              <input
                type="checkbox"
                checked={search}
                disabled={!isWebReady}
                onChange={event => setSearch(event.target.checked)}
                aria-label="تفعيل بحث الويب"
              />
              <span className="assistant-toggle-track" aria-hidden="true">
                <span />
              </span>
              <span>بحث الويب</span>
            </label>
          </div>
        </header>

        {(status?.notice || statusError) && (
          <div
            className={`assistant-notice${statusError ? " is-error" : ""}`}
            role={statusError ? "alert" : "status"}
          >
            <CircleHelp size={17} aria-hidden="true" />
            <span>{statusError || status?.notice}</span>
          </div>
        )}

        <div className="assistant-workspace-grid">
          <section
            className="assistant-chat-column"
            aria-label="محادثة مساعد مسار"
          >
            <div className="assistant-controls-card">
              <StudyScopeFilters
                value={studyScope}
                onChange={updateStudyScope}
                idPrefix="assistant-scope"
                compact
              />
              <div className="assistant-control-field assistant-mode-field">
                <span className="assistant-field-label">طريقة المساعدة</span>
                <div
                  className="assistant-mode-tabs"
                  role="group"
                  aria-label="طريقة المساعدة"
                >
                  {MODE_OPTIONS.map(option => (
                    <button
                      type="button"
                      key={option.value}
                      className={mode === option.value ? "is-selected" : ""}
                      aria-pressed={mode === option.value}
                      title={option.hint}
                      onClick={() => setMode(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="assistant-control-summary">
                <span>
                  <CircleHelp size={15} aria-hidden="true" /> يعتمد النظام على
                  المرجع الأنسب للاختيارات
                </span>
                <span>
                  {formatNumber(input.length)} / {formatNumber(inputLimit)} حرف
                </span>
              </div>
              <label className="assistant-auto-plot">
                <input
                  type="checkbox"
                  checked={autoPlot}
                  disabled={isLoading}
                  onChange={event => setAutoPlot(event.target.checked)}
                />
                <span>
                  ربط GeoGebra عند الحاجة{" "}
                  <small>
                    يُرسل التعبير الرياضي فقط، لا الصورة أو المحادثة.
                  </small>
                </span>
              </label>
            </div>

            <div className="assistant-thread-card">
              <div
                className="assistant-thread"
                aria-live="polite"
                aria-busy={isLoading}
              >
                {!messages.length && !isLoading ? (
                  <div className="assistant-empty-thread">
                    <span className="assistant-empty-icon" aria-hidden="true">
                      <Sparkles size={23} />
                    </span>
                    <h2>من أين نبدأ؟</h2>
                    <p>
                      اكتبي ما تحاولين فهمه، وسأساعدك على بناء الطريق بدل القفز إلى
                      النتيجة.
                    </p>
                    <div
                      className="assistant-suggestion-list"
                      aria-label="اقتراحات لبدء المحادثة"
                    >
                      {SUGGESTIONS.map(suggestion => (
                        <button
                          type="button"
                          key={suggestion}
                          onClick={() => {
                            setInput(suggestion);
                            inputRef.current?.focus();
                          }}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="assistant-message-list">
                    {messages.map(message => (
                      <article
                        className={`assistant-message-row is-${message.role}`}
                        key={message.id}
                      >
                        <div
                          className="assistant-message-avatar"
                          aria-hidden="true"
                        >
                          {message.role === "assistant" ? (
                            <Sparkles size={16} />
                          ) : (
                            <span>أ</span>
                          )}
                        </div>
                        <div className="assistant-message-content">
                          <div className="assistant-message-label">
                            {message.role === "assistant"
                              ? "مساعد مسار"
                              : "أنت"}
                          </div>
                          <div className="assistant-message-bubble">
                            {message.role === "assistant" ? (
                              <div className="assistant-markdown">
                                <Streamdown>{normalizeMathMarkdown(message.content)}</Streamdown>
                              </div>
                            ) : (
                              <>
                                {message.image && (
                                  <img
                                    className="assistant-message-image"
                                    src={message.image}
                                    alt="صورة المسألة التي أرفقتها في هذه الرسالة"
                                  />
                                )}
                                <p>{message.content}</p>
                              </>
                            )}
                          </div>
                          {message.role === "assistant" && (
                            <AssistantMessageMeta
                              message={message}
                              onPlot={plan => {
                                setGeoPlan(plan);
                                setGeoOpen(true);
                              }}
                            />
                          )}
                        </div>
                      </article>
                    ))}
                    {isLoading && (
                      <article
                        className="assistant-message-row is-assistant"
                        role="status"
                      >
                        <div
                          className="assistant-message-avatar"
                          aria-hidden="true"
                        >
                          <img src="/masar-logo.svg" alt="" width="24" height="24" />
                        </div>
                        <div className="assistant-message-content">
                          <div className="assistant-message-label">
                            مساعد مسار
                          </div>
                          <div className="assistant-message-bubble assistant-loading-bubble">
                            <img
                              src="/masar-logo.svg"
                              alt=""
                              width="20"
                              height="20"
                              className="assistant-loading-mark"
                              aria-hidden="true"
                            />
                            <span>
                              أقرأ السؤال والصورة إن أُرفقت، ثم أراجع خطوات
                              الحل…
                            </span>
                          </div>
                        </div>
                      </article>
                    )}
                  </div>
                )}
              </div>

              {error && (
                <div className="assistant-error" role="alert">
                  <div>
                    <strong>لم تكتمل الإجابة</strong>
                    <span>{error}</span>
                  </div>
                  {lastFailedPrompt && !isLoading && (
                    <button
                      type="button"
                      className="assistant-retry-button"
                      onClick={() => void sendPrompt(lastFailedPrompt, false)}
                    >
                      <RotateCcw size={15} aria-hidden="true" /> إعادة المحاولة
                    </button>
                  )}
                </div>
              )}
              {info && !error && (
                <div className="assistant-info" role="status">
                  {info}
                </div>
              )}

              <form className="assistant-composer" onSubmit={handleSubmit}>
                <ImageAttachmentPicker
                  key={activeId}
                  value={selectedImage}
                  onChange={changeAttachment}
                  busy={isLoading}
                  preparing={isPreparingImage}
                  onPreparing={setIsPreparingImage}
                  available={Boolean(status?.live && status.visionAvailable)}
                  onError={setError}
                />
                <label className="sr-only" htmlFor="assistant-prompt">
                  اكتبي سؤالك لمساعد مسار
                </label>
                <textarea
                  ref={inputRef}
                  id="assistant-prompt"
                  value={input}
                  maxLength={inputLimit}
                  onChange={event => setInput(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="اكتبي سؤالك هنا… (Enter للإرسال، وShift + Enter لسطر جديد)"
                  rows={2}
                  aria-describedby="assistant-input-help"
                />
                <div className="assistant-composer-bottom">
                  <span id="assistant-input-help">
                    يُرسل النص والصورة إلى خدمة AI. يحتفظ التطبيق بهما في ذاكرة
                    الجلسة فقط ولا يحفظهما على الخادم. قد تخطئ قراءة الرموز؛
                    راجعي الصيغة والحل.
                  </span>
                  {isLoading ? (
                    <button
                      className="assistant-send-button is-cancel"
                      type="button"
                      onClick={cancelRequest}
                      aria-label="إلغاء الطلب"
                    >
                      <Square
                        size={15}
                        fill="currentColor"
                        aria-hidden="true"
                      />{" "}
                      إلغاء
                    </button>
                  ) : (
                    <button
                      className="assistant-send-button"
                      type="submit"
                      disabled={
                        (!input.trim() && !selectedImage) || isPreparingImage
                      }
                    >
                      <Send size={16} aria-hidden="true" /> إرسال
                    </button>
                  )}
                </div>
              </form>
            </div>
          </section>

          <aside className="assistant-reference-column" aria-label="أدوات مسار">
            <section className="assistant-rail-card assistant-status-card">
              <div className="assistant-rail-heading">
                <span className="assistant-rail-icon" aria-hidden="true">
                  <Globe2 size={18} />
                </span>
                <div>
                  <h2>ماذا يحدث الآن؟</h2>
                  <p>شفافية قبل الإجابة</p>
                </div>
              </div>
              <div className="assistant-status-lines">
                <div>
                  <span>النموذج</span>
                  <strong>{status?.model || "—"}</strong>
                </div>
                <div>
                  <span>بحث الويب</span>
                  <strong>
                    {status
                      ? status.webSearchAvailable
                        ? "متاح"
                        : "غير متاح"
                      : "—"}
                  </strong>
                </div>
                <div>
                  <span>قراءة الصور</span>
                  <strong>
                    {status?.visionAvailable
                      ? "متاحة"
                      : status
                        ? "غير متاحة"
                        : "جارٍ التحقق"}
                  </strong>
                </div>
              </div>
            </section>

            <details
              className="assistant-geo-card"
              open={geoOpen}
              onToggle={event => setGeoOpen(event.currentTarget.open)}
            >
              <summary>
                <span>
                  <Sparkles size={17} aria-hidden="true" /> مساحة GeoGebra
                </span>
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <div className="assistant-geo-content">
                {geoPlan ? (
                  <GeoGebraPlot
                    plan={geoPlan}
                    onClose={() => {
                      setGeoPlan(null);
                      setGeoOpen(false);
                    }}
                  />
                ) : (
                  <p>
                    إذا احتاج الحل تمثيلًا، يجهّز المساعد العلاقات أو النقاط
                    المحددة. مع تفعيل الربط تُعرض هنا، ويمكنك أيضًا طلب التمثيل
                    من زر الإجابة.
                  </p>
                )}
                {!geoPlan &&
                  geoActivities
                    .filter(activity => safeHttpsUrl(activity.url))
                    .slice(0, 3)
                    .map(activity => (
                      <a
                        key={activity.id}
                        href={activity.url}
                        target="_blank"
                        rel="noreferrer"
                        className="assistant-geo-link"
                      >
                        <span>
                          <strong>{activity.title}</strong>
                          <small>{activity.description}</small>
                        </span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    ))}
                {!geoPlan && (
                  <a
                    className="assistant-geo-open"
                    href="https://www.geogebra.org/graphing?lang=ar"
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    فتح حاسبة GeoGebra{" "}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </details>
          </aside>
        </div>
      </main>
    </div>
  );
}

function AssistantMessageMeta({
  message,
  onPlot,
}: {
  message: WorkspaceMessage;
  onPlot: (plan: GeoGebraPlan) => void;
}) {
  const hasSources = message.verifiedContext === true;
  return (
    <div className="assistant-message-meta">
      <div className="assistant-message-badges">
        {message.imageRead && (
          <span className="assistant-result-badge is-image">
            <ImageIcon size={13} /> تحليل صورة
          </span>
        )}
        {message.webUsed && (
          <span className="assistant-result-badge is-web">
            <Globe2 size={13} aria-hidden="true" /> بحث الويب
          </span>
        )}
        {message.model && (
          <span className="assistant-result-badge">{message.model}</span>
        )}
        {typeof message.elapsedMs === "number" && (
          <span className="assistant-result-badge">
            {formatNumber(message.elapsedMs)} مللي ثانية
          </span>
        )}
      </div>
      {hasSources ? (
        <div className="assistant-source-proof">
          <span>
            <ShieldCheck size={14} aria-hidden="true" /> استند الرد إلى مرجع
            موثّق
          </span>
          <Link href="/feedback?review=sources">مراجعة المصادر</Link>
        </div>
      ) : (
        <div className="assistant-unsourced">
          <CircleHelp size={14} aria-hidden="true" />
          <span>شرح عام غير منسوب إلى المنهج أو إلى مصدر محدد.</span>
        </div>
      )}
      {(message.geogebra || message.geoCommand) && (
        <button
          type="button"
          className="assistant-geogebra-action"
          onClick={() =>
            onPlot(
              message.geogebra ?? {
                reason: "تمثيل العلاقة المذكورة في الإجابة",
                commands: [message.geoCommand!],
              }
            )
          }
        >
          <Sparkles size={15} aria-hidden="true" /> استكشفي التمثيل في GeoGebra
        </button>
      )}
      {message.warnings?.map((warning, index) => (
        <div className="assistant-message-warning" key={`${warning}-${index}`}>
          {warning}
        </div>
      ))}
    </div>
  );
}
