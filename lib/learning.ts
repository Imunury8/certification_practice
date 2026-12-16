import type { ExamId } from "./types";
import { choiceDiagrams } from "./choiceDiagrams";
import { localDateKey, isValidDateKey } from "./studyPlanner";

export const statuses = ["미학습", "학습 중", "복습 필요", "학습 완료"] as const;
export type Status = (typeof statuses)[number];
export interface Note {
  status?: Status;
  star?: boolean;
  memo?: string;
  studied?: number;
  known?: boolean;
  due?: number;
  streak?: number;
  reviews?: number;
}
export interface Result {
  total: number;
  misses: number;
  answeredAt?: number;
  wrongAt?: number;
  selected?: string;
  reviewed?: boolean;
  memo?: string;
}
export interface SavedQuestion {
  promptImages?: string[];
  choiceImages?: string[][];
  number: number;
  prompt: string;
  choices: string[];
  // Zero preserves an unanswered question from an imported attempt.
  selected: number;
  answer: number;
  explanation: string;
  tip?: string;
}
export interface ExamRecord {
  date: string;
  dateKind?: "captured";
  title: string;
  questions: SavedQuestion[];
}
export interface Progress {
  modu?: ExamRecord[];
  exam: ExamId;
  version: 1;
  date: string;
  notes: Record<string, Note>;
  results: Record<string, Result>;
}
export function enabled(id: ExamId) {
  return id !== "sqlp" && id !== "infosec-practical";
}
export function empty(exam: ExamId): Progress {
  return { exam, version: 1, date: "", notes: {}, results: {} };
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function recordQuestionCount(exam: ExamId): number {
  return exam === "industrial-safety" ? 120 : 60;
}
function isRecordSet(value: unknown, expectedQuestions?: number): value is ExamRecord {
  const images = (paths: unknown) => Array.isArray(paths) && paths.every(path =>
    typeof path === "string" && /^\/moducbt\/[\w-]+\/[\w-]+\.(gif|png|webp|jpg|svg)$/i.test(path));
  const text = (v: unknown) => typeof v === "string" && !!v.trim();
  const option = (v: unknown) => count(v) && v >= 1 && v <= 4;
  return object(value) && typeof value.date === "string" && isValidDateKey(value.date) &&
    (value.dateKind === undefined || value.dateKind === "captured") &&
    text(value.title) && Array.isArray(value.questions) &&
    (expectedQuestions === undefined ? [60, 120].includes(value.questions.length) : value.questions.length === expectedQuestions) &&
    value.questions.every((q, i) => object(q) && q.number === i + 1 &&
      (q.promptImages === undefined || images(q.promptImages)) &&
      (q.choiceImages === undefined || (Array.isArray(q.choiceImages) &&
        q.choiceImages.length === 4 && q.choiceImages.every(images))) &&
      text(q.prompt) && text(q.explanation) && (q.tip === undefined || text(q.tip)) &&
      Array.isArray(q.choices) && q.choices.length === 4 && q.choices.every(text) &&
      (q.selected === 0 || option(q.selected)) && option(q.answer));
}
export function importRecord(raw: string, expectedQuestions?: number): ExamRecord {
  const record: unknown = JSON.parse(raw);
  if (!isRecordSet(record, expectedQuestions)) throw Error("Invalid exam record");
  return record;
}
function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value < 8640000000000000;
}
function validFields(record: Record<string, unknown>, numbers: string[], flags: string[]) {
  return (
    numbers.every((k) => !(k in record) || count(record[k])) &&
    flags.every((k) => !(k in record) || typeof record[k] === "boolean") &&
    (!("memo" in record) || typeof record.memo === "string")
  );
}
export function parseProgress(raw: string, exam: ExamId): Progress {
  const data: unknown = JSON.parse(raw);
  if (
    !object(data) ||
    data.version !== 1 ||
    data.exam !== exam ||
    ("modu" in data && (!Array.isArray(data.modu) || !data.modu.every(record => isRecordSet(record, recordQuestionCount(exam))))) ||
    !(data.date === "" || isValidDateKey(data.date)) ||
    !object(data.notes) ||
    !object(data.results) ||
    !Object.values(data.notes).every(
      (n) =>
        object(n) &&
        validFields(n, ["studied", "due", "reviews", "streak"], ["star", "known"]) &&
        (!("status" in n) || statuses.some((s) => s === n.status)),
    ) ||
    !Object.values(data.results).every(
      (r) =>
        object(r) &&
        count(r.total) &&
        count(r.misses) &&
        r.total >= r.misses &&
        validFields(r, ["answeredAt", "wrongAt"], ["reviewed"]) &&
        (!r.misses || (count(r.wrongAt) && typeof r.selected === "string")),
    )
  ) {
    throw Error("Invalid progress");
  }
  const progress = data as unknown as Progress;
  // Older imports stored the substituent and benzene ring as a condensed formula.
  if (exam === "hazmat-industrial") {
    for (const record of progress.modu ?? []) {
      for (const q of record.questions) {
        if (q.choiceImages || !q.choices.some(label => label.startsWith("C₆H₅–"))) continue;
        q.choiceImages = q.choices.map(label => choiceDiagrams(label));
      }
    }
  }
  return progress;
}
const key = (id: ExamId) => "learning:v1:" + id;
export function snapshot(id: ExamId) {
  try {
    return localStorage.getItem(key(id));
  } catch {
    return "unavailable";
  }
}
export function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("learning", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("learning", refresh);
  };
}
export function save(exam: ExamId, change: (data: Progress) => Progress) {
  if (!enabled(exam)) return;
  try {
    const raw = snapshot(exam);
    const next = change(raw === null ? empty(exam) : parseProgress(raw, exam));
    localStorage.setItem(key(exam), JSON.stringify(next));
    window.dispatchEvent(new Event("learning"));
  } catch {
    window.alert("학습 기록을 저장하지 못했습니다. 브라우저 저장 권한과 남은 공간을 확인하세요.");
  }
}
export function grade(
  previous: Result | undefined,
  selected: string,
  correct: boolean,
  now = Date.now(),
): Result {
  return {
    ...previous,
    total: (previous?.total ?? 0) + 1,
    answeredAt: now,
    misses: (previous?.misses ?? 0) + Number(!correct),
    reviewed: correct,
    ...(!correct && { wrongAt: now, selected }),
  };
}
export function recordAnswer(exam: ExamId, id: string, selected: string, correct: boolean) {
  save(exam, (data) => {
    data.results[id] = grade(data.results[id], selected, correct);
    return data;
  });
}
export const ratings = ["모름", "헷갈림", "알고 있음"] as const;
export function review(note: Note, rating: (typeof ratings)[number], now = Date.now()): Note {
  const known = rating === "알고 있음";
  const streak = known ? (note.streak ?? 0) + 1 : 0;
  const minutes = known ? [1, 3, 7, 14, 30][Math.min(streak - 1, 4)] * 1440 : rating === "모름" ? 10 : 60;
  return {
    ...note,
    known,
    streak,
    reviews: (note.reviews ?? 0) + 1,
    studied: now,
    status: known ? "학습 완료" : "복습 필요",
    due: now + minutes * 60000,
  };
}
export function dayLabel(date: string, today = localDateKey()) {
  if (!date) return "시험일 설정";
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  return days === 0 ? "D-Day" : days > 0 ? "D-" + days : "D+" + -days;
}
