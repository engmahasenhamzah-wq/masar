import { writeFile } from "node:fs/promises";
const origin = "http://127.0.0.1:3000";
const status = await fetch(`${origin}/api/masar/status`).then(response => response.json());
console.log(JSON.stringify({ live: status.live, model: status.model, webSearchAvailable: status.webSearchAvailable, catalogStats: status.catalogStats }));
if (!status.live) throw new Error("Assistant service is not ready");
const response = await fetch(`${origin}/api/masar/chat`, {
  method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(90000),
  body: JSON.stringify({ messages: [{ role: "user", content: "ابحث في الويب عن صفحة أسئلة PISA 2022 الرسمية من OECD، واذكر اسم الصفحة ورابطها فقط ووصفًا من سطر. لا تنسبها إلى طبعة منهاج أردني ٢٠٢٦." }], grade: "", mode: "explain", search: true }),
});
const body = await response.json();
await writeFile("research/service-evidence/application-web-search.json", JSON.stringify({ status: response.status, ...body }, null, 2) + "\n");
console.log(JSON.stringify({ status: response.status, ...body }));
if (!response.ok || !body.reply || !body.webUsed || !body.sources?.length) throw new Error("Native citations did not reach the application API");
const manifest = await fetch(`${origin}/manus-routes.json`).then(response => response.json());
const catalogue = await fetch(`${origin}/api/masar/sources`).then(response => response.json());
console.log(JSON.stringify({ routeCount: manifest.routes?.length, hasSourcesRoute: manifest.routes?.some(route => route.path === "/sources"), sources: catalogue.sources?.length, coverage: catalogue.coverage, automaticSync: catalogue.automaticSync }));
