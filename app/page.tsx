import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ShieldCheck,
  BarChart3,
  LineChart,
  Database,
  Flame,
  HardHat,
  FireExtinguisher,
} from "lucide-react";
import { AppHeader } from "@/app/components/AppHeader";
import { EXAMS } from "@/lib/exams";

import { ExamProgress } from "./components/ExamProgress";
import { CONCEPTS_BY_EXAM } from "@/lib/concepts";
import { enabled } from "@/lib/learning";
import "./catalog.css";
import type { ExamId } from "@/lib/types";

const examIcons: Record<ExamId, React.ComponentType<{ size?: number; style?: React.CSSProperties }>> = {
  "infosec-practical": ShieldCheck,
  "bigdata-written": BarChart3,
  "bigdata-practical": LineChart,
  sqlp: Database,
  "hazmat-industrial": Flame,
  "fire-manager": FireExtinguisher,
  "industrial-safety": HardHat,
};

export default function Home() {
  return (
    <main className="catalog">
      <AppHeader />
      <div className="shell">
        <section className="catalog-intro">
          <div>
            <h1>오늘 공부할 시험을 선택하세요</h1>
            <p>과목별 진도를 확인하고 복습할 개념과 오답을 이어서 공부하세요.</p>
          </div>
          <Link href="/planner">
            <CalendarDays size={19} />
            학습 계획 세우기
            <ArrowRight size={16} />
          </Link>
        </section>
        {["필기 과정", "실기와 전문가 과정"].map((title, index) => (
          <section key={title}>
            <h2>{title}</h2>
            <div className="catalog-grid">
              {EXAMS.filter((exam) => (exam.category === "필기") === (index === 0)).map((exam) => {
                const Icon = examIcons[exam.id];
                const total = CONCEPTS_BY_EXAM[exam.id].reduce((sum, s) => sum + s.items.length, 0);
                return (
                  <Link key={exam.id} href={"/exams/" + exam.id}>
                    <header>
                      <Icon size={25} />
                      <h3>{exam.name}</h3>
                      <ArrowRight size={18} />
                    </header>
                    <p>{exam.description}</p>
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
