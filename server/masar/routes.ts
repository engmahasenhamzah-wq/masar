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

const chatInput = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string().trim().min(1).max(6000),
        })
      )
      .min(1)
      .max(16),
    grade: z
      .string()
      .max(2)
      .default("")
      .refine(value => value === "" || /^(?:[1-9]|1[0-2])$/.test(value)),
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
      ) <= 28000,
    "Conversation too long"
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
      catalogStats: stats,
      automaticSync,
      limits: { messages: 16, inputCharacters: 6000, dailyCalls: DAILY_LIMIT },
      notice:
        "المحادثات لا تُحفظ في تطبيق مسار، لكن السؤال يُرسل لخدمة AI من الخادم. لا تكتب بيانات شخصية. التحديث المجدول المستمر يحتاج نشرًا وتسجيلًا ناجحًا.",
    });
  } catch {
    res.status(503).json({
      error: "تجري تهيئة خدمات مسار أو فهرس المصادر. جرّب لاحقًا.",
      code: "SERVICE_NOT_READY",
    });
  }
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
        "تحقق من السؤال والصف وطول المحادثة. الحد ١٦ رسالة و٦٠٠٠ حرف لكل رسالة.",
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
