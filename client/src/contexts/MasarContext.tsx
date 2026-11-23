import React, { createContext, useContext, useMemo, useState } from "react";
import {
  demoQuestions,
  type CurriculumEntry,
  type QuestionCategory,
} from "@/lib/masar";

export type TestQuestion = Omit<(typeof demoQuestions)[number], "category"> & {
  category: QuestionCategory;
  practiceStatus?: "generated-not-official" | "local-unofficial";
  stimulus?: string;
  figureUrl?: string;
  figureAlt?: string;
  sourceName?: string;
  sourceReference?: string;
  unit?: string;
  lesson?: string;
  difficulty?: string;
  responseType?: "single_choice" | "true_false" | "numeric" | "short_text" | "constructed_response";
  modelAnswer?: string;
  numericAnswers?: number[];
  acceptedAnswers?: string[];
};

export interface SiteInfo {
  studentName: string;
  teacherName: string;
  digitalSupervisorName: string;
  schoolName: string;
}

export interface PointRules {
  correctAnswer: number;
  competitionWin: number;
  speedBonus: number;
  allowReview: boolean;
}

export interface QuizSession {
  started: boolean;
  finished: boolean;
  mode: "practice" | "timed";
  currentIndex: number;
  answers: Record<string, string[]>;
  secondsRemaining: number;
  reviewAllowed: boolean;
  origin: "sample" | "teacher" | "book";
  studyScope: StudyScope;
  startedAt: string | null;
}

export interface FeedbackMessage {
  id: string;
  type: string;
  subject: string;
  details: string;
  status: "new" | "reviewing" | "resolved";
  reply: string;
  createdAt: string;
}

export interface GeoActivity {
  id: string;
  title: string;
  url: string;
  description: string;
}

export interface PracticeTest {
  id: string;
  title: string;
  questionIds: string[];
  mode: "practice" | "timed";
  duration: number;
  grade: string;
  unit: string;
  difficulty: string;
  skill: string;
}

export interface TeacherAssignment {
  id: string;
  type: "homework" | "test";
  title: string;
  grade: string;
  unit: string;
  instructions: string;
  dueAt: string;
  duration: number;
  questions?: TestQuestion[];
}

export interface StudyScope {
  grade: string;
  academicYear: string;
  editionYear: string;
  editionNumber: "all" | "first" | "second";
  semester: "all" | "1" | "2";
  unit: string;
}

interface MasarContextValue {
  studyScope: StudyScope;
  updateStudyScope: (next: StudyScope) => void;
  siteInfo: SiteInfo;
  updateSiteInfo: (next: SiteInfo) => void;
  pointRules: PointRules;
  updatePointRules: (next: PointRules) => void;
  quiz: QuizSession;
  startQuiz: (
    mode: "practice" | "timed",
    questions?: TestQuestion[],
    duration?: number,
    origin?: "teacher" | "book",
    studyScope?: StudyScope
  ) => void;
  chooseAnswer: (
    questionId: string,
    choiceId: string,
    multiple: boolean
  ) => void;
  setQuizIndex: (index: number) => void;
  tickQuiz: () => void;
  finishQuiz: () => void;
  entries: CurriculumEntry[];
  addEntry: (entry: Omit<CurriculumEntry, "id" | "createdAt">) => void;
  updateEntry: (id: string, patch: Partial<CurriculumEntry>) => void;
  removeEntry: (id: string) => void;
  messages: FeedbackMessage[];
  addFeedback: (
    message: Omit<FeedbackMessage, "id" | "status" | "reply" | "createdAt">
  ) => void;
  updateFeedback: (
    id: string,
    patch: Partial<Pick<FeedbackMessage, "status" | "reply">>
  ) => void;
  geoActivities: GeoActivity[];
  addGeoActivity: (activity: Omit<GeoActivity, "id">) => void;
  aiProvider: string;
  setAiProvider: (provider: string) => void;
  recommendations: string[];
  addRecommendation: (text: string) => void;
  removeRecommendation: (index: number) => void;
  activeQuestions: TestQuestion[];
  practiceTests: PracticeTest[];
  addPracticeTest: (test: Omit<PracticeTest, "id">) => void;
  removePracticeTest: (id: string) => void;
  assignments: TeacherAssignment[];
  addAssignment: (assignment: Omit<TeacherAssignment, "id">) => void;
  removeAssignment: (id: string) => void;
}

const defaultSiteInfo: SiteInfo = {
  studentName: "ليلاس العيايدة",
  teacherName: "هند البرغوثي",
  digitalSupervisorName: "عائشة المناصير",
  schoolName: "الرباحية الشمالية الثانوية المختلطة",
};

const defaultStudyScope: StudyScope = {
  grade: "10",
  academicYear: "",
  editionYear: "2026",
  editionNumber: "second",
  semester: "1",
  unit: "",
};

const defaultPointRules: PointRules = {
  correctAnswer: 10,
  competitionWin: 20,
  speedBonus: 5,
  allowReview: true,
};

const emptyQuiz: QuizSession = {
  started: false,
  finished: false,
  mode: "practice",
  currentIndex: 0,
  answers: {},
  secondsRemaining: 300,
  reviewAllowed: true,
  origin: "sample",
  studyScope: defaultStudyScope,
  startedAt: null,
};

