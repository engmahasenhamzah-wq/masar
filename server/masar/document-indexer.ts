import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { fetchOfficial, htmlText } from "./safe-web";
import { replacePassages, setSourceStatus, sha256 } from "./catalog-store";
import type { LearningSource } from "../../shared/masar";
const execFileAsync = promisify(execFile);

export function makePassages(
  pages: string[],
  locationKind: "pdf" | "web" = "pdf"
): { page: number; content: string; locationKind: "pdf" | "web" }[] {
  return pages.slice(0, 800).flatMap((content, index) => {
    const clean = content
      .replace(/[\u0000-\u0008\u000b\u000e-\u001f]/g, "")
      .replace(/[ \t]{3,}/g, " ")
      .trim();
    if (
      clean.length < 60 ||
      (clean.match(/\uFFFD/g)?.length ?? 0) > clean.length * 0.05
    )
      return [];
    const chunks: {
      page: number;
      content: string;
      locationKind: "pdf" | "web";
    }[] = [];
    for (let offset = 0; offset < clean.length; offset += 2200)
      chunks.push({
        page: index + 1,
        locationKind,
        content: clean.slice(offset, offset + 2600),
      });
    return chunks;
  });
}

export async function indexDocument(
  source: LearningSource,
  signal?: AbortSignal
): Promise<"indexed" | "unreadable" | "failed"> {
  let folder = "";
  try {
    const { bytes, contentType } = await fetchOfficial(
      source.url,
      96 * 1024 * 1024,
      signal
    );
    const hash = sha256(bytes);
    let pages: string[];
    let locationKind: "pdf" | "web" = "web";
    if (
      contentType.includes("pdf") ||
      bytes.subarray(0, 4).toString() === "%PDF"
    ) {
      locationKind = "pdf";
      folder = await mkdtemp(join(tmpdir(), "masar-pdf-"));
      const input = join(folder, "document.pdf"),
        output = join(folder, "document.txt");
      await writeFile(input, bytes);
      await execFileAsync(
        "pdftotext",
        ["-layout", "-enc", "UTF-8", input, output],
        { timeout: 40000, maxBuffer: 2 * 1024 * 1024, signal }
      );
      const text = await readFile(output, "utf8");
      if (text.length > 4 * 1024 * 1024)
        throw new Error("Extracted document exceeds indexing limit");
      pages = text.split("\f");
    } else if (contentType.includes("html") || contentType.includes("text"))
      pages = [htmlText(bytes.toString("utf8"))];
    else throw new Error("Unsupported document format");
    const passages = makePassages(pages, locationKind);
    if (
      !passages.length ||
      passages.reduce((total, part) => total + part.content.length, 0) < 180
    ) {
      await setSourceStatus(source.id, "unreadable");
      return "unreadable";
    }
    await replacePassages(source.id, passages, hash);
    return "indexed";
  } catch {
    await setSourceStatus(source.id, "failed");
    return "failed";
  } finally {
    if (folder) await rm(folder, { recursive: true, force: true });
  }
}
