"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronRight,
  Layers,
  Menu,
  LayoutDashboard,
  Library,
  ListChecks,
  NotebookPen,
  Search,
  Settings,
  Sigma,
  Star,
} from "lucide-react";
import { AppHeader } from "@/app/components/AppHeader";
import { course, stats, type Exercise } from "@/lib/course";
import { CONCEPTS_BY_EXAM } from "@/lib/concepts";
import {
  dayLabel,
  empty,
  parseProgress,
  save,
  snapshot,
  statuses,
  subscribe,
  type Note,
  type Progress,
} from "@/lib/learning";
import { localDateKey, type PlannerConcept } from "@/lib/studyPlanner";
import type { ExamInfo } from "@/lib/types";
import { ConceptCard } from "./ConceptCard";
import { Cards, Practice, Preferences, Calculators } from "./StudyTools";
import "./study.css";

const menu = [
  ["home", "대시보드", LayoutDashboard],
  ["learn", "개념 학습", BookOpen],
  ["keywords", "핵심 키워드", Library],
  ["formula", "공식 계산기", Sigma],
  ["cards", "암기 카드", Layers],
  ["questions", "문제 풀이", ListChecks],
  ["wrong", "오답 노트", NotebookPen],
  ["stars", "즐겨찾기", Star],
  ["stats", "학습 통계", ChartColumn],
  ["settings", "설정", Settings],
] as const;

