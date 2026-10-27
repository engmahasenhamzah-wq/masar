import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, type ReactNode } from "react";

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main
        dir="rtl"
        className="page-container"
        style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}
      >
        <div className="empty-state" role="alert">
          <AlertTriangle size={35} />
          <h1 style={{ fontFamily: "Cairo, sans-serif" }}>
            تعذّر عرض هذه الصفحة
          </h1>
          <p>
            حدث خطأ غير متوقع. يمكنك إعادة تحميل الصفحة. ستُفقد بيانات المعاينة
            المحلية عند إعادة التحميل.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: "1rem" }}
            onClick={() => window.location.reload()}
          >
            <RotateCcw size={17} /> إعادة تحميل الصفحة
          </button>
        </div>
      </main>
    );
  }
}
export default ErrorBoundary;
