import Link from "next/link";
import { useState } from "react";
import { importRecord, save, type Progress, type SavedQuestion } from "@/lib/learning";
import type { Route } from "./StudyRoom";

const subjects = ["물질의 물리·화학적 성질", "화재예방과 소화방법", "위험물의 성질과 취급"];
const missed = (q: SavedQuestion) => q.selected !== q.answer;

export function ModuNotebook({ data, mode, href }: { data: Progress; mode?: string; href: Route }) {
  const [index, setIndex] = useState(0);
  const [subject, setSubject] = useState(0);
  const [error, setError] = useState("");
  const records = data.modu ?? [];
  const record = records[index] ?? records[0];
  const wrong = mode === "modu";
  const all = mode === "all";
  const questions = record?.questions ?? [];
  const mistakes = questions.filter(missed);
  const list = wrong ? mistakes : questions;
  function add(raw: string) {
    try {
      const incoming = importRecord(raw);
      const existing = records.findIndex(r => r.date === incoming.date && r.title === incoming.title);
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
        <Link href={href("wrong")} aria-current={!all && !wrong ? "page" : undefined}>사이트 오답</Link>
        <Link href={href("wrong", "all")} aria-current={all ? "page" : undefined}>모두CBT 전체 {questions.length || ""}</Link>
        <Link href={href("wrong", "modu")} aria-current={wrong ? "page" : undefined}>모두CBT 오답노트 {record && mistakes.length}</Link>
      </nav>
      {(all || wrong) && <>
        <details className="sr-panel" key={records.length} open={!record}>
          <summary>학습 기록 가져오기</summary>
          <p>이 브라우저에만 저장합니다. 설정에서 학습 기록 전체를 백업할 수 있습니다.</p>
          <input type="file" accept=".json" aria-label="모두CBT 회차 백업 불러오기"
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
            <textarea name="record" required aria-label="모두CBT 기록 JSON" placeholder="60문항 학습 기록 JSON을 붙여 넣으세요." />
            <button>기록 저장</button>
          </form>
        </details>
        {error && <p role="status">{error}</p>}
        {record && <>
          <section className="sr-panel sr-stack">
            <div className="sr-between">
              <select aria-label="응시 기록" value={records.indexOf(record)} onChange={e => {
                setIndex(Number(e.target.value));
                setSubject(0);
                setError("");
              }}>
                {records.map((r, i) => <option value={i} key={i}>{r.date} · {r.title}</option>)}
              </select>
              <strong>정답 {questions.length - mistakes.length} · 오답 {mistakes.length}</strong>
              <button onClick={() => {
                const file = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
                const link = document.createElement("a");
                link.href = URL.createObjectURL(file);
                link.download = "modu-" + record.date + ".json";
                link.click();
                setTimeout(() => URL.revokeObjectURL(link.href), 1000);
              }}>이 회차 백업</button>
            </div>
            <div className="sr-actions">
              {["전체", ...subjects].map((name, i) => (
                <button key={name} aria-pressed={i === subject} onClick={() => setSubject(i)}>
                  {name} {list.filter(q => !i || Math.ceil(q.number / 20) === i).length}
                </button>
              ))}
            </div>
            <small>모두CBT 응시 당시 채점·해설 기준입니다. 다시 풀어도 원래 답안은 유지됩니다.</small>
          </section>
          {list.filter(q => !subject || Math.ceil(q.number / 20) === subject).map(q =>
            <Question key={[mode, index, q.number].join("-")} q={q} wrong={wrong} />
          )}
          {!list.some(q => !subject || Math.ceil(q.number / 20) === subject) && <p>오답이 없습니다.</p>}
        </>}
      </>}
    </section>
  );
}

function Question({ q, wrong }: { q: SavedQuestion; wrong: boolean }) {
  const [pick, setPick] = useState(0);
  const reveal = wrong || pick !== 0;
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
          const badge = !reveal ? "" : n === q.answer ? "정답" : n === (pick || q.selected) ? "오답" : "";
          return <button key={n} disabled={reveal} data-result={badge} onClick={() => setPick(n)}>
            <span>{n}.</span>
            {q.choiceImages?.[i]?.map(src => <Figure key={src} src={src} alt="" />)}
            <span>{label}</span> {badge && <b>{badge}</b>}
          </button>;
        })}
      </div>
      {reveal && <div role="status">
        <strong>{pick ? (pick === q.answer ? "정답입니다. " : "오답입니다. ") : ""}
          응시 답 {q.selected}번 · 정답 {q.answer}번</strong>
        {q.tip && <p className="modu-tip">{q.tip}</p>}
        <details open={!wrong}><summary>해설</summary><p>{q.explanation}</p></details>
        {!wrong && <button onClick={() => setPick(0)}>다시 풀기</button>}
      </div>}
    </article>
  );
}

function Figure({ src, alt }: { src: string; alt: string }) {
  // Keep small diagrams at their original dimensions.
  // eslint-disable-next-line @next/next/no-img-element
  return <img loading="lazy" src={src} alt={alt} className="modu-figure" />;
}
