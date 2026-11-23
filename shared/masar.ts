import type { GeoGebraPlan } from "./geogebra";

export interface LearningSource {
  id: string;
  title: string;
  url: string;
  publisher: string;
  category: "jordan" | "pisa" | "international";
  grade: string;
  semester: string;
  documentKind: string;
  editionYear: string;
  editionEvidence: string;
  verificationNote: string;
  contentStatus: "catalogued" | "indexed" | "unreadable" | "failed";
  checkedAt: string;
  indexedAt: string | null;
}
export interface AssistantSource {
  id: string;
  title: string;
  url: string;
  publisher: string;
  kind: string;
  year?: string;
  page?: number;
  locationKind?: "pdf" | "web";
  snippet?: string;
  verificationNote?: string;
}
export interface AssistantReply {
  reply: string;
  model: string;
  verifiedContext: boolean;
  webUsed: boolean;
  imageRead?: boolean;
  geogebra?: GeoGebraPlan;
  warnings: string[];
  elapsedMs: number;
  tools: string[];
}
export type LearningCategory = "jordan" | "pisa" | "international";
export type QuestionDifficulty = "medium" | "advanced";
export type QuestionResponseType =
  | "single_choice"
  | "true_false"
  | "numeric"
  | "short_text"
  | "constructed_response";
export interface BookPracticeQuestion {
  id: string;
  category: LearningCategory;
  difficulty: QuestionDifficulty;
  practiceStatus?: "generated-not-official" | "local-unofficial";
  responseType?: QuestionResponseType;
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
}
export interface SelfTestInput {
  category: LearningCategory;
  questionCount: number;
  grade: string;
  academicYear: string;
  editionYear: string;
  editionNumber: "all" | "first" | "second";
  semester: "all" | "1" | "2";
  unit: string;
  skills?: string[];
  difficultyLevels?: QuestionDifficulty[];
}
export interface SelfTestOptionsInput {
  category: LearningCategory;
  grade: string;
  academicYear: string;
  editionYear: string;
  editionNumber: "all" | "first" | "second";
  semester: "all" | "1" | "2";
  unit: string;
}
export interface SelfTestOptionsReply {
  category: LearningCategory;
  availableCount: number;
  difficultyCounts: Record<QuestionDifficulty, number>;
  skills: Array<{
    name: string;
    availableCount: number;
    difficultyCounts: Record<QuestionDifficulty, number>;
  }>;
  notice: string;
}
export interface SelfTestReply {
  questions: BookPracticeQuestion[];
  category: LearningCategory;
  requestedCount: number;
  availableCount: number;
  notice: string;
}
export interface AssistantStatus {
  live: boolean;
  model: string;
  webSearchAvailable: boolean;
  visionAvailable?: boolean;
  catalogStats: {
    sources: number;
    verified2026: number;
    grades: number;
    indexed?: number;
  };
  automaticSync: {
    status: string;
    lastSuccessAt: string | null;
    scheduleRegistered: boolean;
  };
  limits: { messages: number; inputCharacters: number };
  notice?: string;
}
