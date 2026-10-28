# مرجع التكامل الرياضي مع GeoGebra

تحققت من توثيق GeoGebra الرسمي بتاريخ 28 أكتوبر 2026 لاستخدامه في مكون تمثيل اختياري داخل مساعد مسار.

- تضمين Apps: https://geogebra.github.io/docs/reference/en/GeoGebra_Apps_Embedding/ — تتطلب صفحة HTML إضافة `https://www.geogebra.org/apps/deployggb.js`، وحاوية، ثم `GGBApplet` بخيار `appName: "graphing"` و`inject()`؛ يدعم التطبيق `appletOnLoad` و`language`.
- معاملات التطبيق: https://geogebra.github.io/docs/reference/en/GeoGebra_App_Parameters/ — يوضح المعاملات المدعومة مثل `showAlgebraInput` و`showToolBar` و`enableRightClick` و`enableFileFeatures` و`language` و`disableJavaScript`.
- واجهة الرسم البرمجية: https://geogebra.github.io/docs/reference/en/GeoGebra_Apps_API/ — توفر `evalCommand()` لتطبيق أوامر GeoGebra بعد تحميل التطبيق؛ أسماء الأوامر التي تُمرر له يجب أن تكون باللغة الإنجليزية. لا يُرسل أمر إلى التطبيق إلا بعد تحقق من أنه رسم/معادلة آمنة، ولا يُسمح بتمرير أوامر المستخدم الحرة.

التصميم: لا يحمل التطبيق ولا يرسل البيانات إلى خدمة خارجية حتى يختار الطالب «مثّل في GeoGebra». تُستخرج معادلة محدودة وآمنة من سؤال المساعد وتُعرض للمستخدم قبل التحميل؛ إذا تعذر استخراج تمثيل واضح، تظل أداة GeoGebra غير متاحة لذلك الجواب، بدل صناعة صيغة غير موثقة. التضمين خارجي ويتطلب اتصال الإنترنت وسياسة المحتوى المناسبة.
