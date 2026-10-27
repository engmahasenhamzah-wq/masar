import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.MANUS_API_URL ?? process.env.BUILT_IN_FORGE_API_URL;
const key = process.env.MANUS_API_KEY ?? process.env.BUILT_IN_FORGE_API_KEY;
if (!base || !key) throw new Error('Project LLM service is unavailable');
console.log('Testing one native web-search request with the live catalog model gpt-6.1-sol…');
const start = Date.now();
const response = await fetch(`${base.replace(/\/$/, '')}/v1/chat/completions`, {
  method: 'POST',
  headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
  signal: AbortSignal.timeout(90000),
  body: JSON.stringify({
    model: 'gpt-6.1-sol',
    reasoning: { effort: 'low' },
    max_completion_tokens: 1600,
    tools: [{ type: 'web_search' }],
    messages: [
      { role: 'system', content: 'أنت مساعد رياضي دقيق. استخدم أداة بحث الويب الأصلية المطلوبة. أجب باللغة العربية مع روابط المصادر التي أعادتها أداة البحث فقط، وصرّح إن لم تعمل الأداة. لا تستبدل البحث بذاكرة النموذج.' },
      { role: 'user', content: 'ابحث في الويب عن صفحة رسمية عامة من OECD فيها أسئلة رياضيات PISA منشورة، وأعطني اسم الصفحة والرابط الفعلي فقط مع وصف من سطر واحد. لا حاجة لنسخ أسئلة.' },
    ],
  }),
});
const result = await response.json().catch(() => ({}));
await mkdir('research/service-evidence', { recursive: true });
await writeFile('research/service-evidence/native-web-search.json', JSON.stringify({ status: response.status, elapsedMs: Date.now() - start, result }, null, 2) + '\n');
console.log(JSON.stringify({ status: response.status, elapsedMs: Date.now() - start, result }));
if (!response.ok || result.error) process.exitCode = 1;
