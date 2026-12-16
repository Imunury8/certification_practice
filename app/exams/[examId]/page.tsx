import { enabled } from "@/lib/learning";
import StudyRoom from "./StudyRoom";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, FileQuestion } from "lucide-react";
import { AppHeader } from "@/app/components/AppHeader";
import { EXAMS } from "@/lib/exams";
import { TOPICS_BY_EXAM } from "@/lib/questionBank";
import { notFound, redirect } from "next/navigation";
import type { ExamId } from "@/lib/types";

interface ExamPageProps {
  searchParams: Promise<{view?: string; id?: string}>;
  params: Promise<{ examId: string }>;
}

export default async function ExamPage({ params, searchParams }: ExamPageProps) {
  const { examId } = await params;
  const exam = EXAMS.find((e) => e.id === examId);

  if (!exam) {
    notFound();
  }

  if (enabled(exam.id)) {
    const { view, id } = await searchParams;
    if (view === "keywords") redirect("/exams/" + exam.id + "?view=learn");
    if (view === "stats") redirect("/exams/" + exam.id);
    return <StudyRoom key={exam.id} exam={exam} view={view ?? "home"} id={id} />;
  }

  const topics = TOPICS_BY_EXAM[exam.id as ExamId] || [];

  return (
    <main className="page">
      <AppHeader examId={exam.id as ExamId} />
      <div className="shell">
        <section className="intro">
          <div>
            <h1>{exam.name}</h1>
            <p>{exam.description}</p>
          </div>
          <div className="stats" aria-label="학습 구성 통계">
            <div className="stat">
              <b>{topics.length}</b>
              <span>핵심 주제</span>
            </div>
            <div className="stat">
              <b>3</b>
              <span>학습 페이지</span>
            </div>
            <div className="stat">
              <b>AI</b>
              <span>연동 가능 구조</span>
            </div>
          </div>
        </section>

        <section className="landing-grid" aria-label="학습 메뉴">
          <Link className="landing-card panel" href={`/planner?exam=${exam.id}`}>
            <CalendarDays size={34} />
            <h2>학습 계획</h2>
            <p>날짜와 공부 시간을 정하고, 아직 공부하지 않은 개념과 복습할 내용을 추천받습니다.</p>
            <span>
              달력에서 계획 세우기 <ArrowRight size={18} />
            </span>
          </Link>
          <Link className="landing-card panel" href={`/exams/${exam.id}/concepts`}>
            <BookOpen size={34} />
            <h2>개념 설명</h2>
            <p>{exam.name} 출제 기준에 맞춘 핵심 단서와 요약 팁을 학습합니다.</p>
            <span>
              개념 보러가기 <ArrowRight size={18} />
            </span>
          </Link>
          <Link className="landing-card panel" href={`/exams/${exam.id}/questions`}>
            <FileQuestion size={34} />
            <h2>문제 풀이</h2>
            <p>다양한 유형의 맞춤형 기출 변형 문제를 즉시 풀어보고 오답을 분석합니다.</p>
            <span>
              문제 풀러가기 <ArrowRight size={18} />
            </span>
          </Link>
        </section>
      </div>
    </main>
  );
}
