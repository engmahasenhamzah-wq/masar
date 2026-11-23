import type { StudyOptions } from "@shared/study-scope";
import type { QuestionDifficulty } from "@shared/masar";
export type { QuestionDifficulty } from "@shared/masar";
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

export type MasarSelfTestScopeRequest = {
  category: LearningCategory;
  grade: string;
  academicYear: string;
  editionYear: string;
  editionNumber: "all" | "first" | "second";
  semester: "all" | "1" | "2";
  unit: string;
};

export type MasarSelfTestRequest = MasarSelfTestScopeRequest & {
  questionCount: number;
  skills: string[];
  difficultyLevels: QuestionDifficulty[];
};

export type MasarBookQuestion = {
  id: string;
  category: LearningCategory;
  difficulty: QuestionDifficulty;
  practiceStatus?: "generated-not-official" | "local-unofficial";
  responseType?: "single_choice" | "true_false" | "numeric" | "short_text" | "constructed_response";
  prompt: string;
  stimulus?: string;
  choices: { id: string; label: string }[];
  correctIds: string[];
  multiple: boolean;
  explanation: string;
  modelAnswer?: string;
  numericAnswers?: number[];
  acceptedAnswers?: string[];
  skill: string;
  unit: string;
  figureUrl?: string;
  figureAlt?: string;
};

export type MasarSelfTestResponse = {
  questions: MasarBookQuestion[];
  category: LearningCategory;
  requestedCount: number;
  availableCount: number;
  notice: string;
};

