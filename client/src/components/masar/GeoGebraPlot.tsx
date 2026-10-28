import { useEffect, useId, useState } from "react";
import { ChartNoAxesCombined, ExternalLink, Loader2, X } from "lucide-react";
import "@/styles/assistant.css";

type GeoGebraApi = {
  evalCommand: (command: string) => boolean;
  setErrorDialogsActive?: (active: boolean) => void;
};

type GeoGebraAppletParams = {
  appName: "graphing";
  width: number;
  height: number;
  showMenuBar: boolean;
  showToolBar: boolean;
  showAlgebraInput: boolean;
  showResetIcon: boolean;
  showZoomButtons: boolean;
  enableRightClick: boolean;
  enableFileFeatures: boolean;
  language: string;
  country: string;
  appletOnLoad: (api: GeoGebraApi) => void;
};

declare global {
  interface Window {
    GGBApplet?: new (
      params: GeoGebraAppletParams,
      autoLoad?: boolean
    ) => { inject: (elementId: string) => void };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGeoGebraScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("لا يعمل GeoGebra خارج المتصفح."));
  }
  if (window.GGBApplet) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.geogebra.org/apps/deployggb.js";
    script.async = true;
    script.dataset.geogebraApps = "true";
    script.onload = () =>
      window.GGBApplet
        ? resolve()
        : reject(new Error("لم تُحمّل واجهة GeoGebra البرمجية."));
    script.onerror = () => reject(new Error("تعذر الاتصال بخدمة GeoGebra."));
    document.head.appendChild(script);
  }).catch(error => {
    scriptPromise = null;
    throw error;
  });
  return scriptPromise;
}

export function normalizeGeoGebraEquation(input: string): string | null {
  const normalized = input
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[−–]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "")
    .replace(/^f\(x\)=/i, "y=");

  const match = normalized.match(/^y=(.{1,100})$/i);
  if (!match) return null;
  const expression = match[1];
  if (!/[0-9x]/i.test(expression)) return null;
  if (/[^0-9a-z+\-*/^().,]/i.test(expression)) return null;
  const names = expression.match(/[a-z]+/gi) ?? [];
  const allowedNames = new Set([
    "x",
    "y",
    "sqrt",
    "sin",
    "cos",
    "tan",
    "log",
    "ln",
    "abs",
    "exp",
  ]);
  if (names.some(name => !allowedNames.has(name.toLowerCase()))) return null;
  let depth = 0;
  for (const character of expression) {
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    if (depth < 0) return null;
  }
  if (depth !== 0 || expression.includes("..")) return null;
  return `y=${expression}`;
}

export default function GeoGebraPlot({
  command,
  onClose,
}: {
  command: string;
  onClose: () => void;
}) {
  const reactId = useId();
  const elementId = `masar-geogebra-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const safeCommand = normalizeGeoGebraEquation(command);
  const [status, setStatus] = useState("جارٍ تجهيز التمثيل…");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timeout = 0;
    if (!safeCommand) {
      setError("لم تُرسل معادلة؛ الصيغة غير مسموح بها.");
      return;
    }

    void loadGeoGebraScript()
      .then(() => {
        if (cancelled || !window.GGBApplet) return;
        const applet = new window.GGBApplet(
          {
            appName: "graphing",
            width: 760,
            height: 400,
            showMenuBar: false,
            showToolBar: false,
            showAlgebraInput: true,
            showResetIcon: true,
            showZoomButtons: true,
            enableRightClick: false,
            enableFileFeatures: false,
            language: "ar",
            country: "JO",
            appletOnLoad: api => {
              if (cancelled) return;
              api.setErrorDialogsActive?.(false);
              const accepted = api.evalCommand(safeCommand);
              if (!cancelled) {
                if (accepted) setStatus("تم رسم المعادلة. يمكنك استكشاف الرسم وتعديله.");
                else setError("لم يقبل GeoGebra هذه المعادلة؛ راجعي الصيغة قبل إعادة المحاولة.");
              }
            },
          },
          true
        );
        applet.inject(elementId);
        timeout = window.setTimeout(() => {
          if (!cancelled) setStatus(current =>
            current === "جارٍ تجهيز التمثيل…" ? "قد يتأخر تحميل الرسم؛ تحققي من الاتصال." : current
          );
        }, 18000);
      })
      .catch(loadError => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "تعذر تحميل GeoGebra."
          );
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [elementId, safeCommand]);

  return (
    <section className="geogebra-panel" aria-labelledby={`${elementId}-title`}>
      <header className="geogebra-panel-head">
        <div className="geogebra-panel-title">
          <span className="assistant-rail-icon" aria-hidden="true">
            <ChartNoAxesCombined size={18} />
          </span>
          <div>
            <h3 id={`${elementId}-title`}>تمثيل GeoGebra</h3>
            <p>سيُرسل هذا التعبير الرياضي فقط إلى خدمة GeoGebra الخارجية.</p>
          </div>
        </div>
        <button
          type="button"
          className="assistant-icon-button"
          aria-label="إغلاق تمثيل GeoGebra"
          onClick={onClose}
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>
      <div className="geogebra-equation" dir="ltr">
        {safeCommand ?? "صيغة غير متاحة"}
      </div>
      {!error && (
        <div className="geogebra-status" role="status" aria-live="polite">
          {status === "جارٍ تجهيز التمثيل…" && (
            <Loader2 size={15} className="assistant-spin" aria-hidden="true" />
          )}
          <span>{status}</span>
        </div>
      )}
      {error && <div className="error-message" role="alert">{error}</div>}
      <div id={elementId} className="geogebra-applet" />
      {error && (
        <a
          href="https://www.geogebra.org/graphing?lang=ar"
          target="_blank"
          rel="noreferrer noopener"
          className="btn btn-secondary btn-small geogebra-fallback"
        >
          فتح حاسبة GeoGebra <ExternalLink size={14} aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
