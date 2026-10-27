import { useState } from "react";
import { BookOpenCheck, CircleHelp, Save } from "lucide-react";
import type { CurriculumEntry, QuestionCategory } from "@/lib/masar";
import { questionCategoryLabels } from "@/contexts/MasarContext";

const optionIds = ["a", "b", "c", "d"];
const categoryOptions: QuestionCategory[] = [
  "general",
  "international",
  "pisa",
  "jordan",
];

export function QuestionEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial?: CurriculumEntry | null;
  onSave: (
    entry: Omit<CurriculumEntry, "id" | "createdAt">,
    id?: string
  ) => void;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState<QuestionCategory>(
    initial?.category ?? "general"
  );
  const [grade, setGrade] = useState(initial?.grade ?? "");
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [lesson, setLesson] = useState(initial?.lesson ?? "");
  const [difficulty, setDifficulty] = useState(initial?.difficulty ?? "متوسط");
  const [skill, setSkill] = useState(initial?.skill ?? "");
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [choices, setChoices] = useState(
    initial?.choices.map(choice => choice.label) ?? ["", "", "", ""]
  );
  const [correctIds, setCorrectIds] = useState(initial?.correctIds ?? []);
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [sourceName, setSourceName] = useState(initial?.sourceName ?? "");
  const [sourceReference, setSourceReference] = useState(
    initial?.sourceReference ?? ""
  );
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState("");
  const requiresSource = category !== "general";
  const invalidateReview = () => setReviewed(false);
  const toggleCorrect = (id: string) => {
    invalidateReview();
    setCorrectIds(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !prompt.trim() ||
      choices.some(choice => !choice.trim()) ||
      correctIds.length === 0 ||
      !skill.trim()
    ) {
      setError(
        "أكمل نص السؤال والمهارة والخيارات الأربعة وحدد إجابة صحيحة واحدة على الأقل."
      );
      return;
    }
    if (
      requiresSource &&
      (!sourceName.trim() || !sourceReference.trim() || !reviewed)
    ) {
      setError(
        "أدخل اسم المصدر وتفاصيله وأكد مراجعة السؤال وإسناده بعد آخر تعديل قبل نسبته إلى هذا المسار."
      );
      return;
    }
    if (
      category === "jordan" &&
      (!grade.trim() || !unit.trim() || !lesson.trim())
    ) {
      setError("حدد الصف والوحدة والدرس لتنظيم محتوى المنهاج الأردني.");
      return;
    }
    onSave(
      {
        category,
        grade: grade.trim(),
        unit: unit.trim(),
        lesson: lesson.trim(),
        difficulty,
        skill: skill.trim(),
        prompt: prompt.trim(),
        choices: choices.map((label, index) => ({
          id: optionIds[index],
          label: label.trim(),
        })),
        correctIds,
        multiple: correctIds.length > 1,
        explanation: explanation.trim(),
        sourceName: requiresSource
          ? sourceName.trim()
          : "سؤال عام من إنشاء المعلم",
        sourceReference: requiresSource
          ? sourceReference.trim()
          : "محتوى عام؛ غير منسوب إلى منهج أو اختبار دولي.",
        sourceReviewed: !requiresSource || reviewed,
        published: false,
      },
      initial?.id
    );
  };

  return (
    <form className="surface-card" onSubmit={submit}>
      <div className="learning-meta">
        <span className="track-icon">
          <BookOpenCheck size={20} />
        </span>
        <span className="tag">{initial ? "تحديث سؤال" : "إضافة سؤال"}</span>
        <span className="tag is-sand">مسودة حتى النشر</span>
      </div>
      <h2 style={{ margin: ".8rem 0 .25rem" }}>
        {initial ? "تعديل محتوى السؤال" : "أنشئ سؤالًا جديدًا"}
      </h2>
      <p className="form-help" style={{ marginBottom: "1rem" }}>
        السؤال المنهجي يحتاج مصدرًا محددًا ومراجعة حديثة. تتطلب كل عملية تعديل
        تأكيد الإسناد مجددًا.
      </p>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="question-category">المسار</label>
          <select
            id="question-category"
            value={category}
            onChange={event => {
              setCategory(event.target.value as QuestionCategory);
              invalidateReview();
            }}
          >
            {categoryOptions.map(item => (
              <option value={item} key={item}>
                {questionCategoryLabels[item]}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="question-grade">الصف</label>
          <input
            id="question-grade"
            value={grade}
            onChange={event => {
              setGrade(event.target.value);
              invalidateReview();
            }}
            placeholder="يُحدَّد من المعلم"
            required={category === "jordan"}
          />
        </div>
        <div className="form-field">
          <label htmlFor="question-unit">الوحدة</label>
          <input
            id="question-unit"
            value={unit}
            onChange={event => {
              setUnit(event.target.value);
              invalidateReview();
            }}
            placeholder="اسم الوحدة"
            required={category === "jordan"}
          />
        </div>
        <div className="form-field">
          <label htmlFor="question-lesson">الدرس</label>
          <input
            id="question-lesson"
            value={lesson}
            onChange={event => {
              setLesson(event.target.value);
              invalidateReview();
            }}
            placeholder="اسم الدرس"
            required={category === "jordan"}
          />
        </div>
        <div className="form-field">
          <label htmlFor="question-difficulty">مستوى الصعوبة</label>
          <select
            id="question-difficulty"
            value={difficulty}
            onChange={event => setDifficulty(event.target.value)}
          >
            <option>سهل</option>
            <option>متوسط</option>
            <option>متقدم</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="question-skill">المهارة</label>
          <input
            id="question-skill"
            value={skill}
            onChange={event => {
              setSkill(event.target.value);
              invalidateReview();
            }}
            placeholder="مثل: التفكير العددي"
            required
          />
        </div>
        <div className="form-field full">
          <label htmlFor="question-prompt">نص السؤال</label>
          <textarea
            id="question-prompt"
            value={prompt}
            onChange={event => {
              setPrompt(event.target.value);
              invalidateReview();
            }}
            placeholder="أدخل السؤال بعد التحقق من مصدره"
            required
          />
        </div>
        {choices.map((choice, index) => (
          <div className="form-field" key={optionIds[index]}>
            <label htmlFor={`question-choice-${index}`}>
              الخيار {index + 1}
            </label>
            <input
              id={`question-choice-${index}`}
              value={choice}
              onChange={event => {
                setChoices(current =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item
                  )
                );
                invalidateReview();
              }}
              required
            />
            <label className="option-check">
              <input
                type="checkbox"
                checked={correctIds.includes(optionIds[index])}
                onChange={() => toggleCorrect(optionIds[index])}
              />{" "}
              إجابة صحيحة
            </label>
          </div>
        ))}
        <div className="form-field full">
          <label htmlFor="question-explanation">شرح الحل (اختياري)</label>
          <textarea
            id="question-explanation"
            value={explanation}
            onChange={event => {
              setExplanation(event.target.value);
              invalidateReview();
            }}
            placeholder="أضف خطوات مختصرة عند توفرها"
          />
        </div>
        {requiresSource && (
          <>
            <div className="form-field">
              <label htmlFor="question-source">اسم المصدر</label>
              <input
                id="question-source"
                value={sourceName}
                onChange={event => {
                  setSourceName(event.target.value);
                  invalidateReview();
                }}
                placeholder="اسم الكتاب أو الجهة"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="question-reference">تفاصيل المرجع</label>
              <input
                id="question-reference"
                value={sourceReference}
                onChange={event => {
                  setSourceReference(event.target.value);
                  invalidateReview();
                }}
                placeholder="الوحدة أو الصفحة أو رابط المصدر"
                required
              />
            </div>
            <div className="form-field full">
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={reviewed}
                  onChange={event => setReviewed(event.target.checked)}
                />
                <span>
                  أؤكد أن السؤال وإجاباته ومصدره قد روجعت بعد آخر تعديل قبل
                  نسبتها إلى هذا المسار.
                </span>
              </label>
            </div>
          </>
        )}
        {error && (
          <div className="form-field full">
            <div className="error-message" role="alert">
              {error}
            </div>
          </div>
        )}
        <div className="form-field full">
          <div className="inline-notice">
            <CircleHelp size={17} />
            <p>
              حفظ السؤال محلي لهذه الجلسة فقط. الإضافة الدائمة تحتاج قاعدة
              بيانات وصلاحيات معلم على الخادم.
            </p>
          </div>
        </div>
        <div
          className="form-field full"
          style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}
        >
          <button type="submit" className="btn btn-primary">
            <Save size={17} /> {initial ? "حفظ التعديل" : "إضافة المسودة"}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
          >
            إلغاء
          </button>
        </div>
      </div>
    </form>
  );
}
