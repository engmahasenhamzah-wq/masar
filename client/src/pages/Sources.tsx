import { BookOpen, Library } from "lucide-react";
import { Link } from "wouter";
import SourceLibrary from "@/components/masar/SourceLibrary";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";

export default function Sources() {
  return (
    <SiteFrame active="training">
      <div className="page-container sources-page">
        <PageHeading
          eyebrow="مكتبة مسار"
          title="مصادر الرياضيات الموثّقة"
          description="مصادر منشورة حقيقية من الأردن وPISA وبرامج دولية، مع تمييز سنة الطبعة عن العام الدراسي وحالة الفهرسة المتاحة لكل أصل."
          aside={
            <Link href="/training" className="btn btn-secondary btn-small">
              <BookOpen size={16} aria-hidden="true" />
              العودة لمسارات التدريب
            </Link>
          }
        />

        <div className="sources-page-note" role="note">
          <span className="sources-page-note-icon" aria-hidden="true">
            <Library size={18} />
          </span>
          <p>
            <strong>استيراد تلقائي للمصادر:</strong> تُحدّث الفهرسة من الأصول
            المنشورة دون طلب إدراجها من المعلم. لا تعرض المكتبة نص كتاب كامل؛ بل
            بيانات المصدر، وإسناد سنة الطبعة، ورابط الأصل، وحالة القراءة.
          </p>
        </div>

        <SourceLibrary />
      </div>
    </SiteFrame>
  );
}
