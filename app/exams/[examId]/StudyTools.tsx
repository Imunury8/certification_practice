import Link from "next/link";
import { useState } from "react";
import { calculate, formulas, type Formula } from "@/lib/formulas";
import {
  empty,
  parseProgress,
  ratings,
  recordAnswer,
  review,
  save,
  type Note,
  type Progress,
} from "@/lib/learning";
import { isQuestionAnswerCorrect, shuffle } from "@/lib/questionGenerator";
import type { course, Exercise } from "@/lib/course";
import type { ExamId } from "@/lib/types";
import type { Route } from "./StudyRoom";

type Catalogue = ReturnType<typeof course>;
export function Cards({
  keywords,
  subjects,
  data,
  patch,
  href,
  now,
}: {
  keywords: boolean;
  subjects: Catalogue["subjects"];
  data: Progress;
  patch: (id: string, n: Note) => void;
  href: Route;
  now: number;
}) {
  const [subject, select] = useState("");
  const [search, find] = useState("");
  const [filter, setFilter] = useState("");
  const [index, go] = useState(0);
  const [flipped, flip] = useState(false);
  const [order, sort] = useState<string[]>([]);
  const [message, tell] = useState("");
  const lessons = subjects
    .filter((s) => !subject || subject === s.name)
    .flatMap((s) => s.lessons)
    .filter((l) => {
      const n = data.notes[l.id];
      if (keywords && !(l.term + " " + l.summary).toLowerCase().includes(search.trim().toLowerCase()))
        return false;
      if (filter === "weak") return n?.status === "복습 필요";
      if (filter === "due") return !!n?.due && n.due <= now;
      if (filter === "unknown") return !n?.known;
      return true;
    });
  if (order.length) lessons.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const length = lessons.length;
  const pos = index % length;
  const current = lessons[pos];
  function move(i: number) {
    go(i);
    flip(false);
    tell("");
  }
  return (
    <section className={keywords ? "sr-panel sr-keywords" : "sr-panel"}>
      <div className="sr-actions">
        {keywords && (
          <input
            type="search"
            aria-label="키워드 검색"
            placeholder="키워드 검색"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        )}
        <select
          aria-label="과목"
          value={subject}
          onChange={(e) => {
            select(e.target.value);
            sort([]);
            move(0);
          }}
        >
          <option value="">전체 과목</option>
          {subjects.map((s) => (
            <option key={s.name}>{s.name}</option>
          ))}
        </select>
        <select
          aria-label="복습 필터"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            sort([]);
            move(0);
          }}
        >
          <option value="">전체 {keywords ? "키워드" : "카드"}</option>
          <option value="unknown">미암기</option>
          <option value="weak">복습 필요</option>
          <option value="due">복습 시간 도래</option>
        </select>
        {!keywords && (
          <button
            onClick={() => {
              sort(
                shuffle(
                  lessons.map((l) => l.id),
                  Math.random,
                ),
              );
              move(0);
            }}
          >
            무작위 섞기
          </button>
        )}
      </div>
      {message && <p role="status">{message}</p>}
      {!length ? (
        <p>조건에 맞는 항목이 없습니다.</p>
      ) : keywords ? (
        lessons.map((l) => (
          <details key={l.id}>
            <summary>
              {l.term}
              {data.notes[l.id]?.known && <small>암기 완료</small>}
            </summary>
            <p>{l.summary}</p>
            <p>{l.examTip}</p>
            <div className="sr-between">
              <Link href={href("learn", l.id)}>상세 이론</Link>
              <button
                aria-pressed={!!data.notes[l.id]?.known}
                onClick={() => patch(l.id, { known: !data.notes[l.id]?.known })}
              >
                암기 완료
              </button>
            </div>
          </details>
        ))
      ) : (
        <>
          <div className="sr-between">
            <span>
              {pos + 1} / {length}
            </span>
            <Link href={href("learn", current.id)}>{current.topicName} ↗</Link>
          </div>
          <button className="sr-card" onClick={() => flip(!flipped)}>
            <small>{flipped ? "정의와 암기 포인트" : "핵심 개념"}</small>
            <strong>{flipped ? current.summary : current.term}</strong>
            {flipped && <span>{current.examTip}</span>}
            <small>카드 뒤집기 ↻</small>
          </button>
          {data.notes[current.id]?.due && (
            <p>다음 복습 {new Date(data.notes[current.id].due!).toLocaleString("ko-KR")}</p>
          )}
          <div className="sr-actions">
            <button onClick={() => move((pos + length - 1) % length)}>이전</button>
            {ratings.map((r) => (
              <button
                key={r}
                disabled={!flipped}
                onClick={() => {
                  const n = review(data.notes[current.id] ?? {}, r);
                  patch(current.id, n);
                  const removed = filter === "due" || (filter && n.known);
                  move(removed ? pos : pos + 1);
                  tell(current.term + " · 다음 복습 " + new Date(n.due!).toLocaleString("ko-KR"));
                }}
              >
                {r}
              </button>
            ))}
            <button onClick={() => move(pos + 1)}>다음</button>
          </div>
        </>
      )}
    </section>
  );
}

