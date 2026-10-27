# مصادر تحقق خدمة مساعد مسار

فهرس خدمة WebDev الحي في 28 أكتوبر 2026 يعرض gpt-6.1-sol مع capabilities.builtin_tools.web_search.enabled=true وtype=web_search. اختبار POST /v1/chat/completions مع tools:[{type:"web_search"}] نجح HTTP 200، وأعاد metadata.annotations من النوع url_citation للرابط https://pisa2022-questions.oecd.org/. دليل الاستجابة في native-web-search.json.

فتحت صفحة OECD نفسها وتحققت قائمة وحدات رياضيات PISA 2022 الرسمية، منها CarPurchase وDVDSales وMovingTruck وSolarSystem وTriangularPattern وPoints وSpinners وForestedAreas، وروابط لغات English/French/Spanish. لا يعني هذا صفحة بنك عربي أو أن كل الأسئلة أصبحت محليًا تفاعلية. المصدر: https://pisa2022-questions.oecd.org/

وثائق Manus العامة تشرح خدمات LLM والذكاء الاصطناعي، لكن نموذجها المنشور وتفاصيل الأسعار قد تختلف عن الفهرس الحي، لذلك اختير النموذج من الفهرس الحقيقي. المرجع: https://manus.im/docs/website-builder/ai-capabilities

فهرس OpenAI-compatible الحي يصف GPT-6.1 Sol بأنه أعلى في الاستدلال والدقة واتباع التعليمات، ويدعم reasoning.effort:low,medium,high,xhigh,max. يستخدم max_completion_tokens. لا يدعم temperature أو top_p. السعر الحالي input USD2/output USD10 لكل مليون توكن. لا تُعرض أو تُحفظ مفاتيح خدمة في هذه الملاحظة.
