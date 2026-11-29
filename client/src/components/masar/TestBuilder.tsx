import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Clock3, Plus, Trash2 } from "lucide-react";
import { useMasar } from "@/contexts/MasarContext";

export default function TestBuilder() {
  const {
    entries,
    practiceTests,
    addPracticeTest,
    removePracticeTest,
    startQuiz,
  } = useMasar();
  const [, navigate] = useLocation();
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<"practice" | "timed">("practice");
  const [minutes, setMinutes] = useState(5);
  const [grade, setGrade] = useState("");
  const [unit, setUnit] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [skill, setSkill] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const published = entries.filter(entry => entry.published);
  const eligible = useMemo(
    () =>
      published.filter(
        entry =>
          (!grade || entry.grade === grade) &&
          (!unit || entry.unit === unit) &&
          (!difficulty || entry.difficulty === difficulty) &&
          (!skill || entry.skill === skill)
      ),
    [entries, grade, unit, difficulty, skill]
  );
  const resetSelection = () => setSelectedIds([]);

  const create = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ids = selectedIds.filter(id =>
      eligible.some(entry => entry.id === id)
    );
    if (!title.trim() || ids.length === 0) {
      setError("أدخل اسم الاختبار واختر سؤالًا منشورًا واحدًا على الأقل.");
      return;
    }
    if (
      mode === "timed" &&
      (!Number.isFinite(minutes) || minutes < 1 || minutes > 120)
    ) {
      setError("حدد مدة بين دقيقة و120 دقيقة.");
      return;
    }
    addPracticeTest({
      title: title.trim(),
      mode,
      duration: minutes * 60,
      questionIds: ids,
      grade,
      unit,
      difficulty,
      skill,
    });
    setTitle("");
    setSelectedIds([]);
    setError("");
  };

  return (
    <section className="surface-card">
      <h2>أنشئ اختبارًا من بنك الأسئلة</h2>
      <p className="form-help" style={{ marginBottom: "1rem" }}>
        اختر أسئلة منشورة من المعلم. الاختبار محلي لهذه الجلسة، ويظهر في صفحة
        التدريب.
      </p>
      <form className="form-grid" onSubmit={create}>
        <div className="form-field full">
          <label htmlFor="test-title">اسم الاختبار</label>
          <input
            id="test-title"
            value={title}
            onChange={event => setTitle(event.target.value)}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="test-grade">الصف</label>
          <select
            id="test-grade"
            value={grade}
            onChange={event => {
              setGrade(event.target.value);
              resetSelection();
            }}
          >
            <option value="">كل الصفوف</option>
            {[
              ...new Set(published.map(item => item.grade).filter(Boolean)),
            ].map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="test-unit">الوحدة</label>
          <select
            id="test-unit"
            value={unit}
            onChange={event => {
              setUnit(event.target.value);
              resetSelection();
            }}
          >
            <option value="">كل الوحدات</option>
            {[...new Set(published.map(item => item.unit).filter(Boolean))].map(
              value => (
                <option key={value}>{value}</option>
              )
            )}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="test-difficulty">الصعوبة</label>
          <select
            id="test-difficulty"
            value={difficulty}
            onChange={event => {
              setDifficulty(event.target.value);
              resetSelection();
            }}
          >
            <option value="">كل المستويات</option>
            <option>سهل</option>
            <option>متوسط</option>
            <option>متقدم</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="test-skill">المهارة</label>
          <select
            id="test-skill"
            value={skill}
            onChange={event => {
              setSkill(event.target.value);
              resetSelection();
            }}
          >
            <option value="">كل المهارات</option>
            {[
              ...new Set(published.map(item => item.skill).filter(Boolean)),
            ].map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="test-mode">نوع الاختبار</label>
          <select
            id="test-mode"
            value={mode}
            onChange={event =>
              setMode(event.target.value as "practice" | "timed")
            }
          >
            <option value="practice">تدريب دون مؤقت</option>
            <option value="timed">اختبار مؤقت</option>
          </select>
        </div>
        {mode === "timed" && (
          <div className="form-field">
            <label htmlFor="test-minutes">المدة بالدقائق</label>
            <input
              id="test-minutes"
              type="number"
              min={1}
              max={120}
              value={minutes}
              onChange={event => setMinutes(Number(event.target.value))}
              required
            />
          </div>
        )}
        <div className="form-field full">
          <fieldset
            style={{
              border: "1px solid var(--line)",
              borderRadius: ".8rem",
              padding: ".8rem",
            }}
          >
            <legend className="field-label">اختر أسئلة الاختبار</legend>
            {eligible.length ? (
              <div className="card-stack">
                {eligible.map(entry => (
                  <label className="checkbox-line" key={entry.id}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(entry.id)}
                      onChange={event =>
                        setSelectedIds(current =>
                          event.target.checked
                            ? [...current, entry.id]
                            : current.filter(id => id !== entry.id)
                        )
                      }
                    />
                    <span>
                      {entry.prompt}
                      <span className="form-help" style={{ display: "block" }}>
                        {entry.sourceName} · {entry.skill}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="form-help">
                لا توجد أسئلة منشورة تطابق الفلاتر. أضف سؤالًا وانشره من قسم
                الصفوف والأسئلة.
              </p>
            )}
          </fieldset>
        </div>
        {error && (
          <div
            className="error-message"
            role="alert"
            style={{ gridColumn: "1 / -1" }}
          >
            {error}
          </div>
        )}
        <div className="form-field full">
          <button type="submit" className="btn btn-primary">
            <Plus size={16} /> إضافة الاختبار للمعاينة
          </button>
        </div>
      </form>
      {practiceTests.length > 0 && (
        <div className="data-list" style={{ marginTop: "1rem" }}>
          {practiceTests.map(test => {
            const questions = test.questionIds
              .map(id => published.find(entry => entry.id === id))
              .filter((entry): entry is (typeof entries)[number] =>
                Boolean(entry)
              );
            const intact = questions.length === test.questionIds.length;
            return (
              <article className="data-row" key={test.id}>
                <div>
                  <h3>{test.title}</h3>
                  <p>
                    {test.questionIds.length} أسئلة ·{" "}
                    {test.mode === "timed"
                      ? `${test.duration / 60} دقائق`
                      : "دون مؤقت"}
                  </p>
                  <div className="learning-meta">
                    <span className="tag is-sand">اختبار محلي</span>
                    {test.grade && <span className="tag">{test.grade}</span>}
                    {test.unit && <span className="tag">{test.unit}</span>}
                  </div>
                  {!intact && (
                    <p className="form-help">
                      أُخفي أو حُذف سؤال مرتبط؛ أنشئ نسخة جديدة من الأسئلة
                      المنشورة.
                    </p>
                  )}
                </div>
                <div className="data-row-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-small"
                    disabled={!intact}
                    onClick={() => {
                      startQuiz(test.mode, questions, test.duration);
                      navigate("/quiz");
                    }}
                  >
                    <Clock3 size={15} /> معاينة الحل
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-small"
                    onClick={() => removePracticeTest(test.id)}
                  >
                    <Trash2 size={15} /> حذف
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