export function Practice({
  catalogue,
  data,
  exerciseId,
  href,
}: {
  catalogue: Catalogue;
  data: Progress;
  exerciseId?: string;
  href: Route;
}) {
  const [sort, setSort] = useState("recent");
  const [activeId, setActiveId] = useState("");
  const single = !exerciseId && data.exam === "hazmat-industrial";
  const { results } = data;
  const list = catalogue.exercises.filter((q) =>
    exerciseId ? q.id === exerciseId : results[q.id]?.misses &&
      (single ? !results[q.id].reviewed : sort !== "pending" || !results[q.id].reviewed),
  );
  if (!exerciseId)
    list.sort((a, b) =>
      sort === "count"
        ? results[b.id].misses - results[a.id].misses
        : results[b.id].wrongAt! - results[a.id].wrongAt!,
    );
  const active = single && catalogue.exercises.find(q => q.id === activeId && results[q.id]?.misses);
  const current = active || list[0];
  const position = list.indexOf(current);
  return (
    <div className="sr-stack">
      {!exerciseId && (
        <div className="sr-between">
          <strong>오답 {list.length}개</strong>
          <select aria-label="오답 정렬" value={sort} onChange={(e) => {
            setSort(e.target.value);
            setActiveId("");
          }}>
            <option value="recent">최근 오답순</option>
            <option value="count">틀린 횟수순</option>
            {!single && <option value="pending">미복습만</option>}
          </select>
        </div>
      )}
      {!current && (
        <section className="sr-panel">
          <p>표시할 문제가 없습니다.</p>
          <Link href={"/exams/" + data.exam + "/questions"}>문제 풀기 →</Link>
        </section>
      )}
      {(single && current ? [current] : list).map((q) => {
        const lesson = catalogue.lessons.find((l) => l.topicId === q.topicId && l.term === q.keyword);
        return (
          <ExerciseCard
            key={q.id}
            q={q}
            data={data}
            related={href("learn", lesson?.id ?? q.topicId)}
            wrong={!exerciseId}
            onGrade={single ? () => setActiveId(q.id) : undefined}
          />
        );
      })}
      {single && list.length > 0 && (
        <div className="sr-between">
          <button disabled={position <= 0} onClick={() => setActiveId(list[position - 1].id)}>이전 문제</button>
          <span>{position < 0 ? "복습 완료" : `${position + 1} / ${list.length}`}</span>
          <button disabled={position === list.length - 1} onClick={() => setActiveId(list[position + 1].id)}>다음 문제</button>
        </div>
      )}
    </div>
  );
}
function ExerciseCard({
  q,
  data,
  related,
  wrong,
  onGrade,
}: {
  q: Exercise;
  data: Progress;
  related: string;
  wrong: boolean;
  onGrade?: () => void;
}) {
  const [input, setInput] = useState("");
  const [graded, show] = useState(false);
  const [choices] = useState(() => (q.choices ? shuffle(q.choices, Math.random) : null));
  const result = data.results[q.id];
  const correct = isQuestionAnswerCorrect(q, input);
  const patch = (changes: Partial<typeof result>) =>
    save(data.exam, (d) => {
      d.results[q.id] = { ...d.results[q.id], ...changes };
      return d;
    });
  const feedback = (
    <>
      <p>정답 · {q.answer}</p>
      <p>{q.explanation}</p>
      <Link className="sr-text" href={related}>
        관련 이론 보기 →
      </Link>
    </>
  );
  return (
    <section className="sr-panel">
      {wrong && (
        <small>
          오답 {result.misses}회 · {new Date(result.wrongAt!).toLocaleDateString("ko-KR")} ·{" "}
          {result.reviewed ? "복습 완료" : "미복습"}
        </small>
      )}
      <h3>{q.prompt}</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || graded) return;
          onGrade?.();
          recordAnswer(data.exam, q.id, input, correct);
          show(true);
        }}
      >
        {choices ? (
          choices.map((c) => (
            <label key={c}>
              <input
                name={q.id}
                type="radio"
                checked={input === c}
                onChange={() => setInput(c)}
                disabled={graded}
              />
              {c}
            </label>
          ))
        ) : (
          <input
            placeholder="정답 입력"
            value={input}
            disabled={graded}
            onChange={(e) => setInput(e.target.value)}
          />
        )}
        <button className="sr-primary" disabled={graded || !input.trim()}>
          정답 제출
        </button>
      </form>
      {graded && (
        <div role="status">
          <h3>{correct ? "정답입니다" : "오답입니다"}</h3>
          {feedback}
          <button
            onClick={() => {
              setInput("");
              show(false);
            }}
          >
            다시 풀기
          </button>
        </div>
      )}
      {wrong && (
        <>
          <details>
            <summary>지난 답과 해설</summary>
            <p>내 답 · {result.selected}</p>
            {feedback}
          </details>
          <textarea
            placeholder="오답 메모"
            aria-label="오답 메모"
            value={result.memo ?? ""}
            onChange={(e) => patch({ memo: e.target.value })}
          />
          {!onGrade && <button aria-pressed={!!result.reviewed} onClick={() => patch({ reviewed: !result.reviewed })}>
            복습 완료
          </button>}
        </>
      )}
    </section>
  );
}