export default function StudyRoom({ exam, view, id }: { exam: ExamInfo; view: string; id?: string }) {
  const catalogue = useMemo(() => course(exam.id), [exam.id]);
  const raw = useSyncExternalStore(
    subscribe,
    () => snapshot(exam.id),
    () => null,
  );
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const start = setTimeout(tick, 0);
    const timer = setInterval(tick, 30000);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
    };
  }, []);
  const [expanded, toggleMenu] = useState(false);
  const [query, setQuery] = useState("");
  let data: Progress;
  try {
    data = raw === null ? empty(exam.id) : parseProgress(raw, exam.id);
  } catch {
    return (
      <main className="shell">
        <h1>기록을 읽을 수 없습니다</h1>
        <p>기존 기록을 보존했습니다. 브라우저 저장 권한을 확인하세요.</p>
        <Link href="/">시험 목록</Link>
      </main>
    );
  }
  const base = "/exams/" + exam.id;
  const href = (target: string, key?: string) =>
    base + "?view=" + target + (key ? "&id=" + encodeURIComponent(key) : "");
  const active = menu.find(([key]) => key === view) ?? menu[0];
  const { lessons, subjects, exercises } = catalogue;
  const note = (l: PlannerConcept) => data.notes[l.id] ?? {};
  function patch(key: string, changes: Note) {
    save(exam.id, (d) => {
      d.notes[key] = { ...d.notes[key], ...changes };
      return d;
    });
  }
  const current = lessons.find((l) => l.id === id);
  const studied = lessons.filter((l) => note(l).studied).sort((a, b) => note(b).studied! - note(a).studied!);
  const due = lessons.filter((l) => (note(l).due ? note(l).due! <= now : note(l).status === "복습 필요"));
  const next =
    due[0] ??
    studied.find((l) => note(l).status === "학습 중") ??
    lessons.find((l) => !note(l).status || note(l).status === "미학습") ??
    studied.at(-1) ??
    lessons[0];
  const summary = stats(catalogue, data);
  const groups = subjects.map((s) => ({ ...s, ...stats(s, data) }));
  const weak = groups.filter((s) => s.misses).sort((a, b) => a.accuracy! - b.accuracy!)[0];
  const today = studied.filter(
    (l) => localDateKey(new Date(note(l).studied!)) === localDateKey(new Date(now)),
  ).length;
  const pending = exercises.filter((q) => data.results[q.id]?.misses && !data.results[q.id].reviewed);

  const term = query.trim().toLowerCase();
  const matches = (values: unknown[]) => values.join(" ").toLowerCase().includes(term);
  function row(l: PlannerConcept) {
    return (
      <Link className="sr-row" href={href("learn", l.id)} key={l.id}>
        <div>
          <small>{l.topicName}</small>
          <strong>{l.title ?? l.term}</strong>
        </div>
        <span>
          {note(l).star && <Star size={15} fill="currentColor" />}
          {note(l).status ?? statuses[0]}
          <ChevronRight size={16} />
        </span>
      </Link>
    );
  }
  function questionRow(q: Exercise) {
    return (
      <Link key={q.id} className="sr-row" href={href("practice", q.id)}>
        <div>
          <small>
            {subjects.find((s) => s.topics.includes(q.topicId))?.name} · {q.keyword}
          </small>
          <strong>{q.prompt}</strong>
        </div>
        <ChevronRight size={18} />
      </Link>
    );
  }
  const found = term
    ? lessons.filter((l) =>
        matches([
          l.topicName,
          l.title,
          l.term,
          l.summary,
          l.examTip,
          ...l.details,
          JSON.stringify(l.exampleTables ?? []),
        ]),
      )
    : [];
  const questions = term
    ? exercises.filter((q) => matches([q.keyword, q.prompt, q.answer, q.explanation, ...(q.choices ?? [])]))
    : [];
  const title = view === "practice" ? "연습문제" : active[1];
  return (
    <main className="study-room">
      <AppHeader examId={exam.id} />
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
          <nav id="study-nav" onClick={() => toggleMenu(false)} aria-label="학습 메뉴">
            {menu.map(([key, label, Icon]) => (
              <Link
                key={key}
                href={key === "questions" ? base + "/questions" : href(key)}
                aria-current={(view === "practice" ? "questions" : active[0]) === key ? "page" : undefined}
                onClick={() => setQuery("")}
              >
                <Icon size={18} />
                {label}
                {key === "wrong" && !!pending.length && <b>{pending.length}</b>}
              </Link>
            ))}
            <Link href={"/planner?exam=" + exam.id}>
              <CalendarDays size={18} />
              학습 계획
            </Link>
          </nav>
          <Link className="sr-back" href="/">
            ← 시험 변경
          </Link>
        </aside>
        <section
          className="sr-content"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setQuery("");
          }}
        >
          <header className="sr-head">
            <h1>{term ? "검색 결과" : title}</h1>
            <label>
              <Search size={18} />
              <input
                type="search"
                placeholder="개념 · 공식 · 문제 검색"
                aria-label="통합 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </header>
          {term ? (
            <>
              <section className="sr-panel">
                <h2>개념 {found.length}</h2>
                {found.map(row)}
              </section>
              <Calculators exam={exam.id} query={term} />
              <section className="sr-panel">
                <h2>문제 {questions.length}</h2>
                {questions.map(questionRow)}
              </section>
            </>
          ) : (
            <>
              {((active[0] === "home" && view !== "practice") || view === "stats") && (
                <>
                  <section className="sr-hero">
                    <div>
                      <Link href={href("settings")}>
                        <CalendarDays size={15} />
                        {now ? dayLabel(data.date, localDateKey(new Date(now))) : "시험일 설정"}
                      </Link>
                      <h2>{exam.name}</h2>
                      <p>
                        {due.length
                          ? "오늘 복습할 개념"
                          : summary.done === lessons.length
                            ? "전체 학습 완료 · 다시 보기"
                            : "오늘의 추천 학습"}{" "}
                        · {next.title ?? next.term}
                      </p>
                      <Link className="sr-primary" href={href("learn", next.id)}>
                        {studied.length ? "이어서 공부하기" : "학습 시작하기"}
                        <ArrowRight size={17} />
                      </Link>
                    </div>
                    <div
                      className="sr-ring"
                      style={{ background: "conic-gradient(#ff865a " + summary.percent + "%, #ffffff25 0)" }}
                    >
                      <div>
                        <strong>{summary.percent}%</strong>
                        <span>
                          {summary.done} / {lessons.length} 완료
                        </span>
                      </div>
                    </div>
                  </section>
                  <div className="sr-metrics">
                    {[
                      ["오늘 학습", today + "개", "learn"],
                      ["누적 학습", studied.length + "개", "stats"],
                      ["문제 풀이", summary.attempts + "회", "questions"],
                      ["정답률", summary.accuracy === null ? "—" : summary.accuracy + "%", "stats"],
                      ["복습 필요", due.length + "개", "review"],
                    ].map(([name, value, key]) => (
                      <Link
                        key={name}
                        href={
                          key === "questions"
                            ? base + "/questions"
                            : key === "review"
                              ? href("learn", "review")
                              : href(key)
                        }
                      >
                        <small>{name}</small>
                        <strong>{value}</strong>
                      </Link>
                    ))}
                  </div>
                  <div className="sr-grid">
                    <section className="sr-panel">
                      <h2>과목별 학습 현황</h2>
                      {groups.map((s, i) => (
                        <Link className="sr-subject" href={href("learn", s.topics[0])} key={s.name}>
                          <small>{String(i + 1).padStart(2, "0")}</small>
                          <div>
                            <strong>{s.name}</strong>
                            <progress value={s.done} max={s.lessons.length} />
                            {view === "stats" && (
                              <small>
                                풀이 {s.attempts}회 · 오답 {s.misses}회 · 정답률{" "}
                                {s.accuracy === null ? "—" : s.accuracy + "%"}
                              </small>
                            )}
                          </div>
                          <span>
                            {s.done} / {s.lessons.length}
                          </span>
                        </Link>
                      ))}
                      <Link className="sr-text" href={base + "/concepts"}>
                        {exam.id === "fire-manager" ? "전체 이론 보기" : "전체 이론과 기출 분석"}{" "}
                        <ArrowRight size={15} />
                      </Link>
                    </section>
                    <div className="sr-stack">
                      <section className="sr-panel">
                        <h2>복습 추천</h2>
                        {weak ? (
                          <p>
                            정답률이 가장 낮은 과목은 {weak.name}({weak.accuracy}%)입니다.
                          </p>
                        ) : (
                          <p>문제를 풀면 오답이 있는 과목을 정답률 순으로 추천합니다.</p>
                        )}
                        <Link className="sr-text" href={pending.length ? href("wrong") : base + "/questions"}>
                          {pending.length ? "오답 " + pending.length + "개 복습" : "문제 풀기"}{" "}
                          <ArrowRight size={15} />
                        </Link>
                      </section>
                      <section className="sr-panel">
                        <h2>최근 학습</h2>
                        {studied.length ? (
                          studied.slice(0, view === "stats" ? undefined : 3).map(row)
                        ) : (
                          <p>개념의 학습 상태를 표시하면 여기에 기록됩니다.</p>
                        )}
                      </section>
                    </div>
                  </div>
                  {exam.id === "fire-manager" && (
                    <p>
                      2027년 이후 1차 기초 예시 30개 · 자체 제작 연습문제 90개. 전체 출제 범위는 해당 연도 시행
                      공고를 확인하세요.
                    </p>
                  )}
                </>
              )}
              {view === "learn" && !current && (
                <section className="sr-panel">
                  <div className="sr-between">
                    <h2>과목과 단원</h2>
                    <Link href={base + "/concepts"}>전체 교재 ↗</Link>
                  </div>
                  {id === "review" ? (
                    <>
                      <p>복습할 개념 {due.length}개</p>
                      {due.map(row)}
                      <Link className="sr-text" href={href("learn")}>
                        모든 과목 보기
                      </Link>
                    </>
                  ) : (
                    groups.map((s, i) => (
                      <details key={s.name} open={id ? s.topics.includes(id) : i === 0}>
                        <summary>
                          {s.name} · {s.done}/{s.lessons.length}
                        </summary>
                        {s.topics.map((t) => (
                          <div key={t}>
                            {s.topics.length > 1 && <h3>{lessons.find((l) => l.topicId === t)?.topicName}</h3>}
                            {s.lessons.filter((l) => l.topicId === t).map(row)}
                          </div>
                        ))}
                      </details>
                    ))
                  )}
                </section>
              )}
              {view === "learn" && current && (
                <Lesson
                  key={current.id}
                  lesson={current}
                  lessons={lessons}
                  note={note(current)}
                  update={(changes) => patch(current.id, changes)}
                  href={href}
                  exercise={
                    exercises.find((q) => q.topicId === current.topicId && q.keyword === current.term) ??
                    exercises.find((q) => q.topicId === current.topicId)
                  }
                />
              )}
              {view === "stars" && (
                <section className="sr-panel">
                  <h2>저장한 개념</h2>
                  {lessons.some((l) => note(l).star) ? (
                    lessons.filter((l) => note(l).star).map(row)
                  ) : (
                    <p>개념 상세 화면에서 별을 눌러 저장하세요.</p>
                  )}
                </section>
              )}
              {(view === "cards" || view === "keywords") && (
                <Cards
                  key={view}
                  keywords={view === "keywords"}
                  subjects={subjects}
                  data={data}
                  patch={patch}
                  href={href}
                  now={now}
                />
              )}
              {now > 0 && (view === "wrong" || view === "practice") && (
                <Practice
                  key={id ?? view}
                  catalogue={catalogue}
                  data={data}
                  exerciseId={view === "practice" ? id : undefined}
                  href={href}
                />
              )}
              {view === "formula" && <Calculators exam={exam.id} />}
              {view === "settings" && <Preferences data={data} />}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export type Route = (view: string, id?: string) => string;
function Lesson({
  lesson,
  lessons,
  note,
  update,
  href,
  exercise,
}: {
  lesson: PlannerConcept;
  lessons: PlannerConcept[];
  note: Note;
  update: (patch: Note) => void;
  href: Route;
  exercise?: Exercise;
}) {
  const index = lessons.indexOf(lesson);
  const section = CONCEPTS_BY_EXAM[lesson.examId].find((s) => s.topicId === lesson.topicId);
  return (
    <section className="sr-stack">
      <div className="sr-between">
        <Link href={href("learn", lesson.topicId)}>← {lesson.topicName}</Link>
        <button aria-pressed={!!note.star} onClick={() => update({ star: !note.star })}>
          <Bookmark size={17} fill={note.star ? "currentColor" : "none"} />
          즐겨찾기
        </button>
      </div>
      <div className="sr-actions">
        {statuses.map((status) => (
          <button
            key={status}
            aria-pressed={(note.status ?? statuses[0]) === status}
            onClick={() =>
              update({ status, studied: status === "미학습" ? undefined : Date.now(), due: undefined })
            }
          >
            {note.status === status && <Check size={15} />}
            {status}
          </button>
        ))}
      </div>
      <ConceptCard item={lesson} anchor="lesson" showDiagramFirst={false} />
      <section className="sr-panel">
        <h2>개인 메모</h2>
        <textarea
          aria-label="개인 메모"
          placeholder="헷갈리는 내용을 적어 두세요. 자동으로 저장됩니다."
          value={note.memo ?? ""}
          onChange={(e) => update({ memo: e.target.value })}
        />
        <details className="sr-sources">
          <summary>검증 상태{section?.sources?.length ? ` · 참고 자료 ${section.sources.length}개` : ""}</summary>
          <p>
            {lesson.examId === "fire-manager"
              ? "과목 기준 확인 2026.12.16 · 이론 예시 검증 필요"
              : "최신 출제기준과 세부 내용 검증 필요"}
          </p>
          {section?.sources?.map((s) => (
            <a className="sr-text" href={s.href} key={s.href} target="_blank" rel="noreferrer">
              {s.label} ↗
            </a>
          ))}
        </details>
        {exercise && (
          <Link className="sr-primary" href={href("practice", exercise.id)}>
            단원 연습문제 <ArrowRight size={16} />
          </Link>
        )}
      </section>
      <div className="sr-between">
        {index > 0 ? <Link href={href("learn", lessons[index - 1].id)}>← 이전 개념</Link> : <span />}
        {index + 1 < lessons.length ? (
          <Link href={href("learn", lessons[index + 1].id)}>다음 개념 →</Link>
        ) : (
          <Link href={href("home")}>대시보드 →</Link>
        )}
      </div>
    </section>
  );
}
