import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const OFFICIAL_DOMAINS = [
  "nccd.gov.jo",
  "moe.gov.jo",
  "moehrd.gov.jo",
  "oecd.org",
  "pisadataexplorer.oecd.org",
  "iea.nl",
  "timssandpirls.bc.edu",
  "timss2019.org",
  "timss2023.org",
  "geogebra.org",
  "nces.ed.gov",
];

export function officialUrl(input: string): URL {
  const url = new URL(input);
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    (url.port && !["443", "80"].includes(url.port))
  )
    throw new Error("Unsupported public URL");
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (
    isIP(host) ||
    !OFFICIAL_DOMAINS.some(
      domain => host === domain || host.endsWith(`.${domain}`)
    )
  )
    throw new Error("Source outside approved official domains");
  url.hash = "";
  return url;
}

export function isPublicAddress(ip: string): boolean {
  const clean = ip.toLowerCase();
  if (clean.includes(":")) {
    if (clean.startsWith("::ffff:")) return isPublicAddress(clean.slice(7));
    return (
      !["::", "::1"].includes(clean) &&
      !/^(fc|fd|fe8|fe9|fea|feb|ff)/.test(clean) &&
      !clean.startsWith("2001:db8:")
    );
  }
  const parts = clean.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)
  )
    return false;
  const [a, b] = parts;
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && [0, 168].includes(b)) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && [18, 19, 51].includes(b)) ||
    (a === 203 && b === 0)
  );
}

export async function fetchOfficial(
  input: string,
  maxBytes = 18 * 1024 * 1024,
  signal?: AbortSignal
): Promise<{ url: string; bytes: Buffer; contentType: string }> {
  let url = officialUrl(input);
  const timeout = AbortSignal.timeout(45000);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  for (let redirects = 0; redirects <= 4; redirects++) {
    const addresses = await lookup(url.hostname, { all: true });
    if (
      !addresses.length ||
      addresses.some(result => !isPublicAddress(result.address))
    )
      throw new Error("Blocked network address");
    const response = await fetch(url, {
      signal: combined,
      redirect: "manual",
      headers: {
        "user-agent": "Masar educational source indexer/1.0",
        accept: "application/pdf,text/html,text/plain",
      },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) throw new Error("Redirect has no location");
      url = officialUrl(new URL(location, url).toString());
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Source HTTP ${response.status}`);
    }
    if (Number(response.headers.get("content-length") ?? 0) > maxBytes) {
      await response.body?.cancel();
      throw new Error("Source exceeds file size limit");
    }
    if (!response.body) throw new Error("Empty source response");
    const chunks: Buffer[] = [];
    const reader = response.body.getReader();
    let size = 0;
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        size += part.value.length;
        if (size > maxBytes) {
          await reader.cancel();
          throw new Error("Source exceeds file size limit");
        }
        chunks.push(Buffer.from(part.value));
      }
    } finally {
      reader.releaseLock();
    }
    return {
      url: url.toString(),
      bytes: Buffer.concat(chunks),
      contentType: response.headers.get("content-type") ?? "",
    };
  }
  throw new Error("Too many redirects");
}

export function safeCitationUrl(input: string): string | null {
  try {
    const url = new URL(input);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      isIP(url.hostname) ||
      !url.hostname.includes(".") ||
      url.hostname.endsWith(".local") ||
      url.hostname === "localhost"
    )
      return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function decodeHtml(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, n) =>
      String.fromCodePoint(parseInt(n, 16))
    )
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

export function htmlText(html: string): string {
  return decodeHtml(
    html
      .replace(/<(script|style|nav|footer|header)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function documentLinks(
  html: string,
  base: string
): { title: string; url: string }[] {
  const matches = [
    ...html.matchAll(
      /<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
    ),
  ];
  const urls = new Set<string>();
  return matches
    .flatMap(match => {
      try {
        const url = officialUrl(
          new URL(decodeHtml(match[1]), base).toString()
        ).toString();
        const title = htmlText(match[2]).slice(0, 450);
        if (
          urls.has(url) ||
          (!/\.pdf(?:$|[?#])/i.test(url) &&
            !/رياضيات|mathematics|maths|math\b|pisa|timss/i.test(title))
        )
          return [];
        urls.add(url);
        return [{ title: title || "وثيقة تعليمية منشورة", url }];
      } catch {
        return [];
      }
    })
    .slice(0, 180);
}
