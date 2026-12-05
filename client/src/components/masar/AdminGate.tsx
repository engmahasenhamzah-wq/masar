import { useEffect, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { Loader2, LockKeyhole } from "lucide-react";
import { startLogin } from "@/const";
import { SiteFrame } from "@/components/masar/SiteFrame";

/**
 * يحجب لوحة الإدارة عن الزوار: تفتح فقط لحساب مدير الموقع (صاحب المشروع
 * في Manus يحصل على دور admin تلقائيًا). الطالبات لا يرين اللوحة.
 */
type GateUser = { role?: string | null } | null;

/** يقرأ المستخدم الحالي من /api/trpc/auth.me دون الحاجة إلى مزوّد tRPC في التطبيق. */
async function fetchCurrentUser(signal: AbortSignal): Promise<GateUser> {
  const response = await fetch("/api/trpc/auth.me", {
    credentials: "include",
    signal,
  });
  if (!response.ok) return null;
  const body = (await response.json()) as {
    result?: { data?: { json?: GateUser } | GateUser };
  };
  const data = body.result?.data;
  if (data && typeof data === "object" && "json" in data) {
    return (data as { json?: GateUser }).json ?? null;
  }
  return (data as GateUser) ?? null;
}

export default function AdminGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<GateUser>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchCurrentUser(controller.signal)
      .then(current => setUser(current))
      .catch(() => setUser(null))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <SiteFrame active="home">
        <div className="page-container" role="status" style={{ textAlign: "center", padding: "4rem 1rem" }}>
          <Loader2 className="assistant-spin" size={22} aria-hidden="true" /> جارٍ التحقق من الصلاحية…
        </div>
      </SiteFrame>
    );
  }

  if (user?.role === "admin") return <>{children}</>;

  return (
    <SiteFrame active="home">
      <div className="page-container">
        <section className="form-card narrow" style={{ textAlign: "center" }} aria-labelledby="admin-gate-title">
          <span className="track-icon" style={{ marginInline: "auto" }}>
            <LockKeyhole size={22} aria-hidden="true" />
          </span>
          <h1 id="admin-gate-title" style={{ fontFamily: "Cairo, sans-serif", fontSize: "1.5rem" }}>
            هذه الصفحة لمديرة الموقع فقط
          </h1>
          <p style={{ color: "var(--muted)" }}>
            {user
              ? "حسابك لا يملك صلاحية إدارة الموقع."
              : "سجّلي الدخول بحساب مديرة الموقع لفتح لوحة الإدارة."}
          </p>
          <div className="hero-actions" style={{ justifyContent: "center" }}>
            {!user && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  try {
                    startLogin();
                  } catch {
                    /* تسجيل الدخول غير مهيأ في هذه البيئة */
                  }
                }}
              >
                تسجيل الدخول
              </button>
            )}
            <Link className="btn btn-secondary" href="/">
              العودة إلى الرئيسية
            </Link>
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
