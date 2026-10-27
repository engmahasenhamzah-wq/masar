import "dotenv/config";
import { syncOfficialSources } from "../server/masar/source-sync";
const maxIndex = Math.min(100, Number(process.argv.find(value => value.startsWith("--max-index="))?.split("=")[1] ?? 40));
console.log(`Starting authorized source import; indexing at most ${maxIndex} sources; no users or conversations are created.`);
syncOfficialSources({ triggerKind: "initial-task", maxIndex, discover: !process.argv.includes("--no-discovery") })
  .then(result => { console.log(JSON.stringify(result)); process.exit(0); })
  .catch(() => { console.error("Source import failed; previous catalogue retained. Inspect service readiness and source availability."); process.exit(1); });
