"use client";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Layers,
  Menu,
  LayoutDashboard,
  Library,
  ListChecks,
  NotebookPen,
  Settings,
  Sigma,
  Star,
} from "lucide-react";
import { enabled, parseProgress, snapshot, subscribe } from "@/lib/learning";
import type { ExamId } from "@/lib/types";
import { AppHeader } from "./AppHeader";
import "../exams/[examId]/study.css";
import styles from "./StudyFrame.module.css";

export const menu = [
  ["home", "대시보드", LayoutDashboard],
  ["learn", "개념 학습", BookOpen],
  ["keywords", "핵심 키워드", Library],
  ["formula", "공식 계산기", Sigma],
  ["cards", "암기 카드", Layers],
  ["questions", "문제 풀이", ListChecks],
  ["wrong", "CBT 문제풀이", NotebookPen],
  ["stars", "즐겨찾기", Star],
  ["settings", "설정", Settings],
] as const;

function PendingCount({ examId }: { examId: ExamId }) {
  const raw = useSyncExternalStore(
    subscribe,
    () => snapshot(examId),
    () => null,
  );
  if (!raw) return null;
  let count;
  try {
    count = Object.values(parseProgress(raw, examId).results).filter((r) => r.misses && !r.reviewed).length;
  } catch {
    return null;
  }
  return count ? <b>{count}</b> : null;
}

export function StudyFrame({
  examId,
  view,
  onNavigate,
  children,
  standalone = false,
}: {
  examId: ExamId;
  view: string;
  onNavigate?: () => void;
  children: ReactNode;
  standalone?: boolean;
}) {
  const [expanded, toggleMenu] = useState(false);
  if (!enabled(examId))
    return (
      <main className="page">
        <AppHeader examId={view === "planner" ? undefined : examId} />
        {children}
      </main>
    );
  const base = "/exams/" + examId;
  const current = view === "practice" ? "questions" : view;
  function renderLink([key, label, Icon]: (typeof menu)[number]) {
    return (
      <Link key={key} href={key === "questions" ? base + "/questions" : base + "?view=" + key}
        aria-current={current === key ? "page" : undefined}
        onClick={() => { toggleMenu(false); onNavigate?.(); }}>
        <Icon size={18} />
        {key === "questions" ? "주제별 문제" : label}
        {key === "wrong" && <PendingCount examId={examId} />}
      </Link>
    );
  }
  const practice = menu.filter(([key]) => key === "questions" || key === "wrong");
  const theory = menu.filter(([key]) => key !== "home" && key !== "settings" && key !== "questions" && key !== "wrong");
  return (
    <main className={standalone ? "page sr-wrapper" : "study-room sr-wrapper"}>
      <AppHeader examId={examId} />
      <div className="sr-frame">
        <aside className="sr-side">
          <small>학습 메뉴</small>
          <button
            className="sr-toggle"
            aria-expanded={expanded}
            aria-controls="study-nav"
            onClick={() => toggleMenu(!expanded)}
          >
            <Menu size={18} />
            학습 메뉴
          </button>
          <nav id="study-nav" key={current} aria-label="학습 메뉴" className={styles.nav}>
            {menu.filter(([key]) => key === "home").map(renderLink)}
            {([
              ["이론·암기", BookOpen, theory],
              ["문제 풀이", ListChecks, practice],
            ] as const).map(([label, Icon, links]) => (
              <details key={label} name="study-group" open={links.some(([key]) => key === current)}>
                <summary>
                  <Icon size={18} />
                  {label}
                  {links === practice && <PendingCount examId={examId} />}
                  <ChevronDown size={16} />
                </summary>
                <div>{links.map(renderLink)}</div>
              </details>
            ))}
            <Link href={"/planner?exam=" + examId} aria-current={view === "planner" ? "page" : undefined} onClick={() => toggleMenu(false)}>
              <CalendarDays size={18} />
              학습 계획
            </Link>
            {menu.filter(([key]) => key === "settings").map(renderLink)}
          </nav>
          <Link className="sr-back" href="/">
            ← 시험 변경
          </Link>
        </aside>
        {children}
      </div>
    </main>
  );
}
