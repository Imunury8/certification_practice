import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { importRecord, recordAnswer, recordQuestionCount, save, type Progress, type Result } from "@/lib/learning";
import { recentPapers, notebookSubjects, paperChoice, paperLabel, paperMistake, paperQuestionKey, type NotebookPaper } from "@/lib/examNotebook";
import { examText } from "@/lib/examText";
import type { Route } from "./StudyRoom";

export function ExamNotebook({ data, mode, href }: { data: Progress; mode?: string; href: Route }) {
  const subjects = notebookSubjects(data.exam);
  const questionCount = recordQuestionCount(data.exam);
  const [paperId, setPaperId] = useState<string>();
  const [subject, setSubject] = useState(0);
  const [error, setError] = useState("");
  const records = recentPapers(data);
  const record = records.find(r => r.id === paperId) ?? records[0];
  const wrong = mode === "papers" || mode === "modu";
  const all = mode === "all";
  const questions = record?.questions ?? [];
  const mistakes = questions.filter(q => paperMistake(q, data.results[paperQuestionKey(record, q.number)]));
  const correct = questions.filter(q => paperChoice(q, data.results[paperQuestionKey(record, q.number)]) === q.answer).length;
  const list = wrong ? mistakes : questions;
  function add(raw: string) {
    try {
      const incoming = importRecord(raw, questionCount);
      const existing = (data.modu ?? []).findIndex(r => r.date === incoming.date && r.title === incoming.title);
      if (existing >= 0) {
        setPaperId(JSON.stringify(["record", data.exam, incoming.date, incoming.title]));
        setSubject(0);
        setError("같은 날짜와 이름으로 저장된 기록을 열었습니다.");
        return;
      }
      save(data.exam, current => ({ ...current, modu: [incoming, ...(current.modu ?? [])] }));
      setPaperId(JSON.stringify(["record", data.exam, incoming.date, incoming.title]));
      setSubject(0);
      setError("");
    } catch {
      setError("날짜, 회차명과 " + questionCount + "문항이 들어 있는 JSON 기록을 확인하세요.");
    }
  }
  return (
    <section className="sr-stack modu-book">
      <nav className="sr-actions" aria-label="CBT 문제풀이 구분">
        <Link href={href("wrong", "all")} aria-current={all ? "page" : undefined}>전체 문제 {questions.length || ""}</Link>
        <Link href={href("wrong", "papers")} aria-current={wrong ? "page" : undefined}>회차별 오답 {record && mistakes.length}</Link>
      </nav>
      {(all || wrong) && <>
        <details className="sr-panel" key={records.length} open={!record}>
          <summary>응시 기록 가져오기</summary>
          <p>브라우저에 저장 · 설정에서 백업 가능</p>
          <input type="file" accept=".json" aria-label="회차 백업 불러오기"
            onChange={async e => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                add(await file.text());
              } catch {
                setError("파일을 읽을 수 없습니다.");
              }
            }} />
          <form onSubmit={e => {
            e.preventDefault();
            add(String(new FormData(e.currentTarget).get("record")));
          }}>
            <textarea name="record" required aria-label="응시 기록 JSON" placeholder={"백업한 " + questionCount + "문항 응시 기록을 붙여 넣으세요."} />
            <button>기록 저장</button>
          </form>
        </details>
        {error && <p role="status">{error}</p>}
        {record && <>
          <section className="sr-panel sr-stack">
            {data.exam === "industrial-safety" && <p>모두CBT 복원·재구성 문제 · 원본 정답 및 해설 기준</p>}
            <div className="sr-between">
              <select aria-label="시험 회차" value={record.id} onChange={e => {
                setPaperId(e.target.value);
                setSubject(0);
                setError("");
              }}>
                {records.map(r => <option value={r.id} key={r.id}>{paperLabel(r)}</option>)}
              </select>
              <strong>정답 {correct} · 오답 {mistakes.length} · 미응시 {questions.length - correct - mistakes.length}</strong>
              {record.date && <button onClick={() => {
                const original = (data.modu ?? []).find(r => JSON.stringify(["record", data.exam, r.date, r.title]) === record.id);
                const file = new Blob([JSON.stringify(original, null, 2)], { type: "application/json" });
                const link = document.createElement("a");
                link.href = URL.createObjectURL(file);
                link.download = "exam-" + record.date + ".json";
                link.click();
                setTimeout(() => URL.revokeObjectURL(link.href), 1000);
              }}>응시 원본 백업</button>}
            </div>
            <div className="sr-actions">
              {["전체", ...subjects].map((name, i) => (
                <button key={name} aria-pressed={i === subject} onClick={() => setSubject(i)}>
                  {name} {list.filter(q => !i || Math.ceil(q.number / 20) === i).length}
                </button>
              ))}
            </div>
            <small>최근 풀이순 · 문제 순서는 회차나 과목을 다시 열 때 갱신됩니다. 정답을 맞히면 오답 목록에서 제외됩니다.</small>
          </section>
          <PaperReader key={JSON.stringify([mode, record.id, subject])} data={data} record={record}
            wrong={wrong} list={list.filter(q => !subject || Math.ceil(q.number / 20) === subject)} />
        </>}
      </>}
    </section>
  );
}

