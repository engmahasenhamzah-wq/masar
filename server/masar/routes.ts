import { Router } from "express";
import { z } from "zod";
import {
  answerQuestion,
  assistantCapabilities,
  ASSISTANT_MODEL,
} from "./assistant-service";
import { catalogStats, latestSync, listSources } from "./catalog-store";
import {
  acquireRequest,
  consumeDailyAllowance,
  DAILY_LIMIT,
} from "./request-limits";
import { createHash } from "node:crypto";
import { createSelfTest, createSelfTestOptions } from "./quiz-service";
import { grade10ScopeIsValid } from "../../shared/grade10-units";
import { scopeOptions } from "../../shared/study-scope";
import {
  MAX_ASSISTANT_IMAGES,
  MAX_ASSISTANT_IMAGE_BYTES,
  MAX_IMAGE_DATA_URL_LENGTH,
} from "../../shared/assistant-image";
import { inspectAssistantImage } from "./image-input";

const chatInput = z
  .object({
    messages: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            content: z.string().trim().min(1).max(32000),
            image: z.string().max(MAX_IMAGE_DATA_URL_LENGTH).optional(),
          })
          .strict()
      )
      .min(1)
      .max(16),
    grade: z
      .string()
      .max(2)
      .default("")
      .refine(value => value === "" || /^(?:[1-9]|1[0-2])$/.test(value)),
    academicYear: z
      .string()
      .max(9)
      .default("")
      .refine(value => value === "" || /^20\d{2}-20\d{2}$/.test(value)),
    editionYear: z
      .string()
      .max(9)
      .default("")
      .refine(value => value === "" || /^20\d{2}(?:-20\d{2})?$/.test(value)),
    editionNumber: z.enum(["all", "first", "second"]).default("all"),
    semester: z.enum(["all", "1", "2"]).default("all"),
    unit: z.string().trim().max(120).default(""),
    mode: z.enum(["hint", "solution", "explain"]).default("explain"),
    search: z.boolean().default(true),
    sourceIds: z
      .array(z.string().regex(/^src-[a-f0-9]{24}$/))
      .max(6)
      .default([]),
  })
  .strict()
  .refine(
    value => value.messages.at(-1)?.role === "user",
    "The final message must be a user question"
  )
  .refine(
    value =>
      value.messages.reduce(
        (size, message) => size + message.content.length,
        0
      ) <= 48000 &&
      value.messages.every(
        message => message.role !== "user" || message.content.length <= 6000
      ),
    "Conversation too long"
  )
  .refine(
    value =>
      value.messages.filter(message => message.image).length <=
        MAX_ASSISTANT_IMAGES &&
      value.messages.every(
        message =>
          !message.image ||
          (message.role === "user" &&
            inspectAssistantImage(message.image) !== null)
      ),
    "صورة غير صالحة؛ المسموح صورتان مجهزتان PNG/JPEG فقط بحجم وأبعاد محدودة."
  )
  .refine(
    value =>
      value.grade !== "10" || grade10ScopeIsValid(value.unit, value.semester),
    "الوحدة لا تتوافق مع الفصل المحدد."
  );

const selfTestScopeFields = {
  category: z.enum(["jordan", "pisa", "international"]),
  grade: z
    .string()
    .max(2)
    .default("10")
    .refine(value => value === "" || /^(?:[1-9]|1[0-2])$/.test(value)),
  academicYear: z
    .string()
    .max(9)
    .default("")
    .refine(value => value === "" || /^20\d{2}-20\d{2}$/.test(value)),
  editionYear: z
    .string()
    .max(9)
    .default("")
    .refine(value => value === "" || /^20\d{2}(?:-20\d{2})?$/.test(value)),
  editionNumber: z.enum(["all", "first", "second"]).default("all"),
  semester: z.enum(["all", "1", "2"]).default("all"),
  unit: z.string().trim().max(120).default(""),
};

