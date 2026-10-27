import { Streamdown } from "streamdown";
import { Link } from "wouter";
import {
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  ExternalLink,
  FileText,
  Globe2,
  Library,
  Loader2,
  Menu,
  MessageCircle,
  Plus,
  RotateCcw,
  Send,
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
  getMasarSources,
  getMasarStatus,
  isAbortError,
  sendMasarChat,
  type AssistantMode,
  type AssistantMessage,
  type MasarApiError,
  type MasarChatResponse,
  type MasarCitation,
  type MasarSource,
  type MasarStatus,
} from "@/lib/assistant-api";

const SUGGESTIONS = [
  "اشرح لي الفكرة خطوة بخطوة",
  "أعطني تلميحًا دون كشف الحل كاملًا",
  "قارن بين طريقتين لحل هذه المسألة",
  "ما علاقة هذا المفهوم بمثال من الحياة؟",
];

const GRADE_OPTIONS = [
  "all",
  ...Array.from({ length: 12 }, (_, index) => String(index + 1)),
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
  sources?: MasarCitation[];
  webUsed?: boolean;
  warnings?: string[];
  elapsedMs?: number;
  tools?: string[];
  model?: string;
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

function safeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function formatCheckedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ar", { dateStyle: "medium" }).format(date);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("ar").format(value);
}

function apiErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return "تعذر تنفيذ الطلب. يمكنك المحاولة مرة أخرى.";
}

function sourceCategoryLabel(category: MasarSource["category"]) {
  if (category === "jordan") return "منهج أردني";
  if (category === "pisa") return "PISA";
  return "دولي";
}

