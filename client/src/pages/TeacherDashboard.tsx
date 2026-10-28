import { useState, type FormEvent } from "react";
import {
  CalendarClock,
  Check,
  ClipboardCheck,
  FileQuestion,
  GraduationCap,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar, type TestQuestion } from "@/contexts/MasarContext";
import { grade10UnitsForSemester } from "@/lib/grade10-curriculum";
import type { Choice } from "@/lib/masar";

type DraftQuestion = {
  id: string;
  prompt: string;
  choices: Choice[];
  correctIds: string[];
  multiple: boolean;
  explanation: string;
};

function newQuestion(): DraftQuestion {
  return {
    id: `teacher-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    prompt: "",
    choices: [
      { id: "a", label: "" },
      { id: "b", label: "" },
      { id: "c", label: "" },
      { id: "d", label: "" },
    ],
    correctIds: ["a"],
    multiple: false,
    explanation: "",
  };
}

const gradeOptions = Array.from({ length: 12 }, (_, index) =>
  String(index + 1)
);

export default function TeacherDashboard() {
  const { assignments, addAssignment, removeAssignment } = useMasar();
  const [type, setType] = useState<"homework" | "test">("homework");
  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState("10");
  const [semester, setSemester] = useState<"1" | "2">("1");
  const [unit, setUnit] = useState("المعادلات");
  const [instructions, setInstructions] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [duration, setDuration] = useState(20);
  const [questions, setQuestions] = useState<DraftQuestion[]>([newQuestion()]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const updateQuestion = (id: string, patch: Partial<DraftQuestion>) => {
    setQuestions(current =>
      current.map(question =>
        question.id === id ? { ...question, ...patch } : question
      )
    );
  };

  const chooseCorrect = (question: DraftQuestion, choiceId: string) => {
    const correctIds = question.multiple
      ? question.correctIds.includes(choiceId)
        ? question.correctIds.filter(id => id !== choiceId)
        : [...question.correctIds, choiceId]
      : [choiceId];
    updateQuestion(question.id, { correctIds });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!title.trim() || !unit.trim() || !instructions.trim()) {
      setError("أكملي عنوان الواجب أو الاختبار والوحدة والتعليمات.");
      return;
    }
    if (
      type === "test" &&
      questions.some(
        question =>
          !question.prompt.trim() ||
          question.choices.some(choice => !choice.label.trim()) ||
          !question.correctIds.length ||
          (question.multiple
            ? question.correctIds.length < 2
            : question.correctIds.length !== 1)
      )
    ) {
      setError(
        "أكملي نص كل سؤال وخياراته، وحددي إجابة صحيحة واحدة أو أكثر حسب إعداد السؤال."
      );
      return;
    }
    const testQuestions: TestQuestion[] =
      type === "test"
        ? questions.map(question => ({
            id: question.id,
            category: "general",
            prompt: question.prompt.trim(),
            choices: question.choices.map(choice => ({
              ...choice,
              label: choice.label.trim(),
            })),
            correctIds: question.correctIds,
            multiple: question.multiple,
            explanation: question.explanation.trim(),
            skill: unit.trim(),
            unit: unit.trim(),
          }))
        : [];
    addAssignment({
      type,
      title: title.trim(),
      grade,
      unit: unit.trim(),
      instructions: instructions.trim(),
      dueAt,
      duration: type === "test" ? duration : 0,
      ...(type === "test" ? { questions: testQuestions } : {}),
    });
    setTitle("");
    setInstructions("");
    setDueAt("");
    setQuestions([newQuestion()]);
    setError("");
    setNotice(
      "أُضيف التكليف والأسئلة إلى هذه الجلسة للمعاينة؛ لم يُرسل إلى طالب أو يُحفظ على الخادم."
    );
  };

  return (
    <SiteFrame active="home">
      <div className="page-container">
        <PageHeading
          eyebrow="بوابة المعلم"
          title="إعداد واجب أو اختبار"
          description="مساحة مخصصة للتكليفات فقط. مصادر المنهج الأساسية يديرها النظام تلقائيًا؛ لا تتطلب إدخال المعلم أو اعتماده."
          aside={
            <span className="tag is-sand">
              <ShieldAlert size={15} aria-hidden="true" /> واجهة معاينة
            </span>
          }
        />
        <div className="inline-notice" style={{ marginBottom: "1rem" }}>
          <GraduationCap size={18} aria-hidden="true" />
          <p>
            <strong>حدود هذه النسخة:</strong> تُحفظ التكليفات والأسئلة في ذاكرة
            الجلسة الحالية فقط. الإرسال الحقيقي يتطلب دخول معلم موثقًا وصلاحيات
            تربط التكليف بصف وطلاب.
          </p>
        </div>

        <section className="form-card" aria-labelledby="teacher-work-title">
          <h2 id="teacher-work-title" className="auth-title">
            تكليف جديد
          </h2>
          <div
            className="segmented-control"
            role="group"
            aria-label="نوع التكليف"
          >
            <button
              type="button"
              aria-pressed={type === "homework"}
              onClick={() => setType("homework")}
            >
              واجب
            </button>
            <button
              type="button"
              aria-pressed={type === "test"}
              onClick={() => setType("test")}
            >
              اختبار
            </button>
          </div>
          <form
            className="form-grid"
            style={{ marginTop: "1rem" }}
            onSubmit={submit}
          >
            <div className="form-field full">
              <label htmlFor="assignment-title">
                عنوان {type === "test" ? "الاختبار" : "الواجب"}
              </label>
              <input
                id="assignment-title"
                value={title}
                onChange={event => setTitle(event.target.value)}
                maxLength={100}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="assignment-grade">الصف</label>
              <select
                id="assignment-grade"
                value={grade}
                onChange={event => setGrade(event.target.value)}
              >
                {gradeOptions.map(value => (
                  <option key={value} value={value}>
                    الصف {value}
                  </option>
                ))}
              </select>
            </div>
            {grade === "10" ? (
              <>
                <div className="form-field">
                  <label htmlFor="assignment-semester">الفصل</label>
                  <select
                    id="assignment-semester"
                    value={semester}
                    onChange={event => {
                      setSemester(event.target.value as "1" | "2");
                      setUnit("");
                    }}
                  >
                    <option value="1">الفصل الأول</option>
                    <option value="2">الفصل الثاني</option>
                  </select>
                </div>
                <div className="form-field full">
                  <label htmlFor="assignment-unit">الوحدة</label>
                  <select
                    id="assignment-unit"
                    value={unit}
                    onChange={event => setUnit(event.target.value)}
                    required
                  >
                    <option value="">اختاري وحدة موثقة</option>
                    {grade10UnitsForSemester(semester).map(item => (
                      <option key={item.id} value={item.name}>
                        الوحدة {item.number}: {item.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <div className="form-field">
                <label htmlFor="assignment-unit">الوحدة</label>
                <input
                  id="assignment-unit"
                  value={unit}
                  onChange={event => setUnit(event.target.value)}
                  placeholder="اكتبي اسم الوحدة"
                  maxLength={120}
                  required
                />
              </div>
            )}
            <div className="form-field">
              <label htmlFor="assignment-due">موعد التسليم (اختياري)</label>
              <input
                id="assignment-due"
                type="date"
                value={dueAt}
                onChange={event => setDueAt(event.target.value)}
              />
            </div>
            {type === "test" && (
              <div className="form-field">
                <label htmlFor="assignment-duration">
                  مدة الاختبار بالدقائق
                </label>
                <input
                  id="assignment-duration"
                  type="number"
                  min={1}
                  max={180}
                  value={duration}
                  onChange={event => setDuration(Number(event.target.value))}
                />
              </div>
            )}
            <div className="form-field full">
              <label htmlFor="assignment-instructions">تعليمات للطلاب</label>
              <textarea
                id="assignment-instructions"
                value={instructions}
                onChange={event => setInstructions(event.target.value)}
                maxLength={1200}
                required
              />
            </div>

            {type === "test" && (
              <fieldset className="teacher-questions full">
                <legend>أسئلة الاختبار</legend>
                <p className="form-help">
                  تُعدّ الأسئلة يدويًا لهذا التكليف فقط؛ لا تُنسب إلى مصدر منهجي
                  أو نموذج منشور.
                </p>
                {questions.map((question, index) => (
                  <article className="teacher-question-card" key={question.id}>
                    <div className="teacher-question-heading">
                      <strong>السؤال {index + 1}</strong>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`حذف السؤال ${index + 1}`}
                          onClick={() =>
                            setQuestions(current =>
                              current.filter(item => item.id !== question.id)
                            )
                          }
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                    <label
                      className="form-field full"
                      htmlFor={`${question.id}-prompt`}
                    >
                      نص السؤال
                      <textarea
                        id={`${question.id}-prompt`}
                        value={question.prompt}
                        onChange={event =>
                          updateQuestion(question.id, {
                            prompt: event.target.value,
                          })
                        }
                        maxLength={500}
                        required
                      />
                    </label>
                    <div className="teacher-choice-grid">
                      {question.choices.map((choice, choiceIndex) => (
                        <label
                          className="teacher-choice-field"
                          key={choice.id}
                          htmlFor={`${question.id}-${choice.id}`}
                        >
                          <span>{String.fromCharCode(65 + choiceIndex)})</span>
                          <input
                            id={`${question.id}-${choice.id}`}
                            value={choice.label}
                            onChange={event =>
                              updateQuestion(question.id, {
                                choices: question.choices.map(item =>
                                  item.id === choice.id
                                    ? { ...item, label: event.target.value }
                                    : item
                                ),
                              })
                            }
                            maxLength={180}
                            required
                          />
                          <input
                            type={question.multiple ? "checkbox" : "radio"}
                            name={`correct-${question.id}`}
                            checked={question.correctIds.includes(choice.id)}
                            onChange={() => chooseCorrect(question, choice.id)}
                            aria-label={`اعتبري الخيار ${String.fromCharCode(65 + choiceIndex)} إجابة صحيحة`}
                          />
                        </label>
                      ))}
                    </div>
                    <label className="teacher-multiple-option">
                      <input
                        type="checkbox"
                        checked={question.multiple}
                        onChange={event =>
                          updateQuestion(question.id, {
                            multiple: event.target.checked,
                            correctIds: event.target.checked
                              ? question.correctIds
                              : question.correctIds.slice(0, 1),
                          })
                        }
                      />{" "}
                      يسمح باختيار أكثر من إجابة
                    </label>
                    <label
                      className="form-field full"
                      htmlFor={`${question.id}-explanation`}
                    >
                      شرح الحل (اختياري)
                      <textarea
                        id={`${question.id}-explanation`}
                        value={question.explanation}
                        onChange={event =>
                          updateQuestion(question.id, {
                            explanation: event.target.value,
                          })
                        }
                        maxLength={800}
                      />
                    </label>
                    <div className="teacher-correct-hint">
                      <Check size={15} /> حددي الإجابة الصحيحة من الخيارات
                      أعلاه.
                    </div>
                  </article>
                ))}
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={() =>
                    setQuestions(current => [...current, newQuestion()])
                  }
                >
                  <Plus size={15} /> إضافة سؤال
                </button>
              </fieldset>
            )}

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
              <button className="btn btn-primary" type="submit">
                {type === "test" ? (
                  <FileQuestion size={17} />
                ) : (
                  <Send size={17} />
                )}
                معاينة الإرسال
              </button>
            </div>
          </form>
          {notice && (
            <div className="success-message" role="status">
              {notice}
            </div>
          )}
        </section>

        <section
          className="section-block"
          aria-labelledby="assignment-list-title"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> تكليفات هذه الجلسة
              </div>
              <h2 id="assignment-list-title">الواجبات والاختبارات المضافة</h2>
            </div>
          </div>
          {assignments.length ? (
            <div className="data-list">
              {assignments.map(item => (
                <article className="data-row" key={item.id}>
                  <div>
                    <div className="learning-meta">
                      <span className="tag is-olive">
                        {item.type === "test" ? "اختبار" : "واجب"}
                      </span>
                      <span className="tag">الصف {item.grade}</span>
                      <span className="tag">{item.unit}</span>
                    </div>
                    <h3 style={{ marginTop: ".55rem" }}>{item.title}</h3>
                    <p>{item.instructions}</p>
                    <small className="form-help">
                      {item.dueAt ? `التسليم ${item.dueAt}` : "دون موعد محدد"}
                      {item.type === "test"
                        ? ` · ${item.duration} دقيقة · ${item.questions?.length ?? 0} أسئلة`
                        : ""}
                    </small>
                  </div>
                  <div className="data-row-actions">
                    <span className="tag is-sand">
                      <CalendarClock size={14} /> معاينة محلية
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger btn-small"
                      onClick={() => removeAssignment(item.id)}
                      aria-label={`حذف ${item.title} من المعاينة`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <ClipboardCheck size={27} aria-hidden="true" />
              <h3>لا توجد تكليفات في هذه الجلسة</h3>
              <p>
                أضيفي واجبًا أو اختبارًا لمعاينة بطاقة التكليف قبل ربط الإرسال
                الحقيقي.
              </p>
            </div>
          )}
        </section>
      </div>
    </SiteFrame>
  );
}
