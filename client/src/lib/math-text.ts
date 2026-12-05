/**
 * أدوات عرض الرياضيات داخل النص العربي.
 *
 * - splitMathText: يقسم النص إلى نص عربي وتعابير رياضية، ليُعرض كل تعبير
 *   باتجاه من اليسار إلى اليمين (فيظهر (1, 2) كما هو)، وبخط مائل للمتغيرات.
 * - normalizeMathMarkdown: يحوّل صيغ LaTeX ‎\( … \)‎ و ‎\[ … \]‎ إلى $$ … $$
 *   التي يعرضها Streamdown عبر KaTeX، بدل أن تظهر رموزًا خامًا للطالبة.
 */

export type MathPart = { kind: "var" | "plain"; value: string };
export type MathToken =
  | { type: "text"; value: string }
  | { type: "math"; parts: MathPart[] };

const ARABIC_INDIC_DIGITS = /[٠-٩۰-۹]/g;

/** يحوّل الأرقام الهندية (٠١٢…) والفارسية إلى الأرقام الإنجليزية 0–9. */
export function toWesternDigits(value: string): string {
  return value.replace(ARABIC_INDIC_DIGITS, digit => {
    const code = digit.charCodeAt(0);
    // ٠ = U+0660 ، ۰ = U+06F0
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

// المحارف التي يمكن أن تكون جزءًا من تعبير رياضي (مع المسافة والفاصلة العربية)
const MATH_RUN =
  /[A-Za-z0-9٠-٩۰-۹.,+\-−–×÷*/=<>≤≥≠±^²³¹⁰⁴-⁹₀-₉()[\]{}|√πθαβγΔ°'′∠△⊥∥∞%، ]+/g;
const HAS_MATH_CONTENT = /[A-Za-z0-9٠-٩۰-۹]/;
const EDGE_TRIM = /^[\s،.,]+|[\s،.,]+$/g;

// وحدات القياس لا تُكتب مائلة: 24 m ، 5 s
const SINGLE_LETTER_UNITS = new Set(["m", "g", "s", "L", "h", "l"]);
// كلمات إنجليزية قصيرة ليست متغيرات
const NOT_VARIABLES = new Set(["AI", "OK", "ID", "PDF", "PNG", "API"]);

function splitVariables(expression: string): MathPart[] {
  const parts: MathPart[] = [];
  const letters = /[A-Za-z]+/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = letters.exec(expression))) {
    const word = match[0];
    const start = match.index;
    if (start > last) parts.push({ kind: "plain", value: expression.slice(last, start) });
    const before = expression.slice(0, start);
    const isUnit =
      word.length === 1 &&
      SINGLE_LETTER_UNITS.has(word) &&
      /\d\s+$/.test(before);
    const isVariable =
      !NOT_VARIABLES.has(word) &&
      !isUnit &&
      (word.length === 1 || /^[A-Z]{2}$/.test(word));
    parts.push({ kind: isVariable ? "var" : "plain", value: word });
    last = start + word.length;
  }
  if (last < expression.length) parts.push({ kind: "plain", value: expression.slice(last) });
  return parts;
}

/** يقسم سطرًا عربيًا إلى أجزاء نصية وأجزاء رياضية. */
export function splitMathText(line: string): MathToken[] {
  const tokens: MathToken[] = [];
  let cursor = 0;
  const pushText = (value: string) => {
    if (!value) return;
    const previous = tokens[tokens.length - 1];
    if (previous?.type === "text") previous.value += value;
    else tokens.push({ type: "text", value });
  };

  for (const match of Array.from(line.matchAll(MATH_RUN))) {
    const raw = match[0];
    const start = match.index ?? 0;
    pushText(line.slice(cursor, start));
    cursor = start + raw.length;

    const core = raw.replace(EDGE_TRIM, "");
    if (!core || !HAS_MATH_CONTENT.test(core)) {
      pushText(raw);
      continue;
    }
    const leading = raw.slice(0, raw.indexOf(core));
    const trailing = raw.slice(raw.indexOf(core) + core.length);
    pushText(leading);
    // الفاصلة العربية بين قيم رياضية تصبح فاصلة إنجليزية: −2، −1، 1 ← −2, −1, 1
    const expression = toWesternDigits(core).replace(/\s*،\s*/g, ", ");
    tokens.push({ type: "math", parts: splitVariables(expression) });
    pushText(trailing);
  }
  pushText(line.slice(cursor));
  return tokens;
}

/**
 * يجهّز رد المساعد لعرض LaTeX عبر Streamdown/KaTeX:
 * ‎\[ … \]‎ ← كتلة $$ … $$ ، و ‎\( … \)‎ ← $$ … $$ داخل السطر،
 * مع تحويل الأرقام الهندية داخل الرياضيات إلى 0–9.
 */
export function normalizeMathMarkdown(markdown: string): string {
  if (!markdown) return markdown;
  return markdown
    .replace(/\\\[([\s\S]+?)\\\]/g, (_match, body: string) => {
      return `\n$$\n${toWesternDigits(body.trim())}\n$$\n`;
    })
    .replace(/\\\(([\s\S]+?)\\\)/g, (_match, body: string) => {
      return `$$${toWesternDigits(body.trim())}$$`;
    })
    .replace(/\$\$([\s\S]+?)\$\$/g, (_match, body: string) => {
      return `$$${toWesternDigits(body)}$$`;
    });
}