export type MasarSelfTestOptionsResponse = {
  category: LearningCategory;
  availableCount: number;
  difficultyCounts: Record<QuestionDifficulty, number>;
  skills: Array<{
    name: string;
    availableCount: number;
    difficultyCounts: Record<QuestionDifficulty, number>;
  }>;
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

const privateSourceEvidenceFields = [
  "source",
  "sourceName",
  "sourceReference",
  "sourcePage",
  "sourceSection",
  "sourceQuestionNumber",
  "sourceDocumentId",
  "sourceFile",
  "sourceGuidePage",
  "sourceKind",
  "sourceTitle",
  "sourceId",
  "sourceUrl",
  "sourceMetadata",
  "sourceLink",
  "sourceUri",
  "sourceEvidence",
  "citation",
  "citations",
  "evidence",
  "references",
  "sources",
  "solutionGuide",
  "fileName",
  "documentId",
  "pdfPage",
  "publisher",
  "url",
] as const;

function hasPrivateSourceEvidence(value: object): boolean {
  return privateSourceEvidenceFields.some(key => key in value);
}

function isBookQuestion(value: unknown): value is MasarBookQuestion {
  if (!isRecord(value)) return false;
  const choices = value.choices;
  const correctIds = value.correctIds;
  const responseType = value.responseType ?? "single_choice";
  if (
    !Array.isArray(choices) ||
    !Array.isArray(correctIds) ||
    hasPrivateSourceEvidence(value)
  ) {
    return false;
  }
  const isOpen = responseType === "numeric" || responseType === "short_text" || responseType === "constructed_response";
  const correctId = correctIds[0];
  if (
    !["single_choice", "true_false", "numeric", "short_text", "constructed_response"].includes(String(responseType)) ||
    ((responseType === "single_choice" || responseType === "true_false") && (correctIds.length !== 1 || !isString(correctId))) ||
    (isOpen && (choices.length !== 0 || correctIds.length !== 0)) ||
    (responseType === "numeric" && (!Array.isArray(value.numericAnswers) || value.numericAnswers.length === 0 || !value.numericAnswers.every(isNumber))) ||
    (responseType === "short_text" && (!Array.isArray(value.acceptedAnswers) || value.acceptedAnswers.length === 0 || !value.acceptedAnswers.every(isString)))
  ) return false;
  const figureUrlIsSafe =
    value.figureUrl === undefined ||
    (isString(value.figureUrl) &&
      /^\/assessment-figures\/[a-z0-9-]+\.png$/.test(value.figureUrl));
  const figureAltIsValid =
    value.figureUrl === undefined ||
    (isString(value.figureAlt) && value.figureAlt.trim().length > 0);
  return (
    isString(value.id) &&
    (value.category === "jordan" ||
      value.category === "pisa" ||
      value.category === "international") &&
    (value.practiceStatus === undefined ||
      value.practiceStatus === "generated-not-official" ||
      value.practiceStatus === "local-unofficial") &&
    (value.category !== "pisa" ||
      value.practiceStatus === "generated-not-official" ||
      value.practiceStatus === "local-unofficial") &&
    (value.difficulty === "medium" || value.difficulty === "advanced") &&
    isString(value.prompt) &&
    (isOpen || (responseType === "true_false" ? choices.length === 2 : choices.length === 4)) &&
    choices.every(
      choice =>
        isRecord(choice) && isString(choice.id) && isString(choice.label)
    ) &&
    correctIds.every(isString) &&
    (isOpen || choices.some(choice => isRecord(choice) && choice.id === correctId)) &&
    value.multiple === false &&
    isString(value.explanation) &&
    (value.modelAnswer === undefined || isString(value.modelAnswer)) &&
    (value.numericAnswers === undefined || (Array.isArray(value.numericAnswers) && value.numericAnswers.every(isNumber))) &&
    (value.acceptedAnswers === undefined || (Array.isArray(value.acceptedAnswers) && value.acceptedAnswers.every(isString))) &&
    isString(value.skill) &&
    isString(value.unit) &&
    (value.stimulus === undefined || isString(value.stimulus)) &&
    figureUrlIsSafe &&
    figureAltIsValid
  );
}

export function isSelfTestResponse(value: unknown): value is MasarSelfTestResponse {
  if (
    !isRecord(value) ||
    "model" in value ||
    hasPrivateSourceEvidence(value)
  )
    return false;
  return (
    Array.isArray(value.questions) &&
    value.questions.length <= 20 &&
    value.questions.every(isBookQuestion) &&
    (value.category === "jordan" ||
      value.category === "pisa" ||
      value.category === "international") &&
    isNumber(value.requestedCount) &&
    Number.isInteger(value.requestedCount) &&
    value.requestedCount >= 1 &&
    value.requestedCount <= 20 &&
    isNumber(value.availableCount) &&
    Number.isInteger(value.availableCount) &&
    value.availableCount >= value.questions.length &&
    value.questions.length <= value.requestedCount &&
    value.questions.every(question => question.category === value.category) &&
    isString(value.notice)
  );
}

function isDifficultyCounts(
  value: unknown
): value is Record<QuestionDifficulty, number> {
  return (
    isRecord(value) &&
    ["medium", "advanced"].every(
      level =>
        isNumber(value[level]) &&
        Number.isInteger(value[level]) &&
        value[level] >= 0
    )
  );
}

function isSelfTestOptionsResponse(
  value: unknown
): value is MasarSelfTestOptionsResponse {
  if (
    !isRecord(value) ||
    hasPrivateSourceEvidence(value) ||
    (value.category !== "jordan" &&
      value.category !== "pisa" &&
      value.category !== "international") ||
    !isNumber(value.availableCount) ||
    !Number.isInteger(value.availableCount) ||
    value.availableCount < 0 ||
    !isDifficultyCounts(value.difficultyCounts) ||
    !Array.isArray(value.skills) ||
    !isString(value.notice)
  ) {
    return false;
  }
  const names = new Set<string>();
  return (
    value.skills.every(skill => {
      if (
        !isRecord(skill) ||
        hasPrivateSourceEvidence(skill) ||
        !isString(skill.name) ||
        names.has(skill.name) ||
        !isNumber(skill.availableCount) ||
        !Number.isInteger(skill.availableCount) ||
        skill.availableCount < 0 ||
        !isDifficultyCounts(skill.difficultyCounts)
      ) {
        return false;
      }
      names.add(skill.name);
      return (
        skill.availableCount ===
        skill.difficultyCounts.medium + skill.difficultyCounts.advanced
      );
    }) &&
    value.availableCount ===
      value.difficultyCounts.medium + value.difficultyCounts.advanced &&
    value.skills.reduce((sum, skill) => sum + skill.availableCount, 0) ===
      value.availableCount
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

export function createMasarSelfTest(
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

export function getMasarSelfTestOptions(
  payload: MasarSelfTestScopeRequest,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({
    category: payload.category,
    grade: payload.grade,
    academicYear: payload.academicYear,
    editionYear: payload.editionYear,
    editionNumber: payload.editionNumber,
    semester: payload.semester,
    unit: payload.unit,
  });
  return requestJson<MasarSelfTestOptionsResponse>(
    `/api/masar/test-options?${query.toString()}`,
    { method: "GET", signal },
    isSelfTestOptionsResponse
  );
}

export function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}
