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
  sources: AssistantSource[];
  webUsed: boolean;
  warnings: string[];
  elapsedMs: number;
  tools: string[];
}
export interface AssistantStatus {
  live: boolean;
  model: string;
  webSearchAvailable: boolean;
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