export default function AssistantWorkspace() {
  const { geoActivities } = useMasar();
  const [sessions, setSessions] = useState<SessionChat[]>(() => [newSession()]);
  const [activeId, setActiveId] = useState(() => sessions[0]?.id ?? "");
  const [input, setInput] = useState("");
  const linkedSource = useMemo(
    () => new URLSearchParams(window.location.search).get("source") ?? "",
    []
  );
  const [grade, setGrade] = useState(() => {
    const value =
      new URLSearchParams(window.location.search).get("grade") ?? "";
    return /^(?:[1-9]|1[0-2])$/.test(value) ? value : "all";
  });
  const [mode, setMode] = useState<AssistantMode>("explain");
  const [search, setSearch] = useState(true);
  const [status, setStatus] = useState<MasarStatus | null>(null);
  const [statusError, setStatusError] = useState("");
  const [sources, setSources] = useState<MasarSource[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [sourcesError, setSourcesError] = useState("");
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [geoOpen, setGeoOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const activeIdRef = useRef(activeId);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeSession = useMemo(
    () => sessions.find(session => session.id === activeId) ?? sessions[0],
    [activeId, sessions]
  );
  const messages = activeSession?.messages ?? [];
  const inputLimit = status?.limits.inputCharacters ?? 12000;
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
    const controller = new AbortController();
    setSourcesLoading(true);
    setSourcesError("");
    setSelectedSourceIds([]);
    void getMasarSources(grade, controller.signal)
      .then(response => {
        setSources(response.sources);
        if (
          linkedSource &&
          response.sources.some(source => source.id === linkedSource)
        )
          setSelectedSourceIds([linkedSource]);
      })
      .catch(nextError => {
        if (!isAbortError(nextError)) {
          setSources([]);
          setSourcesError(apiErrorMessage(nextError));
        }
      })
      .finally(() => setSourcesLoading(false));
    return () => controller.abort();
  }, [grade]);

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
    abortRef.current?.abort();
    abortRef.current = null;
    activeIdRef.current = sessionId;
    setActiveId(sessionId);
    setIsLoading(false);
    setPendingPrompt("");
    setLastFailedPrompt("");
    setError("");
    setInfo("");
    setInput("");
    setSidebarOpen(false);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const startNewChat = () => {
    const session = newSession();
    setSessions(current => [...current, session]);
    openSession(session.id);
  };

  const selectSource = (sourceId: string) => {
    if (
      !selectedSourceIds.includes(sourceId) &&
      selectedSourceIds.length >= 6
    ) {
      setInfo("يمكن اختيار ستة مراجع كحد أقصى لهذا الطلب.");
      return;
    }
    setSelectedSourceIds(current =>
      current.includes(sourceId)
        ? current.filter(id => id !== sourceId)
        : [...current, sourceId]
    );
  };

  const sendPrompt = async (prompt: string, appendUser: boolean) => {
    const trimmedPrompt = prompt.trim();
    const sessionId = activeIdRef.current;
    const session = sessions.find(item => item.id === sessionId);
    if (!trimmedPrompt || !session || isLoading) return;

    const currentMessages = session.messages;
    const outgoingMessages = appendUser
      ? [
          ...currentMessages,
          {
            id: `user-${Date.now()}`,
            role: "user" as const,
            content: trimmedPrompt,
          },
        ]
      : currentMessages;
    const apiMessages: AssistantMessage[] = outgoingMessages.map(
      ({ role, content }) => ({
        role,
        content,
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
    if (totalCharacters > inputLimit) {
      setError(
        `تجاوزت المحادثة حد الإدخال الحالي (${formatNumber(inputLimit)} حرف). ابدأ محادثة جديدة أو اختصر السؤال.`
      );
      return;
    }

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
          grade: grade === "all" ? "" : grade,
          mode,
          search: isWebReady && search,
          ...(selectedSourceIds.length ? { sourceIds: selectedSourceIds } : {}),
        },
        controller.signal
      );
      if (activeIdRef.current !== sessionId) return;
      const assistantMessage: WorkspaceMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.reply,
        sources: response.sources,
        webUsed: response.webUsed,
        warnings: response.warnings,
        elapsedMs: response.elapsedMs,
        tools: response.tools,
        model: response.model,
      };
      updateSession(sessionId, current => ({
        ...current,
        messages: [...current.messages, assistantMessage],
      }));
      setPendingPrompt("");
    } catch (nextError) {
      if (isAbortError(nextError)) {
        if (activeIdRef.current === sessionId) {
          setInput(trimmedPrompt);
          setInfo(
            "أُلغي الطلب. بقي سؤالك في الحقل ويمكنك تعديله أو إرساله مجددًا."
          );
        }
        return;
      }
      if (activeIdRef.current === sessionId) {
        setInput(trimmedPrompt);
        setLastFailedPrompt(trimmedPrompt);
        setError(apiErrorMessage(nextError));
      }
    } finally {
      if (activeIdRef.current === sessionId) {
        setIsLoading(false);
        setPendingPrompt("");
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim() || isLoading) return;
    void sendPrompt(input, true);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (input.trim() && !isLoading) void sendPrompt(input, true);
    }
  };

  const cancelRequest = () => {
    if (!isLoading) return;
    abortRef.current?.abort();
    setIsLoading(false);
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
            <Sparkles size={17} />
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
              <Sparkles size={18} />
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
                <span>{session.title}</span>
              </button>
            ))
          ) : (
            <p className="assistant-sidebar-empty">
              ستظهر محادثاتك هنا خلال هذه الجلسة فقط.
            </p>
          )}
        </div>

        <nav className="assistant-sidebar-nav" aria-label="روابط مسار المساعدة">
          <Link href="/sources" onClick={() => setSidebarOpen(false)}>
            <Library size={17} aria-hidden="true" />
            المكتبة
            <span className="assistant-nav-hint">/sources</span>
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
              اسأل عن فكرة أو تمرين أو سياق أوسع. اختر نوع المساعدة المناسب،
              وسأوضح ما أعرفه وما يحتاج إلى مصدر.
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
              <div className="assistant-control-field">
                <label htmlFor="assistant-grade">الصف</label>
                <div className="assistant-select-wrap">
                  <select
                    id="assistant-grade"
                    value={grade}
                    onChange={event => setGrade(event.target.value)}
                  >
                    <option value="all">كل الصفوف</option>
                    {GRADE_OPTIONS.slice(1).map(value => (
                      <option key={value} value={value}>
                        الصف {value}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} aria-hidden="true" />
                </div>
              </div>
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
                  <FileText size={15} aria-hidden="true" />{" "}
                  {formatNumber(selectedSourceIds.length)} مصدر محدد
                </span>
                <span>
                  {formatNumber(input.length)} / {formatNumber(inputLimit)} حرف
                </span>
              </div>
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
                      اكتب ما تحاول فهمه، وسأساعدك على بناء الطريق بدل القفز إلى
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
                                <Streamdown>{message.content}</Streamdown>
                              </div>
                            ) : (
                              <p>{message.content}</p>
                            )}
                          </div>
                          {message.role === "assistant" && (
                            <AssistantMessageMeta message={message} />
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
                          <Sparkles size={16} />
                        </div>
                        <div className="assistant-message-content">
                          <div className="assistant-message-label">
                            مساعد مسار
                          </div>
                          <div className="assistant-message-bubble assistant-loading-bubble">
                            <Loader2
                              size={17}
                              className="assistant-spin"
                              aria-hidden="true"
                            />
                            <span>أراجع سؤالك والمصادر المتاحة…</span>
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
                <label className="sr-only" htmlFor="assistant-prompt">
                  اكتب سؤالك لمساعد مسار
                </label>
                <textarea
                  ref={inputRef}
                  id="assistant-prompt"
                  value={input}
                  maxLength={inputLimit}
                  onChange={event => setInput(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="اكتب سؤالك هنا… (Enter للإرسال، وShift + Enter لسطر جديد)"
                  rows={2}
                  aria-describedby="assistant-input-help"
                />
                <div className="assistant-composer-bottom">
                  <span id="assistant-input-help">
                    يُرسل النص إلى خدمة الذكاء الاصطناعي؛ تبقى المحادثة في هذه
                    الجلسة ولا يحفظها التطبيق محليًا أو على الخادم.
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
                      disabled={!input.trim()}
                    >
                      <Send size={16} aria-hidden="true" /> إرسال
                    </button>
                  )}
                </div>
              </form>
            </div>
          </section>

          <aside
            className="assistant-reference-column"
            aria-label="مصادر ومعلومات مسار"
          >
            <section className="assistant-rail-card">
              <div className="assistant-rail-heading">
                <span className="assistant-rail-icon" aria-hidden="true">
                  <Library size={18} />
                </span>
                <div>
                  <h2>مكتبة المصادر</h2>
                  <p>اختيار اختياري لتوجيه الإجابة</p>
                </div>
              </div>
              <p className="assistant-rail-note">
                يمكنك استخدام بحث الويب لمصادر أوسع؛ هذه القائمة ليست قيدًا على
                المساعد.
              </p>
              <div
                className="assistant-source-list"
                aria-label="مصادر مسار المتاحة"
              >
                {sourcesLoading ? (
                  <div className="assistant-rail-loading">
                    <Loader2 size={16} className="assistant-spin" /> جارٍ تحميل
                    المصادر
                  </div>
                ) : sources.length ? (
                  sources.slice(0, 8).map(source => (
                    <label
                      className={`assistant-source-option${selectedSourceIds.includes(source.id) ? " is-selected" : ""}`}
                      key={source.id}
                    >
                      <input
                        type="checkbox"
                        checked={selectedSourceIds.includes(source.id)}
                        onChange={() => selectSource(source.id)}
                        aria-label={`تحديد مصدر ${source.title}`}
                      />
                      <span
                        className="assistant-source-check"
                        aria-hidden="true"
                      >
                        <Check size={12} />
                      </span>
                      <span className="assistant-source-copy">
                        <strong>{source.title}</strong>
                        <small>
                          {sourceCategoryLabel(source.category)} ·{" "}
                          {source.grade || "كل الصفوف"}
                        </small>
                        <small>فُحص {formatCheckedAt(source.checkedAt)}</small>
                      </span>
                      {safeHttpsUrl(source.url) && (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`فتح مصدر ${source.title}`}
                          onClick={event => event.stopPropagation()}
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </label>
                  ))
                ) : (
                  <p className="assistant-rail-empty">
                    لا توجد مصادر متاحة لهذا الصف حاليًا.
                  </p>
                )}
              </div>
              {sources.length > 8 && (
                <p className="assistant-rail-more">
                  تظهر أول ٨ مصادر هنا؛ افتح المكتبة لرؤية القائمة الكاملة.
                </p>
              )}
              {sourcesError && (
                <p className="assistant-rail-error" role="alert">
                  {sourcesError}
                </p>
              )}
              <Link className="assistant-rail-link" href="/sources">
                فتح المكتبة الكاملة{" "}
                <ExternalLink size={14} aria-hidden="true" />
              </Link>
            </section>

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
                  <span>المزامنة</span>
                  <strong>{status?.automaticSync.status || "—"}</strong>
                </div>
              </div>
              {status && (
                <div
                  className="assistant-catalog-stats"
                  aria-label="إحصاءات فهرس المصادر"
                >
                  <div>
                    <strong>{formatNumber(status.catalogStats.sources)}</strong>
                    <span>مصدر</span>
                  </div>
                  <div>
                    <strong>
                      {formatNumber(status.catalogStats.verified2026)}
                    </strong>
                    <span>موثّق ٢٠٢٦</span>
                  </div>
                  <div>
                    <strong>{formatNumber(status.catalogStats.grades)}</strong>
                    <span>صفوف</span>
                  </div>
                </div>
              )}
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
                <p>
                  افتح تمثيلًا بصريًا يساعدك على استكشاف الفكرة، دون مغادرة مسار
                  التعلم.
                </p>
                {geoActivities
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
                <a
                  className="assistant-geo-open"
                  href="https://www.geogebra.org/calculator"
                  target="_blank"
                  rel="noreferrer"
                >
                  فتح حاسبة GeoGebra{" "}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </details>
          </aside>
        </div>
      </main>
    </div>
  );
}

function AssistantMessageMeta({ message }: { message: WorkspaceMessage }) {
  const safeSources = (message.sources ?? []).filter(source =>
    safeHttpsUrl(source.url)
  );
  const hasSources = (message.sources ?? []).length > 0;
  return (
    <div className="assistant-message-meta">
      <div className="assistant-message-badges">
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
            {formatNumber(message.elapsedMs)} ملث
          </span>
        )}
      </div>
      {safeSources.length ? (
        <div className="assistant-citations" aria-label="مصادر الإجابة">
          <div className="assistant-citations-title">
            <FileText size={14} aria-hidden="true" /> المصادر المستشهد بها
          </div>
          <div className="assistant-citation-list">
            {safeSources.map(source => (
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="assistant-citation-card"
                key={`${source.id}-${source.page ?? ""}`}
              >
                <span>
                  <strong>{source.title}</strong>
                  <small>
                    {source.publisher}
                    {source.year ? ` · ${source.year}` : ""}
                    {source.locationKind === "pdf" && source.page
                      ? ` · ص ${source.page}`
                      : source.locationKind === "web"
                        ? " · مقتطف صفحة ويب"
                        : ""}
                  </small>
                  {source.snippet && <small>{source.snippet}</small>}
                </span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      ) : (
        <div
          className={`assistant-unsourced${hasSources ? " is-hidden-link" : ""}`}
        >
          <CircleHelp size={14} aria-hidden="true" />
          <span>
            {hasSources
              ? "تعذر عرض بعض الروابط لأنها ليست HTTPS؛ لا ننسب هذا الشرح إلى مصدر منهجي هنا."
              : "شرح عام غير منسوب إلى المنهج أو إلى مصدر محدد."}
          </span>
        </div>
      )}
      {message.warnings?.map((warning, index) => (
        <div className="assistant-message-warning" key={`${warning}-${index}`}>
          {warning}
        </div>
      ))}
    </div>
  );
}
