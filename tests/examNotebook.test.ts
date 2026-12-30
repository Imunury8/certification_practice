import assert from "node:assert/strict";
import { test } from "node:test";
import { HAZMAT_PAPER_BANKS, notebookPapers, paperChoice, paperLabel, paperMistake, paperQuestionKey, paperTitle } from "../lib/examNotebook";
import { empty, grade, parseProgress } from "../lib/learning";
import { recentPapers } from "../lib/examNotebook";
import { examText } from "../lib/examText";

test("render legacy notebook formulas without changing plain text", () => {
  assert.equal(examText("\\rm Halon\\ 1301 에 대한 설명"), "Halon 1301에 대한 설명");
  assert.equal(examText("100{}^°C 에서도 압력을"), "100°C에서도 압력을");
  assert.equal(examText("25{}^{\\circ}\\mathrm{C}"), "25°C");
  assert.equal(examText("\\frac{\\mathrm{H_2O}}{10^{−3}}"), "(H₂O)/(10⁻³)");
  assert.equal(examText("SO_{4}^{2-}"), "SO₄²⁻");
  assert.equal(examText("기체 비중은 공기보다 크다."), "기체 비중은 공기보다 크다.");
});

test("recent answers rank papers and questions while preserving old results and bank order", () => {
  const data = empty("hazmat-industrial");
  const [first, second] = notebookPapers(data);
  data.results[paperQuestionKey(first, 1)] = grade(undefined, "1", false, 20);
  data.results[paperQuestionKey(second, 9)] = { total: 1, misses: 1, wrongAt: 10, selected: "2" };
  data.results[paperQuestionKey(second, 7)] = { total: 1, misses: 0, reviewed: true };
  data.results[paperQuestionKey(second, 31)] = grade(undefined, "1", true, 30);
  const [recent] = recentPapers(parseProgress(JSON.stringify(data), data.exam));
  assert.equal(recent.id, second.id);
  assert.deepEqual(recent.questions.slice(0, 5).map(q => q.number), [31, 9, 7, 1, 2]);
  assert.equal(second.questions[0].number, 1);
});

test("round names use the same year and round format without rewriting saved titles", () => {
  const record = { date: "2026-01-01", title: "위험물산업기사 필기 · 2026년 1회차" };
  assert.equal(paperLabel(record), "2026년 1회 문제 - 2026-01-01");
  assert.equal(record.title, "위험물산업기사 필기 · 2026년 1회차");
  assert.equal(paperLabel({ date: "2026-01-02", title: "2025년 3회 · 14:12" }), "2025년 3회 문제 - 2026-01-02");
  assert.equal(paperTitle("[위험물산업기사 필기] 26년 01회차"), "2026년 1회차");
  assert.equal(paperTitle("99년 2회"), "1999년 2회차");
  assert.equal(paperLabel({ title: "2026년 1회차" }), "2026년 1회 문제");
  assert.equal(paperTitle("  직접 작성한 모의고사  "), "직접 작성한 모의고사");
});

test("CBT labels show the latest local answer date across questions", () => {
  const data = empty("industrial-safety");
  const [paper] = notebookPapers(data);
  data.results[paperQuestionKey(paper, 2)] = grade(undefined, "1", true, new Date(2026, 11, 17, 1).getTime());
  data.results[paperQuestionKey(paper, 3)] = grade(undefined, "2", false, new Date(2026, 11, 16, 22).getTime());
  assert.equal(paperLabel(recentPapers(data)[0]), "2026년 2회 문제 - 2026-12-17");
});

test("a new browser can practice every local paper without an imported attempt", () => {
  const papers = notebookPapers(empty("hazmat-industrial"));
  assert.equal(papers.length, HAZMAT_PAPER_BANKS.length);
  assert.equal(papers[0].title, "2026년 1회차");
  assert.equal(papers[0].date, undefined);
  assert.equal(papers[0].questions.length, 60);
  for (const q of papers.flatMap(paper => paper.questions)) {
    assert.equal(paperChoice(q), 0);
    assert.equal(paperMistake(q), false);
  }
  assert.equal(notebookPapers(empty("fire-manager")).length, 0);
});

test("existing attempts take precedence over the matching local bank and stay intact", () => {
  const data = empty("hazmat-industrial");
  const source = notebookPapers(data)[0];
  const questions = source.questions.map((q, i) => ({ ...q, selected: i % 4 ? q.answer : q.answer % 4 + 1 }));
  data.modu = [{ date: "2026-01-01", title: "위험물산업기사 필기 · 2026년 1회차", questions }];
  const before = JSON.stringify(data);
  const papers = notebookPapers(data);
  assert.equal(papers.length, HAZMAT_PAPER_BANKS.length);
  assert.equal(papers.filter(paper => paperTitle(paper.title) === "2026년 1회차").length, 1);
  assert.equal(papers[0].date, "2026-01-01");
  assert.equal(papers[0].questions.filter(q => paperMistake(q)).length, 15);
  assert.equal(JSON.stringify(data), before);
  data.modu.push({ ...data.modu[0], date: "2026-01-02" });
  const [first, second] = notebookPapers(data);
  assert.notEqual(paperQuestionKey(first, 1), paperQuestionKey(second, 1));
  assert.notEqual(paperQuestionKey(first, 1), paperQuestionKey(first, 2));
});

test("native grading persists mistakes across reloads and correct reviews clear the notebook", () => {
  const data = empty("hazmat-industrial");
  const paper = notebookPapers(data)[0];
  const q = paper.questions[0];
  const key = paperQuestionKey(paper, q.number);
  const wrong = q.answer % 4 + 1;
  data.results[key] = grade(undefined, String(wrong), false, 1);
  const restored = parseProgress(JSON.stringify(data), data.exam);
  const restoredPaper = notebookPapers(restored)[0];
  assert.equal(paperQuestionKey(restoredPaper, q.number), key);
  assert.equal(paperChoice(q, restored.results[key]), wrong);
  assert.equal(paperMistake(q, restored.results[key]), true);
  restored.results[key] = grade(restored.results[key], String(q.answer), true, 2);
  assert.equal(paperChoice(q, restored.results[key]), q.answer);
  assert.equal(paperMistake(q, restored.results[key]), false);
  assert.equal(q.selected, undefined);
  assert.equal(restored.results[key].total, 2);
  assert.equal(restored.results[key].misses, 1);
});

test("a paper follows the latest answer in either direction while keeping the imported attempt", () => {
  let data = empty("hazmat-industrial");
  const source = notebookPapers(data)[0];
  const questions = source.questions.map(q => ({ ...q, selected: q.answer }));
  data.modu = [{ date: "2026-01-01", title: source.title, questions }];
  const [paper] = notebookPapers(data);
  const q = paper.questions[0];
  const id = paperQuestionKey(paper, q.number);
  const wrong = q.answer % 4 + 1;
  for (const choice of [wrong, q.answer, wrong, q.answer]) {
    data.results[id] = grade(data.results[id], String(choice), choice === q.answer);
    data = parseProgress(JSON.stringify(data), data.exam);
    const [saved] = notebookPapers(data);
    assert.equal(paperChoice(saved.questions[0], data.results[id]), choice);
    const mistakes = saved.questions.filter(item => paperMistake(item, data.results[paperQuestionKey(saved, item.number)]));
    assert.deepEqual(mistakes.map(item => item.number), choice === q.answer ? [] : [q.number]);
    assert.equal(saved.questions[0].selected, q.answer);
  }
});