const selfTestOptionsInput = z
  .object(selfTestScopeFields)
  .strict()
  .refine(
    value => value.grade !== "10" || grade10ScopeIsValid(value.unit, value.semester),
    "الوحدة لا تتوافق مع الفصل المحدد."
  );

const selfTestInput = z
  .object({
    ...selfTestScopeFields,
    questionCount: z.number().int().min(1).max(20).default(20),
    skills: z
      .array(z.string().trim().min(1).max(120))
      .max(20)
      .default([])
      .refine(values => new Set(values).size === values.length),
    difficultyLevels: z
      .array(z.enum(["medium", "advanced"]))
      .min(1)
      .max(2)
      .default(["advanced"])
      .refine(values => new Set(values).size === values.length),
  })
  .strict()
  .refine(
    value => value.grade !== "10" || grade10ScopeIsValid(value.unit, value.semester),
    "الوحدة لا تتوافق مع الفصل المحدد."
  );

export const masarRouter = Router();
masarRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

masarRouter.get("/status", async (_req, res) => {
  try {
    const [capabilities, stats, automaticSync] = await Promise.all([
      assistantCapabilities(),
      catalogStats(),
      latestSync(),
    ]);
    res.json({
      live: capabilities.modelFound,
      model: ASSISTANT_MODEL,
      webSearchAvailable: capabilities.webAvailable,
      visionAvailable: capabilities.visionAvailable,
      catalogStats: stats,
      automaticSync,
      limits: {
        messages: 16,
        inputCharacters: 6000,
        conversationCharacters: 48000,
        images: MAX_ASSISTANT_IMAGES,
        imageBytes: MAX_ASSISTANT_IMAGE_BYTES,
        dailyCalls: DAILY_LIMIT,
      },
      notice:
        "النص والصور المرفقة تُرسل لخدمة AI من الخادم، ولا يحفظها تطبيق مسار. لا ترفقي معلومات شخصية، وقد تحتاج الصور غير الواضحة لإعادة تصوير. راجعي الحل قبل اعتماده.",
    });
  } catch {
    res.status(503).json({
      error: "تجري تهيئة خدمات مسار أو فهرس المصادر. جرّب لاحقًا.",
      code: "SERVICE_NOT_READY",
    });
  }
});

masarRouter.get("/study-options", async (req, res) => {
  const grade = typeof req.query.grade === "string" ? req.query.grade : "";
  if (grade && !/^(?:[1-9]|1[0-2])$/.test(grade)) {
    res.status(400).json({ error: "الصف غير صالح." });
    return;
  }
  try {
    const sources = await listSources(grade, "jordan");
    const options = scopeOptions(sources);
    if (grade === "10") {
      options.schoolYears = [...new Set([...options.schoolYears, "2018-2019"])].sort().reverse();
    }
    res.json(options);
  } catch {
    res
      .status(503)
      .json({ error: "خيارات الدراسة غير متاحة الآن؛ لم نخمن طبعات بديلة." });
  }
});

masarRouter.get("/test-options", (req, res) => {
  const parsed = selfTestOptionsInput.safeParse({
    category: req.query.category,
    grade: req.query.grade,
    academicYear: req.query.academicYear,
    editionYear: req.query.editionYear,
    editionNumber: req.query.editionNumber,
    semester: req.query.semester,
    unit: req.query.unit,
  });
  if (!parsed.success) {
    res.status(400).json({
      error: "تحقق من مسار التدريب والصف والفصل والطبعة والوحدة المختارة.",
      code: "INVALID_TEST_OPTIONS",
    });
    return;
  }
  res.json(createSelfTestOptions(parsed.data));
});

