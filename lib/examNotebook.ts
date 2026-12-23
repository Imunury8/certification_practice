import hazmat2026 from "../data/moducbt/hazmat-2026-1.json";
import hazmat2024Round3 from "../data/moducbt/hazmat-2024-3.json";
import hazmat2024Round2 from "../data/moducbt/hazmat-2024-2.json";
import hazmat2024Round1 from "../data/moducbt/hazmat-2024-1.json";
import hazmat2023Round4 from "../data/moducbt/hazmat-2023-4.json";
import hazmat2023Round2 from "../data/moducbt/hazmat-2023-2.json";
import hazmat2023Round1 from "../data/moducbt/hazmat-2023-1.json";
import safety2026Round2 from "../data/moducbt/safety-2026-2.json";
import safety2026Round1 from "../data/moducbt/safety-2026-1.json";
import safety2025Round3 from "../data/moducbt/safety-2025-3.json";
import safety2025Round2 from "../data/moducbt/safety-2025-2.json";
import type { Progress, Result, SavedQuestion } from "./learning";
import type { ExamId } from "./types";
import { localDateKey } from "./studyPlanner";

export const HAZMAT_PAPER_BANKS = [
  hazmat2026, hazmat2024Round3, hazmat2024Round2, hazmat2024Round1,
  hazmat2023Round4, hazmat2023Round2, hazmat2023Round1,
];
export const SAFETY_PAPER_BANKS = [safety2026Round2, safety2026Round1, safety2025Round3, safety2025Round2];

export function supportsExamPapers(exam: ExamId): boolean {
  return exam === "hazmat-industrial" || exam === "industrial-safety";
}

export function notebookSubjects(exam: ExamId): string[] {
  return exam === "industrial-safety"
    ? ["산업재해 예방 및 안전보건교육", "인간공학 및 위험성 평가·관리", "기계·기구 및 설비 안전 관리",
      "전기설비 안전 관리", "화학설비 안전 관리", "건설공사 안전 관리"]
    : ["물질의 물리·화학적 성질", "화재예방과 소화방법", "위험물의 성질과 취급"];
}

export interface NotebookPaper {
  id: string;
  date?: string;
  dateKind?: "captured";
  lastSolved?: string;
  title: string;
  questions: (Omit<SavedQuestion, "selected"> & { selected?: number })[];
}

export function paperTitle(title: string): string {
  const match = title.normalize("NFKC").match(/(?:^|\D)((?:19|20)\d{2}|\d{2})\s*년\s*(\d{1,2})\s*회(?:차)?/);
  if (!match) return title.trim();
  const year = Number(match[1]);
  return `${year < 100 ? (year >= 70 ? 1900 : 2000) + year : year}년 ${Number(match[2])}회차`;
}

export function paperLabel(paper: Pick<NotebookPaper, "date" | "dateKind" | "title" | "lastSolved">): string {
  const title = paperTitle(paper.title).replace(/회차$/, "회 문제");
  const date = paper.lastSolved ?? (paper.dateKind === "captured" ? undefined : paper.date);
  return date ? `${title} - ${date}` : title;
}

export function notebookPapers(data: Progress): NotebookPaper[] {
  const saved = (data.modu ?? []).map(record => ({
    ...record,
    id: JSON.stringify(["record", data.exam, record.date, record.title]),
  }));
  if (!supportsExamPapers(data.exam)) return saved;
  // Older imported attempts remain readable; a fresh browser can use the local bank immediately.
  const imported = new Set(saved.map(record => paperTitle(record.title)));
  const banks = data.exam === "industrial-safety" ? SAFETY_PAPER_BANKS : HAZMAT_PAPER_BANKS;
  const papers: NotebookPaper[] = banks.map(bank => ({
    id: `${data.exam}:${bank.year}:${bank.round}`,
    title: paperTitle(bank.title),
    questions: bank.questions,
  }));
  return [...saved, ...papers.filter(paper => !imported.has(paper.title))];
}

export function paperQuestionKey(paper: NotebookPaper, number: number): string {
  return JSON.stringify(["exam-paper", paper.id, number]);
}

export function recentPapers(data: Progress): NotebookPaper[] {
  const ranked = notebookPapers(data).map(paper => {
    let latest = 0;
    const entries = paper.questions.map(question => {
      const result = data.results[paperQuestionKey(paper, question.number)];
      const time = result?.answeredAt ?? result?.wrongAt ?? 0;
      latest = Math.max(latest, time);
      return { question, time, answered: Boolean(paperChoice(question, result)) };
    });
    entries.sort((a, b) => b.time - a.time || Number(b.answered) - Number(a.answered)
      || a.question.number - b.question.number);
    const lastSolved = latest ? localDateKey(new Date(latest)) : undefined;
    return { latest, paper: { ...paper, lastSolved, questions: entries.map(entry => entry.question) } };
  });
  return ranked.sort((a, b) => b.latest - a.latest).map(entry => entry.paper);
}

export function paperChoice(question: NotebookPaper["questions"][number], result?: Result): number {
  if (!result?.total) return question.selected ?? 0;
  if (result.reviewed) return question.answer;
  const selected = Number(result.selected);
  return Number.isInteger(selected) && selected >= 1 && selected <= 4 ? selected : 0;
}

export function paperMistake(question: NotebookPaper["questions"][number], result?: Result): boolean {
  const choice = paperChoice(question, result);
  return choice > 0 && choice !== question.answer;
}
