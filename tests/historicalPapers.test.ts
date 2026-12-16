import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { HAZMAT_PAPER_BANKS, notebookPapers, paperMistake } from "../lib/examNotebook";
import { empty, importRecord, parseProgress } from "../lib/learning";

const history = HAZMAT_PAPER_BANKS.filter(p => p.year === 2024 || p.year === 2023);
const answerKeys: Record<string, string> = {
  "2024-3": "624485d359118909f5e25e9cd7175357e94523956d8f8235f69fd0f5a3eef3d6",
  "2024-2": "0f44d3eb9a8c6212de6c0c00e42065663c63e8b064f81480ebec000c665e6def",
  "2024-1": "e7e0a4f10937b34bf8dac09eb490e5832a36edaef6204ecbf722ff14d2ae581d",
  "2023-4": "8057cb786dc7db8c3515fc201ea83b924acba63b480700fd7dbb5c04be1d1a14",
  "2023-2": "9995aa9841fbd4184524de7e2ce262570b0f66359725aa3a569d58c581229cb8",
  "2023-1": "56fe00176117e955da624980510dc9ceb906c81ffdff35a54200bf3304c4b283",
};

test("all six 2024–2023 papers preserve 360 questions, 1440 choices and the source answer order", () => {
  assert.equal(history.length, 6);
  for (const paper of history) {
    const id = `${paper.year}-${paper.round}`;
    assert.equal(paper.questions.length, 60, id);
    assert.ok(answerKeys[id], id);
    assert.equal(createHash("sha256").update(paper.questions.map(q => q.answer).join(",")).digest("hex"), answerKeys[id]);
    for (const [i, q] of paper.questions.entries()) {
      assert.equal(q.number, i + 1);
      assert.ok(q.prompt.trim() && q.explanation.trim(), `${id}/${q.number}`);
      assert.equal(q.choices.length, 4);
      assert.ok(q.choices.every(c => c.trim()));
      assert.ok(q.answer >= 1 && q.answer <= 4 && Number.isInteger(q.answer));
      assert.ok(!Object.hasOwn(q, "selected"));
      assert.ok(!/\\[a-zA-Z]+/.test([q.prompt, ...q.choices, q.explanation].join("")));
    }
    for (const field of ["date", "takenAt", "sourceUrl", "sourceTitle", "summary"]) assert.ok(!Object.hasOwn(paper, field));
    assert.ok(!JSON.stringify(paper).includes("/history/detail"));
  }
});

test("all nine tank, phase-change and structure diagrams have valid local SVG files", () => {
  let images = 0;
  for (const paper of history) {
    const paths = paper.questions.flatMap(q => [...q.promptImages, ...q.choiceImages.flat()]);
    assert.deepEqual(paths.sort(), paper.assets.map(a => a.path).sort());
    images += paths.length;
    for (const asset of paper.assets) {
      assert.match(asset.path, /^\/moducbt\/hazmat-202[34]-[1-4]\/q\d{2}-(?:prompt-\d|choice-\d-\d)\.svg$/);
      const svg = readFileSync(resolve(__dirname, "../public", "." + asset.path));
      assert.equal(createHash("sha256").update(svg).digest("hex"), asset.sha256);
      assert.match(svg.toString(), /^<svg\s/);
      assert.ok(!/<(?:script|foreignObject|iframe|image)\b|\son[a-z]+\s*=/i.test(svg.toString()));
    }
  }
  assert.equal(images, 9);
});

test("local papers are usable offline and imported unanswered responses stay unanswered", () => {
  const data = empty("hazmat-industrial");
  const papers = notebookPapers(data);
  assert.deepEqual(papers.map(p => p.title), ["2026년 1회차", "2024년 3회차", "2024년 2회차", "2024년 1회차", "2023년 4회차", "2023년 2회차", "2023년 1회차"]);
  assert.equal(papers.flatMap(p => p.questions).length, 420);
  assert.equal(new Set(papers.map(p => p.id)).size, 7);
  const bank = history.find(p => p.year === 2023 && p.round === 2)!;
  const attempt = { date: "2026-01-01", title: bank.title, questions: bank.questions.map((q, i) => ({ ...q, selected: i ? q.answer : 0 })) };
  data.modu = [importRecord(JSON.stringify(attempt))];
  const restored = parseProgress(JSON.stringify(data), data.exam);
  const imported = notebookPapers(restored).find(p => p.date)!;
  assert.equal(imported.questions[0].selected, 0);
  assert.equal(paperMistake(imported.questions[0]), false);
  assert.equal(notebookPapers(restored).filter(p => p.title.includes("2023년 2회차")).length, 1);
});
