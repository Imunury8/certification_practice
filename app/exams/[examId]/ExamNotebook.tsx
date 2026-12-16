import Link from "next/link";
import { useState } from "react";
import { importRecord, recordAnswer, save, type Progress, type Result } from "@/lib/learning";
import { notebookPapers, paperChoice, paperLabel, paperMistake, paperQuestionKey, type NotebookPaper } from "@/lib/examNotebook";
import type { Route } from "./StudyRoom";

const subjects = ["물질의 물리·화학적 성질", "화재예방과 소화방법", "위험물의 성질과 취급"];
export function ExamNotebook({ data, mode, href }: { data: Progress; mode?: string; href: Route }) {
  const [index, setIndex] = useState(0);
  const [subject, setSubject] = useState(0);
  const [error, setError] = useState("");
  const records = notebookPapers(data);
  const record = records[index] ?? records[0];
  const wrong = mode === "papers" || mode === "modu";
  const all = mode === "all";
  const questions = record?.questions ?? [];
  const mistakes = questions.filter(q => paperMistake(q, data.results[paperQuestionKey(record, q.number)]));
  const correct = questions.filter(q => paperChoice(q, data.results[paperQuestionKey(record, q.number)]) === q.answer).length;
  const list = wrong ? mistakes : questions;
  function add(raw: string) {
    try {
      const incoming = importRecord(raw);
      const existing = (data.modu ?? []).findIndex(r => r.date === incoming.date && r.title === incoming.title);
      if (existing >= 0) {
        setIndex(existing);
        setError("같은 날짜와 이름으로 저장된 기록을 열었습니다.");
        return;
      }
      save(data.exam, current => ({ ...current, modu: [incoming, ...(current.modu ?? [])] }));
      setIndex(0);
      setSubject(0);
      setError("");
    } catch {
      setError("날짜, 회차명과 60문항이 들어 있는 JSON 기록을 확인하세요.");
    }
  }
  return (
    <section className="sr-stack modu-book">
      <nav className="sr-actions" aria-label="오답 노트 구분">
        <Link href={href("wrong")} aria-current={!all && !wrong ? "page" : undefined}>연습문제 오답</Link>
        <Link href={href("wrong", "all")} aria-current={all ? "page" : undefined}>전체 문제 {questions.length || ""}</Link>
        <Link href={href("wrong", "papers")} aria-current={wrong ? "page" : undefined}>회차별 오답노트 {record && mistakes.length}</Link>
      </nav>
      {(all || wrong) && <>
        <details className="sr-panel" key={records.length} open={!record}>
          <summary>응시 기록 가져오기</summary>
          <p>이 브라우저에만 저장합니다. 설정에서 학습 기록 전체를 백업할 수 있습니다.</p>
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
            <textarea name="record" required aria-label="응시 기록 JSON" placeholder="백업한 60문항 응시 기록을 붙여 넣으세요." />
            <button>기록 저장</button>
          </form>
        </details>
        {error && <p role="status">{error}</p>}
        {record && <>
          <section className="sr-panel sr-stack">
            <div className="sr-between">
              <select aria-label="시험 회차" value={records.indexOf(record)} onChange={e => {
                setIndex(Number(e.target.value));
                setSubject(0);
                setError("");
              }}>
                {records.map((r, i) => <option value={i} key={r.id}>{paperLabel(r)}</option>)}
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
            <small>선택한 답과 채점 결과는 이 브라우저에 저장됩니다. 틀린 문제는 오답노트에 모이고, 다시 맞히면 복습이 완료됩니다.</small>
          </section>
          {list.filter(q => !subject || Math.ceil(q.number / 20) === subject).map(q =>
            <Question key={[mode, record.id, q.number].join("-")} q={q} wrong={wrong}
              result={data.results[paperQuestionKey(record, q.number)]}
              onAnswer={choice => recordAnswer(data.exam, paperQuestionKey(record, q.number), String(choice), choice === q.answer)} />
          )}
          {!list.some(q => !subject || Math.ceil(q.number / 20) === subject) && <p>오답이 없습니다.</p>}
        </>}
      </>}
    </section>
  );
}

function Question({ q, wrong, result, onAnswer }: {
  q: NotebookPaper["questions"][number]; wrong: boolean; result?: Result; onAnswer: (choice: number) => void;
}) {
  const [pick, setPick] = useState(0);
  const [practicing, setPracticing] = useState(!wrong);
  const reveal = !practicing || pick !== 0;
  const choice = pick || paperChoice(q, result);
  return (
    <article className="sr-panel sr-stack">
      <small>{Math.ceil(q.number / 20)}과목 · {q.number}번</small>
      <h3>{q.prompt}</h3>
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
            <span>{label}</span> {badge && <b>{badge}</b>}
          </button>;
        })}
      </div>
      {reveal && <div role="status">
        <strong>{pick ? (pick === q.answer ? "정답입니다. " : "오답입니다. ") : ""}
          내 답 {choice}번 · 정답 {q.answer}번</strong>
        {!!q.selected && <p>기존 응시 답 {q.selected}번</p>}
        {q.tip && <p className="modu-tip">{q.tip}</p>}
        <details open={practicing}><summary>해설</summary><p>{q.explanation}</p></details>
        <button onClick={() => { setPick(0); setPracticing(true); }}>다시 풀기</button>
      </div>}
    </article>
  );
}

function Figure({ src, alt }: { src: string; alt: string }) {
  // Keep small diagrams at their original dimensions.
  // eslint-disable-next-line @next/next/no-img-element
  return <img loading="lazy" src={src} alt={alt} className="modu-figure" />;
}
