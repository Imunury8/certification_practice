import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { AppHeader } from "@/app/components/AppHeader";
import { EXAMS } from "@/lib/exams";

import { ExamProgress } from "./components/ExamProgress";
import { CONCEPTS_BY_EXAM } from "@/lib/concepts";
import { enabled } from "@/lib/learning";
import "./catalog.css";

export default function Home() {
  return (
    <main className="catalog">
      <AppHeader />
      <div className="shell">
        <section className="catalog-intro">
          <div>
            <h1>시험 선택</h1>
          </div>
          <Link href="/planner">
            <CalendarDays size={19} />
            학습 계획
            <ArrowRight size={16} />
          </Link>
        </section>
        {["필기 과정", "실기와 전문가 과정"].map((title, index) => (
          <section key={title}>
            <h2>{title}</h2>
            <div className="catalog-grid">
              {EXAMS.filter((exam) => (exam.category === "필기") === (index === 0)).map((exam) => {
                const total = CONCEPTS_BY_EXAM[exam.id].reduce((sum, s) => sum + s.items.length, 0);
                return (
                  <Link key={exam.id} href={"/exams/" + exam.id}>
                    <h3>{exam.name}</h3>
                    {enabled(exam.id) && <ExamProgress exam={exam.id} total={total} />}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