const MasarContext = createContext<MasarContextValue | undefined>(undefined);

export function MasarProvider({ children }: { children: React.ReactNode }) {
  const [siteInfo, setSiteInfo] = useState(defaultSiteInfo);
  const [studyScope, setStudyScope] = useState(defaultStudyScope);
  const [pointRules, setPointRules] = useState(defaultPointRules);
  const [quiz, setQuiz] = useState(emptyQuiz);
  const [entries, setEntries] = useState<CurriculumEntry[]>([]);
  const [messages, setMessages] = useState<FeedbackMessage[]>([]);
  const [geoActivities, setGeoActivities] = useState<GeoActivity[]>([]);
  const [aiProvider, setAiProvider] = useState("غير موصول");
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [activeQuestions, setActiveQuestions] =
    useState<TestQuestion[]>(demoQuestions);
  const [practiceTests, setPracticeTests] = useState<PracticeTest[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);

  const value = useMemo<MasarContextValue>(
    () => ({
      studyScope,
      updateStudyScope: next => setStudyScope(next),
      siteInfo,
      updateSiteInfo: next => setSiteInfo(next),
      pointRules,
      updatePointRules: next => setPointRules(next),
      quiz,
      startQuiz: (
        mode,
        questions,
        duration = 300,
        origin,
        quizStudyScope = studyScope
      ) => {
        if (questions && questions.length === 0) return;
        setActiveQuestions(questions ?? demoQuestions);
        setQuiz({
          started: true,
          finished: false,
          mode,
          currentIndex: 0,
          answers: {},
          secondsRemaining: duration,
          reviewAllowed: pointRules.allowReview,
          origin: questions ? (origin ?? "teacher") : "sample",
          studyScope: { ...quizStudyScope },
          startedAt: new Date().toISOString(),
        });
      },
      chooseAnswer: (questionId, choiceId, multiple) =>
        setQuiz(current => {
          const prior = current.answers[questionId] ?? [];
          const selected = multiple
            ? prior.includes(choiceId)
              ? prior.filter(id => id !== choiceId)
              : [...prior, choiceId]
            : [choiceId];
          return {
            ...current,
            answers: { ...current.answers, [questionId]: selected },
          };
        }),
      setQuizIndex: index =>
        setQuiz(current => ({ ...current, currentIndex: index })),
      tickQuiz: () =>
        setQuiz(current => ({
          ...current,
          secondsRemaining: Math.max(0, current.secondsRemaining - 1),
        })),
      finishQuiz: () => setQuiz(current => ({ ...current, finished: true })),
      entries,
      addEntry: entry =>
        setEntries(current => [
          {
            ...entry,
            id: `local-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
          ...current,
        ]),
      updateEntry: (id, patch) =>
        setEntries(current =>
          current.map(entry =>
            entry.id === id ? { ...entry, ...patch } : entry
          )
        ),
      removeEntry: id =>
        setEntries(current => current.filter(entry => entry.id !== id)),
      messages,
      addFeedback: message =>
        setMessages(current => [
          {
            ...message,
            id: `local-${Date.now()}`,
            status: "new",
            reply: "",
            createdAt: new Date().toISOString(),
          },
          ...current,
        ]),
      updateFeedback: (id, patch) =>
        setMessages(current =>
          current.map(message =>
            message.id === id ? { ...message, ...patch } : message
          )
        ),
      geoActivities,
      addGeoActivity: activity =>
        setGeoActivities(current => [
          { ...activity, id: `geo-${Date.now()}` },
          ...current,
        ]),
      aiProvider,
      setAiProvider,
      recommendations,
      addRecommendation: text =>
        setRecommendations(current => [text, ...current]),
      removeRecommendation: index =>
        setRecommendations(current =>
          current.filter((_, itemIndex) => itemIndex !== index)
        ),
      activeQuestions,
      practiceTests,
      addPracticeTest: test =>
        setPracticeTests(current => [
          ...current,
          { ...test, id: crypto.randomUUID() },
        ]),
      removePracticeTest: id =>
        setPracticeTests(current => current.filter(test => test.id !== id)),
      assignments,
      addAssignment: assignment =>
        setAssignments(current => [
          { ...assignment, id: crypto.randomUUID() },
          ...current,
        ]),
      removeAssignment: id =>
        setAssignments(current => current.filter(item => item.id !== id)),
    }),
    [
      studyScope,
      siteInfo,
      pointRules,
      quiz,
      entries,
      messages,
      geoActivities,
      aiProvider,
      recommendations,
      activeQuestions,
      practiceTests,
      assignments,
    ]
  );

  return (
    <MasarContext.Provider value={value}>{children}</MasarContext.Provider>
  );
}

export function useMasar() {
  const context = useContext(MasarContext);
  if (!context) throw new Error("useMasar must be used inside MasarProvider");
  return context;
}

export const questionCategoryLabels: Record<QuestionCategory, string> = {
  general: "تدريب عام غير منسوب لمصدر",
  international: "اختبارات دولية",
  pisa: "PISA",
  jordan: "المناهج الأردنية",
};
