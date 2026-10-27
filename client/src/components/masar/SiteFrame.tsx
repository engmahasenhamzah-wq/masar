import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  BookOpen,
  Bot,
  ChevronLeft,
  Home,
  Menu,
  Moon,
  Sun,
  Swords,
  X,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

type NavKey = "home" | "training" | "rooms" | "assistant";

const navItems: {
  key: NavKey;
  label: string;
  href: string;
  Icon: typeof Home;
}[] = [
  { key: "home", label: "الرئيسية", href: "/", Icon: Home },
  {
    key: "training",
    label: "مسارات التدريب",
    href: "/training",
    Icon: BookOpen,
  },
  { key: "rooms", label: "غرف المنافسة", href: "/rooms", Icon: Swords },
  { key: "assistant", label: "مساعد مسار", href: "/assistant", Icon: Bot },
];

function Brand() {
  return (
    <Link href="/" className="brand" aria-label="مسار — الصفحة الرئيسية">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 42 42" fill="none">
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

export function PrototypeNotice() {
  return (
    <div className="prototype-notice" role="note">
      <span className="notice-dot" aria-hidden="true" />
      <span>
        <strong>مسار · نسخة تطوير</strong> — المساعد يرسل السؤال إلى خدمة AI من
        الخادم.
      </span>
      <span className="notice-divider" aria-hidden="true" />
      <span>
        المصادر تُفهرس تلقائيًا؛ الحسابات والغرف والرسائل ما زالت للمعاينة فقط.
      </span>
    </div>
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [pathname] = useLocation();
  const currentActive: NavKey | undefined =
    pathname === "/"
      ? "home"
      : ["/training", "/quiz", "/results", "/sources"].includes(pathname)
        ? "training"
        : pathname === "/rooms"
          ? "rooms"
          : pathname === "/assistant"
            ? "assistant"
            : ["/teacher", "/admin", "/login", "/feedback"].includes(pathname)
              ? undefined
              : active;

  return (
    <div className="app-shell" dir="rtl">
      <a className="skip-link" href="#main-content">
        انتقل إلى المحتوى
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
          </div>
        </div>
      </header>
      <PrototypeNotice />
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
            <Link href="/sources">مكتبة المنهاج والمصادر</Link>
            <Link href="/feedback">الشكاوى والاقتراحات</Link>
            <Link href="/teacher">
              لوحة المعلم <span className="preview-label">معاينة</span>
            </Link>
            <Link href="/admin">
              إدارة الموقع <span className="preview-label">معاينة</span>
            </Link>
          </div>
          <p className="footer-caption">مسار · نموذج أولي تعليمي</p>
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