export function Preferences({ data }: { data: Progress }) {
  const exam = data.exam;
  return (
    <section className="sr-panel">
      <h2>시험 예정일</h2>
      <input
        type="date"
        aria-label="시험 예정일"
        value={data.date}
        min="0001-01-01"
        max="9999-12-31"
        onChange={(e) => {
          const date = e.target.value;
          if (e.target.validity.valid) save(exam, (d) => ({ ...d, date }));
        }}
      />
      <h3>학습 기록 관리</h3>
      <p>
        이 브라우저에 저장된 현재 시험의 진도, 메모, 카드, 풀이 결과와 시험일을 관리합니다. 학습 계획과 출제
        순서는 별도로 보관됩니다.
      </p>
      <div className="sr-actions">
        <button
          onClick={() => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
            a.download = exam + "-study.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }}
        >
          JSON 백업
        </button>
        <button
          onClick={() => {
            if (confirm("이 시험의 학습 기록을 모두 지울까요? 되돌릴 수 없습니다."))
              save(exam, () => empty(exam));
          }}
        >
          기록 초기화
        </button>
      </div>
      <h3>백업 복원</h3>
      <input
        type="file"
        aria-label="백업 복원"
        accept=".json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          e.target.value = "";
          try {
            const backup = parseProgress(await file.text(), exam);
            if (confirm("이 시험의 현재 기록을 백업 파일로 교체할까요?")) save(exam, () => backup);
          } catch {
            alert("이 시험의 올바른 학습 백업 파일인지 확인하세요.");
          }
        }}
      />
    </section>
  );
}
export function Calculators({ exam, query = "" }: { exam: ExamId; query?: string }) {
  return (
    <div className="sr-stack">
      {formulas(exam)
        .filter((f) => [f.title, f.expression, f.tip, ...f.inputs].join(" ").toLowerCase().includes(query))
        .map((f) => (
          <Calculator key={f.title} f={f} />
        ))}
    </div>
  );
}
function Calculator({ f }: { f: Formula }) {
  const [values, set] = useState(f.example.map(String));
  const result = calculate(f, values[0], values[1]);
  return (
    <section className="sr-panel">
      <h2>{f.title}</h2>
      <h3>{f.expression}</h3>
      <p>{f.tip}</p>
      <div className="sr-actions">
        {f.inputs.map((label, i) => (
          <label key={label}>
            {label}
            <input
              type="number"
              min="0"
              value={values[i]}
              onChange={(e) => set(values.map((v, j) => (i === j ? e.target.value : v)))}
            />
          </label>
        ))}
      </div>
      <h3 aria-live="polite">{result === null ? "입력값과 분모를 확인하세요." : result + " " + f.unit}</h3>
      <div className="sr-between">
        <button onClick={() => set(f.example.map(String))}>예제 값 복원</button>
        <a href={f.source} target="_blank" rel="noreferrer">
          공식 출처 ↗
        </a>
      </div>
    </section>
  );
}
