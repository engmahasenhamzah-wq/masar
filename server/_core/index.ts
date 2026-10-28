import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { masarRouter } from "../masar/routes";
import { registerSourceSchedule } from "../masar/scheduled-sync";

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.use("/api/masar/chat", express.json({ limit: "4500kb" }));
  app.use(express.json({ limit: "128kb" }));
  app.use(express.urlencoded({ limit: "128kb", extended: true }));
  app.use(
    (
      error: { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (error.type === "entity.too.large") {
        res
          .status(413)
          .json({
            error:
              "حجم الطلب كبير؛ أرسلي صورتين كحد أقصى بحجم أقل من ١٫٥ ميغابايت للصورة بعد التجهيز.",
            code: "IMAGE_TOO_LARGE",
          });
        return;
      }
      if (error.type === "entity.parse.failed") {
        res
          .status(400)
          .json({ error: "صيغة الطلب غير مفهومة.", code: "INVALID_JSON" });
        return;
      }
      next(error);
    }
  );
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/masar", masarRouter);
  registerSourceSchedule(app);
  app.get("/api/platform/config.js", (_req, res) => {
    res
      .set("Cache-Control", "no-store")
      .type("application/javascript")
      .send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid PORT");
  server.on("error", error => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () =>
    console.log(`Server listening on port ${port}`)
  );
}

startServer().catch(error => {
  console.error(error);
  process.exit(1);
});