masarRouter.get("/sources", async (req, res) => {
  const grade = typeof req.query.grade === "string" ? req.query.grade : "";
  const category =
    typeof req.query.category === "string" ? req.query.category : "";
  if (
    (grade && !/^(?:[1-9]|1[0-2])$/.test(grade)) ||
    (category && !["jordan", "pisa", "international"].includes(category))
  ) {
    res.status(400).json({ error: "فلتر غير صالح." });
    return;
  }
  try {
    const [sources, coverage, automaticSync] = await Promise.all([
      listSources(grade, category),
      catalogStats(),
      latestSync(),
    ]);
    res.json({ sources, coverage, automaticSync });
  } catch {
    res.status(503).json({
      error: "فهرس المصادر غير متاح حاليًا. لم تُعرض بيانات بديلة غير موثقة.",
      code: "CATALOG_UNAVAILABLE",
    });
  }
});

masarRouter.post("/chat", async (req, res) => {
  const parsed = chatInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error:
        "تحققي من السؤال والنطاق والصور. الحد ١٦ رسالة و٦٠٠٠ حرف لسؤالك وصورتان مجهزتان في المحادثة؛ الصور يجب أن تكون PNG/JPEG صالحة وبالحجم المسموح.",
      code: "INVALID_INPUT",
    });
    return;
  }
  // Do not trust an arbitrary forwarded IP header or save any visitor identifier.
  const requestKey = createHash("sha256")
    .update(req.socket.remoteAddress ?? "unknown")
    .digest("hex");
  const release = acquireRequest(requestKey);
  if (!release) {
    res.status(429).set("Retry-After", "60").json({
      error: "طلبات كثيرة في وقت قصير؛ انتظر قليلًا قبل سؤال جديد.",
      code: "RATE_LIMITED",
    });
    return;
  }
  const controller = new AbortController();
  let finished = false;
  const onClose = () => {
    if (!finished) controller.abort();
  };
  res.on("close", onClose);
  try {
    await consumeDailyAllowance();
    const reply = await answerQuestion(parsed.data, controller.signal);
    if (!controller.signal.aborted && !res.headersSent) {
      finished = true;
      res.json(reply);
    }
  } catch (value) {
    if (!controller.signal.aborted && !res.headersSent) {
      const error = value as Error & { statusCode?: number };
      const isTimeout = error?.name === "TimeoutError";
      finished = true;
      const safeError =
        error?.message?.startsWith("اكتملت حصة") ||
        error?.message?.startsWith("نموذج المساعد")
          ? error.message
          : isTimeout
            ? "استغرق الرد وقتًا أطول من المسموح؛ يمكنك إعادة المحاولة."
            : "تعذر إكمال جواب المساعد. احتفظ بسؤالك وأعد المحاولة.";
      res.status(error.statusCode ?? (isTimeout ? 504 : 502)).json({
        error: safeError,
        code: isTimeout ? "TIMEOUT" : "ASSISTANT_FAILED",
      });
    }
  } finally {
    release();
    res.off("close", onClose);
  }
});

masarRouter.post("/test", async (req, res) => {
  const parsed = selfTestInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "تحقق من الصف والطبعة والوحدة المختارة.",
      code: "INVALID_INPUT",
    });
    return;
  }
  const requestKey = createHash("sha256")
    .update(req.socket.remoteAddress ?? "unknown")
    .digest("hex");
  const release = acquireRequest(requestKey);
  if (!release) {
    res.status(429).set("Retry-After", "60").json({
      error: "طلبات كثيرة في وقت قصير؛ انتظر قليلًا قبل إنشاء اختبار.",
      code: "RATE_LIMITED",
    });
    return;
  }
  try {
    const result = createSelfTest(parsed.data);
    res.json(result);
  } catch (value) {
    const error = value as Error & { statusCode?: number };
    const statusCode = error.statusCode ?? 502;
    const safeMessage = error.message?.startsWith("عدد الأسئلة")
      ? error.message
      : "تعذر تحميل الأسئلة المطابقة؛ لم تُنشأ أسئلة أو خيارات بديلة.";
    res.status(statusCode).json({
      error: safeMessage,
      code: statusCode === 400 ? "INVALID_INPUT" : "TEST_SELECTION_FAILED",
    });
  } finally {
    release();
  }
});
