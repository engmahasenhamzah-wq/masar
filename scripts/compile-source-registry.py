"""Compile verified research metadata; never infer a PDF edition from its directory name."""
import json
import re
from pathlib import Path
from urllib.parse import urlparse

root = Path(__file__).resolve().parents[1]
research = root / 'research/jordan-math-2026'
paths = [research / f'grade-{g}.json' for g in range(1, 13)] + [research / f'{kind}-models.json' for kind in ['moe', 'pisa', 'timss']]
records = []
for path in paths:
    data = json.loads(path.read_text())
    grade = path.stem.removeprefix('grade-') if path.stem.startswith('grade-') else ''
    category = 'pisa' if path.stem == 'pisa-models' else 'international' if path.stem == 'timss-models' else 'jordan'
    for source in data['sources']:
        url = source['url']
        if urlparse(url).scheme != 'https':
            raise ValueError(f'Non-HTTPS official metadata: {url}')
        original_year = source.get('editionYear', 'غير متحقق')
        note = source.get('verificationNote', '')
        evidence = source.get('editionEvidence', '')
        pdf = bool(re.search(r'\.pdf(?:$|[?#])', url, re.I))
        first_year = re.search(r'\b(?:19|20)\d{2}\b', original_year)
        year = first_year.group() if first_year else 'غير متحقق'
        if year == '2026':
            internal_proof = bool(re.search(r'بيانات (?:النشر|الفهرسة|الكتاب)|صفحة (?:بيانات|العنوان)|الطبعة الثانية.*2026', evidence))
            unavailable = bool(re.search(r'تعذر|تعذّر|لم [^\.؛]{0,70}(?:تتحقق|تُعاين|تعاين|تراجع|أنس|أتحقق|تُستخرج)|غير متحقق|وفق سجل|بحسب سجل|حسب سجل|الوزارة|سجل الوزارة|سجل الكتي', original_year))
            if not pdf or not internal_proof or unavailable or re.search(r'تعذر|تعذّر|لم.{0,50}صفحة|تعارض|تخالف|يخالف|غير محسوم|لم يمكن', note):
                year = '2026 (سجل/ملف غير مطابق أو غير متحقق)'
        if category != 'jordan':
            year = f'{year} (دورة/وثيقة)' if year != 'غير متحقق' else year
        if re.search(r'غير متحقق|غير متحققة|قيد الإنجاز|غير منشور', original_year) and year != '2026 (سجل/ملف غير مطابق أو غير متحقق)':
            year = 'غير متحقق'
        rights = ' روابط مرجعية فقط؛ أدوات TIMSS تتطلب إذن IEA قبل إدماج نصوصها.' if category == 'international' else ''
        records.append({
            'title': source['title'][:490], 'url': url, 'publisher': source['publisher'][:195],
            'category': category, 'grade': grade, 'semester': source.get('semester', '')[:95],
            'documentKind': source['documentKind'][:155], 'editionYear': year[:40],
            'editionEvidence': evidence,
            'verificationNote': note + f' بيان الطبعة الأصلي: {original_year}. سجل الحصر: {path.name} بتاريخ {data.get("asOf", "2026-10-28")}.' + rights,
        })
out = root / 'server/masar/source-manifest.json'
out.write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'researchRecords': len(records), 'distinctUrls': len(set(r['url'] for r in records)), 'verified2026Files': sum(r['editionYear'] == '2026' for r in records), 'output': str(out)}, ensure_ascii=False))
