import { useEffect, useId, useMemo, useState } from "react";
import { ChartNoAxesCombined, ExternalLink, Loader2, X } from "lucide-react";
import {
  normalizeGeoGebraEquation,
  validateGeoGebraPlan,
  type GeoGebraPlan,
} from "@shared/geogebra";
import "@/styles/assistant.css";

export { normalizeGeoGebraEquation } from "@shared/geogebra";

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
  disableJavaScript: boolean;
  appletOnLoad: (api: GeoGebraApi) => void;
};

type GeoGebraApplet = {
  inject: (elementId: string) => void;
  remove?: () => void;
  destroy?: () => void;
};

declare global {
  interface Window {
    GGBApplet?: new (
      params: GeoGebraAppletParams,
      autoLoad?: boolean
    ) => GeoGebraApplet;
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

type GeoGebraPlotProps = {
  plan?: GeoGebraPlan;
  command?: string;
  onClose: () => void;
};

export default function GeoGebraPlot({
  plan,
  command,
  onClose,
}: GeoGebraPlotProps) {
  const reactId = useId();
  const elementId = `masar-geogebra-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const safePlan = useMemo(() => {
    if (plan !== undefined) return validateGeoGebraPlan(plan);
    if (command === undefined) return null;
    const safeCommand = normalizeGeoGebraEquation(command);
    return safeCommand ? { reason: "", commands: [safeCommand] } : null;
  }, [command, plan]);
  const commandKey = safePlan?.commands.join("\u0001") ?? "";
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState("جارٍ تجهيز التمثيل…");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timedOut = false;
    let timeoutId: number | undefined;
    let applet: GeoGebraApplet | undefined;

    setStatus("جارٍ تجهيز التمثيل…");
    setError("");

    const fail = (message: string) => {
      if (!cancelled) setError(message);
    };

    if (!safePlan) {
      setError("لم تُرسل خطة رسم صالحة؛ الصيغة غير مسموح بها.");
      return () => {
        cancelled = true;
      };
    }

    const commands = safePlan.commands;
    timeoutId = window.setTimeout(() => {
      timedOut = true;
      fail("انتهت مهلة تحميل GeoGebra؛ تحققي من الاتصال ثم أعيدي المحاولة.");
    }, 18000);
    void loadGeoGebraScript()
      .then(() => {
        if (cancelled || timedOut) return;
        if (!window.GGBApplet) {
          throw new Error("لم تُحمّل واجهة GeoGebra البرمجية.");
        }

        applet = new window.GGBApplet(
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
            disableJavaScript: true,
            appletOnLoad: api => {
              if (cancelled || timedOut) return;
              if (timeoutId !== undefined) window.clearTimeout(timeoutId);
              api.setErrorDialogsActive?.(false);

              for (const safeCommand of commands) {
                try {
                  if (!api.evalCommand(safeCommand)) {
                    fail(`لم يقبل GeoGebra الأمر المتحقق: ${safeCommand}`);
                    return;
                  }
                } catch {
                  fail("تعذر تنفيذ أحد أوامر الرسم المتحققة في GeoGebra.");
                  return;
                }
              }
              if (!cancelled) {
                setStatus(
                  "تم رسم الأوامر المتحققة. يمكنك استكشاف الرسم وتعديله."
                );
              }
            },
          },
          true
        );

        applet.inject(elementId);
      })
      .catch(loadError => {
        if (!cancelled && !timedOut) {
          fail(
            loadError instanceof Error
              ? loadError.message
              : "تعذر تحميل GeoGebra."
          );
        }
      });

    return () => {
      cancelled = true;
      timedOut = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      try {
        if (applet?.remove) applet.remove();
        else applet?.destroy?.();
      } catch {
        // إزالة عقدة التطبيق أدناه هي مسار التنظيف الاحتياطي.
      }
      document.getElementById(elementId)?.replaceChildren();
    };
  }, [commandKey, elementId, retryCount, safePlan?.reason]);

  return (
    <section className="geogebra-panel" aria-labelledby={`${elementId}-title`}>
      <header className="geogebra-panel-head">
        <div className="geogebra-panel-title">
          <span className="assistant-rail-icon" aria-hidden="true">
            <ChartNoAxesCombined size={18} />
          </span>
          <div>
            <h3 id={`${elementId}-title`}>تمثيل GeoGebra</h3>
            <p>ستُرسل أوامر الرسم المتحققة فقط إلى خدمة GeoGebra الخارجية.</p>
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
      {safePlan ? (
        <div className="geogebra-plan">
          {safePlan.reason && (
            <p className="geogebra-plan-reason">{safePlan.reason}</p>
          )}
          <ol className="geogebra-plan-commands" dir="ltr">
            {safePlan.commands.map(safeCommand => (
              <li key={safeCommand}>
                <code>{safeCommand}</code>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <div className="geogebra-equation" dir="ltr">
          صيغة غير متاحة
        </div>
      )}
      {!error && (
        <div className="geogebra-status" role="status" aria-live="polite">
          {status === "جارٍ تجهيز التمثيل…" && (
            <Loader2 size={15} className="assistant-spin" aria-hidden="true" />
          )}
          <span>{status}</span>
        </div>
      )}
      {error && (
        <div className="error-message" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-small geogebra-retry"
            onClick={() => {
              setError("");
              setStatus("جارٍ تجهيز التمثيل…");
              setRetryCount(value => value + 1);
            }}
          >
            إعادة المحاولة
          </button>
        </div>
      )}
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
