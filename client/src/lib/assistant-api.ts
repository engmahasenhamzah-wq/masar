import type { StudyOptions } from "@shared/study-scope";
import { validateGeoGebraPlan, type GeoGebraPlan } from "@shared/geogebra";

export type AssistantRole = "user" | "assistant";

export type AssistantMessage = {
  role: AssistantRole;
  content: string;
  image?: string;
};

export type AssistantMode = "hint" | "solution" | "explain";
export type LearningCategory = "jordan" | "pisa" | "international";

export type MasarStatus = {
  live: boolean;
  model: string;
  webSearchAvailable: boolean;
  visionAvailable?: boolean;
  catalogStats: {
    sources: number;
    verified2026: number;
    grades: number;
  };
  automaticSync: {
    status: string;
    lastSuccessAt: string | null;
    scheduleRegistered: boolean;
  };
  limits: {
    messages: number;
    inputCharacters: number;
    conversationCharacters?: number;
    images?: number;
    imageBytes?: number;
  };
  notice?: string;
};

export type MasarSource = {
  id: string;
  title: string;
  url: string;
  publisher: string;
  category: LearningCategory;
  grade: string;
  semester: string;
  documentKind: string;
  editionYear: string;
  editionEvidence: string;
  verificationNote?: string;
  contentStatus: string;
  checkedAt: string;
};

export type MasarSourcesResponse = {
  sources: MasarSource[];
  coverage: Record<string, unknown>;
};

export type MasarChatResponse = {
  reply: string;
  model: string;
  verifiedContext: boolean;
  webUsed: boolean;
  imageRead?: boolean;
  geogebra?: GeoGebraPlan;
  warnings: string[];
  elapsedMs: number;
  tools: string[];
};

export type MasarChatRequest = {
  messages: AssistantMessage[];
  grade: string;
  academicYear: string;
  editionYear: string;
  editionNumber: "all" | "first" | "second";
  semester: "all" | "1" | "2";
  unit: string;
  mode: AssistantMode;
  search: boolean;
  sourceIds?: string[];
};

export type MasarSelfTestRequest = {
  category: LearningCategory;
  grade: string;
  academicYear: string;
  editionYear: string;
  editionNumber: "all" | "first" | "second";
  semester: "all" | "1" | "2";
  unit: string;
};

export type MasarGeneratedQuestion = {
  id: string;
  category: LearningCategory;
  prompt: string;
  choices: { id: string; label: string }[];
  correctIds: string[];
  multiple: boolean;
  explanation: string;
  skill: string;
  difficulty: "سهل" | "متوسط" | "متقدم";
  unit: string;
};

export type MasarSelfTestResponse = {
  questions: MasarGeneratedQuestion[];
  category: LearningCategory;
  model: string;
  verifiedMaterialUsed: boolean;
  notice: string;
};

export class MasarApiError extends Error {
  code?: string;
  status: number;

  constructor(message: string, status = 0, code?: string) {
    super(message);
    this.name = "MasarApiError";
    this.status = status;
    this.code = code;
  }
}

type JsonRecord = Record<string, unknown>;
const MAX_RESPONSE_CHARS = 1_200_000;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isString(value: unknown): value is string {
  return typeof value === "string";
}
function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}
function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
function isNullableString(value: unknown): value is string | null {
  return value === null || isString(value);
}
function hasKeys(value: JsonRecord, keys: string[]) {
  return keys.every(key => key in value);
}

function isStatus(value: unknown): value is MasarStatus {
  if (!isRecord(value)) return false;
  const catalogStats = value.catalogStats;
  const automaticSync = value.automaticSync;
  const limits = value.limits;
  return (
    isBoolean(value.live) &&
    isString(value.model) &&
    isBoolean(value.webSearchAvailable) &&
    (value.visionAvailable === undefined || isBoolean(value.visionAvailable)) &&
    isRecord(catalogStats) &&
    hasKeys(catalogStats, ["sources", "verified2026", "grades"]) &&
    isNumber(catalogStats.sources) &&
    isNumber(catalogStats.verified2026) &&
    isNumber(catalogStats.grades) &&
    isRecord(automaticSync) &&
    hasKeys(automaticSync, ["status", "lastSuccessAt", "scheduleRegistered"]) &&
    isString(automaticSync.status) &&
    isNullableString(automaticSync.lastSuccessAt) &&
    isBoolean(automaticSync.scheduleRegistered) &&
    isRecord(limits) &&
    hasKeys(limits, ["messages", "inputCharacters"]) &&
    isNumber(limits.messages) &&
    isNumber(limits.inputCharacters) &&
    (value.notice === undefined || isString(value.notice))
  );
}

function isSource(value: unknown): value is MasarSource {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.title) &&
    isString(value.url) &&
    isString(value.publisher) &&
    (value.category === "jordan" ||
      value.category === "pisa" ||
      value.category === "international") &&
    isString(value.grade) &&
    isString(value.semester) &&
    isString(value.documentKind) &&
    isString(value.editionYear) &&
    isString(value.editionEvidence) &&
    (value.verificationNote === undefined ||
      isString(value.verificationNote)) &&
    isString(value.contentStatus) &&
    isString(value.checkedAt)
  );
}

