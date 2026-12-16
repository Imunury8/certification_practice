import hazmat2026 from "../data/moducbt/hazmat-2026-1.json";
import hazmat2024Round3 from "../data/moducbt/hazmat-2024-3.json";
import hazmat2024Round2 from "../data/moducbt/hazmat-2024-2.json";
import hazmat2024Round1 from "../data/moducbt/hazmat-2024-1.json";
import hazmat2023Round4 from "../data/moducbt/hazmat-2023-4.json";
import hazmat2023Round2 from "../data/moducbt/hazmat-2023-2.json";
import hazmat2023Round1 from "../data/moducbt/hazmat-2023-1.json";
import type { Progress, Result, SavedQuestion } from "./learning";

export const HAZMAT_PAPER_BANKS = [
  hazmat2026, hazmat2024Round3, hazmat2024Round2, hazmat2024Round1,
  hazmat2023Round4, hazmat2023Round2, hazmat2023Round1,
];

export interface NotebookPaper {
  id: string;
  date?: string;
  title: string;
  questions: (Omit<SavedQuestion, "selected"> & { selected?: number })[];
}

export function paperTitle(title: string): string {
  const match = title.normalize("NFKC").match(/(?:^|\D)((?:19|20)\d{2}|\d{2})\s*년\s*(\d{1,2})\s*회(?:차)?/);
  if (!match) return title.trim();
  const year = Number(match[1]);
  return `${year < 100 ? (year >= 70 ? 1900 : 2000) + year : year}년 ${Number(match[2])}회차`;
}

export function paperLabel(paper: Pick<NotebookPaper, "date" | "title">): string {
  return [paper.date, paperTitle(paper.title)].filter(Boolean).join(" · ");
}

export function notebookPapers(data: Progress): NotebookPaper[] {
  const saved = (data.modu ?? []).map(record => ({
    ...record,
    id: JSON.stringify(["record", data.exam, record.date, record.title]),
  }));
  if (data.exam !== "hazmat-industrial") return saved;
  // Older imported attempts remain readable; a fresh browser can use the local bank immediately.
  const imported = new Set(saved.map(record => paperTitle(record.title)));
  const papers: NotebookPaper[] = HAZMAT_PAPER_BANKS.map(bank => ({
    id: `hazmat-industrial:${bank.year}:${bank.round}`,
    title: paperTitle(bank.title),
    questions: bank.questions,
  }));
  return [...saved, ...papers.filter(paper => !imported.has(paper.title))];
}

export function paperQuestionKey(paper: NotebookPaper, number: number): string {
  return JSON.stringify(["exam-paper", paper.id, number]);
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
