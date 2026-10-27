import type { Express } from "express";
import { jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { ENV } from "../_core/env";
import { sourceSyncSettings } from "../../drizzle/schema";
import { database } from "./catalog-store";
import { syncOfficialSources } from "./source-sync";

export function registerSourceSchedule(app: Express) {
  app.post("/api/scheduled/official-sources", async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    try {
      const raw = req.headers.cookie
        ?.split(";")
        .map(part => part.trim())
        .find(part => part.startsWith("app_session_id="))
        ?.slice("app_session_id=".length);
      if (!raw || !ENV.cookieSecret || !ENV.appId || !ENV.oAuthServerUrl) {
        res
          .status(401)
          .json({ error: "Authenticated schedule ticket required" });
        return;
      }
      const token = decodeURIComponent(raw);
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(ENV.cookieSecret),
        { algorithms: ["HS256"] }
      );
      if (
        payload.appId !== ENV.appId ||
        typeof payload.openId !== "string" ||
        !payload.openId.startsWith("cron_") ||
        typeof payload.exp !== "number"
      ) {
        res.status(403).json({ error: "Invalid schedule identity" });
        return;
      }
      const response = await fetch(
        `${ENV.oAuthServerUrl.replace(/\/$/, "")}/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ jwt_token: token, project_id: ENV.appId }),
          signal: AbortSignal.timeout(15000),
        }
      );
      if (!response.ok) {
        res.status(403).json({ error: "Schedule identity unavailable" });
        return;
      }
      const identity = (await response.json()) as {
        taskUid?: string;
        projectId?: string;
        openId?: string;
      };
      if (
        !identity.taskUid ||
        identity.projectId !== ENV.appId ||
        !identity.openId?.startsWith("cron_")
      ) {
        res
          .status(403)
          .json({ error: "Schedule identity does not match project" });
        return;
      }
      const db = await database();
      const settings = (
        await db
          .select()
          .from(sourceSyncSettings)
          .where(eq(sourceSyncSettings.id, "official-sources"))
          .limit(1)
      )[0];
      if (settings?.taskUid !== identity.taskUid) {
        res.status(403).json({
          error: "Schedule is not registered for this source catalogue",
        });
        return;
      }
      const result = await syncOfficialSources({
        triggerKind: "authenticated-schedule",
        maxIndex: 6,
        discover: true,
      });
      res.json({ ok: true, ...result });
    } catch {
      res.status(500).json({
        error:
          "Source synchronization could not complete; previous catalogue retained",
      });
    }
  });
}