function PaperReader({ data, record, list, wrong }: {
  data: Progress; record: NotebookPaper; list: NotebookPaper["questions"]; wrong: boolean;
}) {
  // Keep navigation stable while answers update timestamps and remove corrected mistakes.
  const [order] = useState(() => new Map(record.questions.map((item, i) => [item.number, i])));
  const rank = (item: NotebookPaper["questions"][number]) => order.get(item.number) ?? Infinity;
  const ordered = [...list].sort((a, b) => rank(a) - rank(b));
  const [number, setNumber] = useState(ordered[0]?.number);
  const reader = useRef<HTMLDivElement>(null);
  // Keep the explanation on screen even after a correct answer removes this question.
  const q = record.questions.find(item => item.number === number) ?? ordered[0];
  if (!q) return <p className="sr-panel">오답이 없습니다.</p>;
  const position = ordered.findIndex(item => item.number === q.number);
  const previous = ordered.findLast(item => rank(item) < rank(q));
  const next = ordered.find(item => rank(item) > rank(q));
  const key = paperQuestionKey(record, q.number);
  const result = data.results[key];
  function go(to: number) {
    setNumber(to);
    requestAnimationFrame(() => {
      reader.current?.focus({ preventScroll: true });
      reader.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
  const navigation = (
    <div className="sr-between">
      <button aria-label="이전 문제" title="이전 문제" disabled={!previous} onClick={() => previous && go(previous.number)}><ArrowLeft size={18} /></button>
      <span>{position >= 0 ? `${position + 1} / ${list.length}` : `남은 오답 ${list.length}개`}</span>
      {next ? <button aria-label="다음 문제" title="다음 문제" onClick={() => go(next.number)}><ArrowRight size={18} /></button>
        : ordered.length > 0 && ordered[0].number !== q.number
          ? <button onClick={() => go(ordered[0].number)}>처음으로</button>
          : <span>{wrong && !list.length ? "복습 완료" : "마지막 문제"}</span>}
    </div>
  );
  return (
    <div className="sr-stack paper-reader" ref={reader} tabIndex={-1}>
      <div className="sr-between">
      <strong>{wrong ? "오답 복습" : "문제 풀이"}</strong>
      {list.length > 0 && <select aria-label="문제 번호로 이동" value={position < 0 ? "" : q.number}
        onChange={e => go(Number(e.target.value))}>
        {position < 0 && <option disabled value="">남은 오답 선택</option>}
        {ordered.map(item => {
          const choice = paperChoice(item, data.results[paperQuestionKey(record, item.number)]);
          return <option key={item.number} value={item.number}>
            {item.number}번 · {!choice ? "미응시" : choice === item.answer ? "정답" : "오답"}
          </option>;
        })}
      </select>}
      </div>
      <Question key={q.number} q={q} result={result} onAnswer={choice => {
        setNumber(q.number);
        recordAnswer(data.exam, key, String(choice), choice === q.answer);
      }} />
      {navigation}
    </div>
  );
}

function Question({ q, result, onAnswer }: {
  q: NotebookPaper["questions"][number]; result?: Result; onAnswer: (choice: number) => void;
}) {
  const [pick, setPick] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const reveal = reviewing || pick !== 0;
  const choice = pick || paperChoice(q, result);
  return (
    <article className="sr-panel sr-stack">
      <small>{Math.ceil(q.number / 20)}과목 · {q.number}번 · {!choice ? "미응시" : choice === q.answer ? "정답" : "오답"}</small>
      <h3>{examText(q.prompt)}</h3>
      {q.promptImages?.map((src, i) => (
        <Figure key={src} src={src} alt={q.number + "번 문제 그림 " + (i + 1)} />
      ))}
      <div className="modu-choices">
        {q.choices.map((label, i) => {
          const n = i + 1;
          const badge = !reveal ? "" : n === q.answer ? "정답" : n === choice ? "오답" : "";
          return <button key={n} disabled={reveal} data-result={badge} onClick={() => {
            setPick(n);
            onAnswer(n);
          }}>
            <span>{n}.</span>
            {q.choiceImages?.[i]?.map(src => <Figure key={src} src={src} alt="" />)}
            <span>{examText(label)}</span> {badge && <b>{badge}</b>}
          </button>;
        })}
      </div>
      {!reveal && !!choice && <button onClick={() => setReviewing(true)}>지난 답과 해설 보기</button>}
      {reveal && <div role="status">
        <strong>{pick ? (pick === q.answer ? "정답입니다. " : "오답입니다. ") : ""}
          내 답 {choice}번 · 정답 {q.answer}번</strong>
        {q.tip && <p className="modu-tip">{examText(q.tip)}</p>}
        <details open><summary>해설</summary><p>{examText(q.explanation)}</p></details>
        <button onClick={() => { setPick(0); setReviewing(false); }}>다시 풀기</button>
      </div>}
    </article>
  );
}

function Figure({ src, alt }: { src: string; alt: string }) {
  // Keep small diagrams at their original dimensions.
  // eslint-disable-next-line @next/next/no-img-element
  return <img loading="lazy" src={src} alt={alt} className="modu-figure" />;
}
