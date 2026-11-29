import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  BookOpen,
  Bot,
  ChevronLeft,
  Cloud,
  Home,
  Menu,
  Moon,
  Sun,
  Swords,
  X,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useMasar } from "@/contexts/MasarContext";
import { sendMasarChat } from "@/lib/assistant-api";
import MiniAssistant from "@/components/masar/MiniAssistant";
import "@/styles/mini-assistant.css";

type NavKey = "home" | "training" | "rooms" | "assistant" | "digital-skills";

const SITE_NAME = "مسار";
const DEFAULT_TITLE = "مسار | التدرّب الذكي في الرياضيات";
// عنوان خاص لكل صفحة في تبويب المتصفح
const PAGE_TITLES: Array<[test: (path: string) => boolean, title: string]> = [
  [path => path === "/training", "الاختبار والتدريب"],
  [path => path === "/quiz", "الاختبار"],
  [path => path === "/results", "النتيجة"],
  [path => path === "/assistant", "مساعد مسار"],
  [path => path === "/rooms", "غرف المنافسة"],
  [path => path.startsWith("/digital-skills"), "المهارات الرقمية"],
  [path => path === "/feedback", "الشكاوى والاقتراحات"],
  [path => path === "/login", "تسجيل الدخول"],
  [path => path === "/admin", "إدارة الموقع"],
  [path => path === "/teacher", "صفحة المعلمة"],
  [path => path === "/404", "الصفحة غير موجودة"],
];

const navItems: {
  key: NavKey;
  label: string;
  href: string;
  Icon: typeof Home;
}[] = [
  { key: "home", label: "الرئيسية", href: "/", Icon: Home },
  {
    key: "training",
    label: "الاختبار والتدريب",
    href: "/training",
    Icon: BookOpen,
  },
  { key: "rooms", label: "غرف المنافسة", href: "/rooms", Icon: Swords },
  { key: "digital-skills", label: "المهارات الرقمية", href: "/digital-skills", Icon: BookOpen },
  { key: "assistant", label: "مساعد مسار", href: "/assistant", Icon: Bot },
];

function Brand() {
  return (
    <Link href="/" className="brand" aria-label="مسار — الصفحة الرئيسية">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
          <path
            d="M11 30.5c4.8-8.7 11.5-14.4 21-18"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="m26 11.5 6.9.1-.3 7"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="11" cy="31" r="3" fill="currentColor" />
        </svg>
      </span>
      <span className="brand-word">مسار</span>
    </Link>
  );
}

export function SiteFrame({
  children,
  active,
}: {
  children: React.ReactNode;
  active: NavKey;
}) {
  const { theme, toggleTheme } = useTheme();
  const { quiz, activeQuestions } = useMasar();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hintText, setHintText] = useState("");
  const [hintLoading, setHintLoading] = useState(false);
  const lastHintClick = useRef(0);
  const [pathname] = useLocation();
  const currentQuestion = activeQuestions[quiz.currentIndex];
  const hintAvailable = pathname === "/quiz" && quiz.started && !quiz.finished && Boolean(currentQuestion);
  const requestHint = async () => {
    if (!currentQuestion || hintLoading) return;
    setHintLoading(true);
    setHintText("");
    try {
      const response = await sendMasarChat({
        messages: [{
          role: "user",
          content: `أعطني تلميحًا قصيرًا واحدًا يساعدني على البدء دون كشف الحل أو الإجابة. السؤال: ${currentQuestion.prompt}${currentQuestion.stimulus ? `\nالمعطيات: ${currentQuestion.stimulus}` : ""}`,
        }],
        grade: quiz.studyScope.grade,
        academicYear: quiz.studyScope.academicYear,
        editionYear: quiz.studyScope.editionYear,
        editionNumber: quiz.studyScope.editionNumber,
        semester: quiz.studyScope.semester,
        unit: quiz.studyScope.unit,
        mode: "hint",
        search: false,
      });
      setHintText(response.reply);
    } catch {
      setHintText("تعذر تحميل التلميح الآن. تابعي الحل بنفسك أو حاولي مجددًا.");
    } finally {
      setHintLoading(false);
    }
  };
  const handleHintClick = () => {
    const now = Date.now();
    if (now - lastHintClick.current <= 600) {
      lastHintClick.current = 0;
      void requestHint();
      return;
    }
    lastHintClick.current = now;
    window.setTimeout(() => {
      if (Date.now() - lastHintClick.current > 600) lastHintClick.current = 0;
    }, 650);
  };
  useEffect(() => {
    const match = PAGE_TITLES.find(([test]) => test(pathname));
    document.title = match ? `${match[1]} · ${SITE_NAME}` : DEFAULT_TITLE;
  }, [pathname]);

  const currentActive: NavKey | undefined =
    pathname === "/"
      ? "home"
      : ["/training", "/quiz", "/results"].includes(pathname)
        ? "training"
        : pathname === "/rooms"
          ? "rooms"
          : pathname === "/assistant"
            ? "assistant"
            : pathname.startsWith("/digital-skills")
              ? "digital-skills"
            : ["/teacher", "/admin", "/login", "/feedback"].includes(pathname)
              ? undefined
              : active;

  return (
    <div className="app-shell" dir="rtl">
      <a className="skip-link" href="#main-content">
        انتقلي إلى المحتوى
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <button
            className="mobile-menu-toggle icon-button"
            type="button"
            aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(open => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <nav
            className={`main-nav${menuOpen ? " is-open" : ""}`}
            aria-label="التنقل الرئيسي"
          >
            {navItems.map(({ key, label, href, Icon }) => (
              <Link
                key={key}
                href={href}
                className={`nav-link${currentActive === key ? " is-active" : ""}`}
                aria-current={currentActive === key ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link href="/login" className="login-link">
              تسجيل الدخول <ChevronLeft size={15} aria-hidden="true" />
            </Link>
            <MiniAssistant />
            <button
              className="theme-toggle"
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "التبديل إلى الوضع النهاري"
                  : "التبديل إلى الوضع الليلي"
              }
              title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              <span>{theme === "dark" ? "نهاري" : "ليلي"}</span>
            </button>
            {hintAvailable && (
              <div className="header-hint-wrap">
                <button
                  className="header-hint-button"
                  type="button"
                  onClick={handleHintClick}
                  disabled={hintLoading}
                  aria-label="انقري مرتين سريعًا للحصول على تلميح للسؤال الحالي"
                  title="انقري مرتين سريعًا لطلب تلميح"
                >
                  <Cloud size={19} aria-hidden="true" />
                </button>
                {hintText && (
                  <div className="header-hint-cloud" role="status" aria-live="polite">
                    {hintText}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      <main id="main-content" className="page-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand-block">
            <Brand />
            <p>خطوة بخطوة، يصبح التفكير الرياضي أوضح.</p>
          </div>
          <div className="footer-links" aria-label="روابط المساندة والإدارة">
            <Link href="/feedback">الشكاوى والاقتراحات</Link>
          </div>
          <p className="footer-caption">مسار · خطوة بخطوة نحو فهم أعمق</p>
        </div>
      </footer>
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  aside,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && (
          <div className="eyebrow">
            <span className="eyebrow-line" />
            {eyebrow}
          </div>
        )}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {aside && <div className="page-heading-aside">{aside}</div>}
    </div>
  );
}

export function ArrowLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`arrow-link ${className}`.trim()}>
      {children}
      <ChevronLeft size={17} aria-hidden="true" />
    </Link>
  );
}
