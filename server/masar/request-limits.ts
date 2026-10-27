import { eq } from "drizzle-orm";
import { assistantUsageDays } from "../../drizzle/schema";
import { database } from "./catalog-store";

export const DAILY_LIMIT = 100;
const recent = new Map<string, number[]>();
let active = 0;
export function acquireRequest(key: string) {
  const now = Date.now();
  const calls = (recent.get(key) ?? []).filter(
    time => now - time < 10 * 60 * 1000
  );
  if (calls.length >= 8 || active >= 4) return null;
  calls.push(now);
  recent.set(key, calls);
  active++;
  if (recent.size > 1500)
    for (const [k, times] of recent)
      if (times.every(time => now - time > 10 * 60 * 1000)) recent.delete(k);
  let released = false;
  return () => {
    if (!released) {
      active--;
      released = true;
    }
  };
}

export async function consumeDailyAllowance() {
  const db = await database();
  const day = new Date().toISOString().slice(0, 10);
  return db.transaction(async tx => {
    await tx
      .insert(assistantUsageDays)
      .values({ day, calls: 0 })
      .onDuplicateKeyUpdate({ set: { day } });
    const row = (
      await tx
        .select()
        .from(assistantUsageDays)
        .where(eq(assistantUsageDays.day, day))
        .for("update")
        .limit(1)
    )[0];
    if (!row || row.calls >= DAILY_LIMIT)
      throw Object.assign(
        new Error(
          "اكتملت حصة المساعد اليومية لهذه النسخة؛ يعود التوفر في اليوم التالي بتوقيت UTC."
        ),
        { statusCode: 429 }
      );
    await tx
      .update(assistantUsageDays)
      .set({ calls: row.calls + 1 })
      .where(eq(assistantUsageDays.day, day));
  });
}
