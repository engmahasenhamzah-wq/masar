import { useEffect } from "react";
import { Link } from "wouter";
import { Compass, Home } from "lucide-react";
import { SiteFrame } from "@/components/masar/SiteFrame";

export default function NotFound() {
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);
    if (window.location.pathname.replace(/\/$/, "") !== "/404")
      window.location.replace("/404");
    return () => robots.remove();
  }, []);
  return (
    <SiteFrame active="home">
      <div className="page-container">
        <div className="empty-state" style={{ padding: "4rem 1.5rem" }}>
          <Compass size={40} />
          <span
            className="eyebrow"
            style={{ justifyContent: "center", marginTop: ".8rem" }}
          >
            404
          </span>
          <h1 style={{ fontFamily: "Cairo, sans-serif" }}>
            هذا المسار غير موجود
          </h1>
          <p>تحققي من عنوان الصفحة أو عودي إلى الرئيسية لتختاري مسارًا متاحًا.</p>
          <Link
            href="/"
            className="btn btn-primary"
            style={{ marginTop: "1rem" }}
          >
            <Home size={17} /> العودة إلى الرئيسية
          </Link>
        </div>
      </div>
    </SiteFrame>
  );
}