function isSourcesResponse(value: unknown): value is MasarSourcesResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.sources) &&
    value.sources.every(isSource) &&
    isRecord(value.coverage)
  );
}

function isChatResponse(value: unknown): value is MasarChatResponse {
  if (!isRecord(value)) return false;
  return (
    isString(value.reply) &&
    isString(value.model) &&
    isBoolean(value.verifiedContext) &&
    isBoolean(value.webUsed) &&
    (value.imageRead === undefined || isBoolean(value.imageRead)) &&
    (value.geogebra === undefined ||
      validateGeoGebraPlan(value.geogebra) !== null) &&
    Array.isArray(value.warnings) &&
    value.warnings.every(isString) &&
    isNumber(value.elapsedMs) &&
    Array.isArray(value.tools) &&
    value.tools.every(isString)
  );
}

function isGeneratedQuestion(value: unknown): value is MasarGeneratedQuestion {
  if (
    !isRecord(value) ||
    !Array.isArray(value.choices) ||
    !Array.isArray(value.correctIds)
  )
    return false;
  return (
    isString(value.id) &&
    (value.category === "jordan" ||
      value.category === "pisa" ||
      value.category === "international") &&
    isString(value.prompt) &&
    value.choices.length === 4 &&
    value.choices.every(
      choice =>
        isRecord(choice) && isString(choice.id) && isString(choice.label)
    ) &&
    value.correctIds.length >= 1 &&
    value.correctIds.every(isString) &&
    isBoolean(value.multiple) &&
    isString(value.explanation) &&
    isString(value.skill) &&
    (value.difficulty === "سهل" ||
      value.difficulty === "متوسط" ||
      value.difficulty === "متقدم") &&
    isString(value.unit)
  );
}

function isSelfTestResponse(value: unknown): value is MasarSelfTestResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.questions) &&
    value.questions.length === 5 &&
    value.questions.every(isGeneratedQuestion) &&
    (value.category === "jordan" ||
      value.category === "pisa" ||
      value.category === "international") &&
    isString(value.model) &&
    isBoolean(value.verifiedMaterialUsed) &&
    isString(value.notice)
  );
}

async function requestJson<T>(
  input: RequestInfo | URL,
  init: RequestInit,
  validate: (value: unknown) => value is T
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.headers ?? {}),
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new MasarApiError(
      "تعذر الوصول إلى خدمة مسار. تحقق من الاتصال ثم أعد المحاولة."
    );
  }

  const raw = await response.text();
  if (raw.length > MAX_RESPONSE_CHARS)
    throw new MasarApiError(
      "استجابة الخادم أكبر من الحد المسموح به.",
      response.status,
      "RESPONSE_TOO_LARGE"
    );

  let body: unknown;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    throw new MasarApiError(
      "أعاد الخادم استجابة غير مفهومة.",
      response.status,
      "INVALID_JSON"
    );
  }

  if (!response.ok) {
    const message =
      isRecord(body) && isString(body.error) ? body.error : "تعذر تنفيذ الطلب.";
    const code = isRecord(body) && isString(body.code) ? body.code : undefined;
    throw new MasarApiError(message, response.status, code);
  }
  if (!validate(body))
    throw new MasarApiError(
      "استجابة الخادم لا تطابق بيانات مسار المتوقعة.",
      response.status,
      "INVALID_RESPONSE"
    );
  return body;
}

export function getMasarStatus(signal?: AbortSignal) {
  return requestJson<MasarStatus>(
    "/api/masar/status",
    { method: "GET", signal },
    isStatus
  );
}

export function getMasarSources(grade: string, signal?: AbortSignal) {
  const query =
    grade && grade !== "all" ? `?grade=${encodeURIComponent(grade)}` : "";
  return requestJson<MasarSourcesResponse>(
    `/api/masar/sources${query}`,
    { method: "GET", signal },
    isSourcesResponse
  );
}

export function getMasarStudyOptions(grade: string, signal?: AbortSignal) {
  const query =
    grade && grade !== "all" ? `?grade=${encodeURIComponent(grade)}` : "";
  return requestJson<StudyOptions>(
    `/api/masar/study-options${query}`,
    { method: "GET", signal },
    (value): value is StudyOptions =>
      isRecord(value) &&
      Array.isArray(value.schoolYears) &&
      value.schoolYears.every(isString) &&
      Array.isArray(value.editionYears) &&
      value.editionYears.every(isString) &&
      Array.isArray(value.editionNumbers) &&
      value.editionNumbers.every(item => item === "first" || item === "second")
  );
}

export function sendMasarChat(payload: MasarChatRequest, signal?: AbortSignal) {
  return requestJson<MasarChatResponse>(
    "/api/masar/chat",
    {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    isChatResponse
  );
}

export function generateMasarSelfTest(
  payload: MasarSelfTestRequest,
  signal?: AbortSignal
) {
  return requestJson<MasarSelfTestResponse>(
    "/api/masar/test",
    {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    isSelfTestResponse
  );
}

export function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}
