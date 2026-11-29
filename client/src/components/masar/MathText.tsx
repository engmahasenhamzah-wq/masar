import { Fragment, type ReactNode } from "react";
import { splitMathText, type MathToken } from "@/lib/math-text";

type MathTextProps = {
  /** نص عربي قد يحتوي تعابير رياضية مثل y = x² − 5x + 6 أو (3, 0) */
  text: string | null | undefined;
  /** يحوّل فواصل الأسطر \n إلى أسطر مستقلة (مفيد لأنظمة المعادلات) */
  multiline?: boolean;
};

function renderToken(token: MathToken, key: number): ReactNode {
  if (token.type === "text") return <Fragment key={key}>{token.value}</Fragment>;
  return (
    <bdi key={key} dir="ltr" className="math-inline">
      {token.parts.map((part, index) =>
        part.kind === "var" ? (
          <i key={index} className="math-var">
            {part.value}
          </i>
        ) : (
          <Fragment key={index}>{part.value}</Fragment>
        )
      )}
    </bdi>
  );
}

/**
 * يعرض النص العربي مع عزل كل تعبير رياضي باتجاه من اليسار إلى اليمين،
 * ويكتب المتغيرات بخط مائل، ويحوّل الأرقام الهندية داخل الرياضيات إلى 0–9.
 * بهذا يظهر الزوج المرتب (1, 2) كما هو، لا «(2 ,1)».
 */
export default function MathText({ text, multiline = true }: MathTextProps) {
  if (!text) return null;
  const lines = multiline ? text.split(/\n/) : [text.replace(/\n/g, " ")];
  return (
    <>
      {lines.map((line, lineIndex) => (
        <Fragment key={lineIndex}>
          {lineIndex > 0 && <br />}
          {splitMathText(line).map(renderToken)}
        </Fragment>
      ))}
    </>
  );
}
