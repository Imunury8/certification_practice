import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { SAFETY_PAPER_BANKS, notebookPapers, notebookSubjects, paperLabel, paperMistake, paperQuestionKey } from "../lib/examNotebook";
import { empty, grade, importRecord, parseProgress } from "../lib/learning";

test("2026 safety papers preserve 240 questions, 960 choices and source answers without personal history", () => {
  const hashes = [
    "fc706147ec2398cc1c8f097e0db246ab18407653752f53a4ec27246851604217",
    "fff00d51ea305d6631a7d07366d8ce13554f65712b899ab1d77bc8b8fad0b187",
  ];
  assert.equal(SAFETY_PAPER_BANKS.length, 2);
  SAFETY_PAPER_BANKS.forEach((paper, index) => {
    assert.equal(paper.year, 2026);
    assert.equal(paper.round, 2 - index);
    assert.equal(paper.questions.length, 120);
    assert.equal(createHash("sha256").update(paper.questions.map(q => q.answer).join(",")).digest("hex"), hashes[index]);
    paper.questions.forEach((q, i) => {
      assert.equal(q.number, i + 1);
      assert.ok(q.prompt.trim() && q.explanation.trim());
      assert.equal(q.choices.length, 4);
      assert.ok(q.choices.every(c => c.trim()));
      assert.ok(Number.isInteger(q.answer) && q.answer >= 1 && q.answer <= 4);
      assert.ok(!Object.hasOwn(q, "selected"));
      assert.ok(!/\\[a-zA-Z]+/.test([q.prompt, ...q.choices, q.explanation].join("")));
    });
    for (const field of ["date", "dateKind", "takenAt", "sourceUrl", "summary"]) assert.ok(!Object.hasOwn(paper, field));
    assert.ok(!JSON.stringify(paper).includes("/history/detail"));
    assert.match(paper.sourceNotice, /복원·재구성/);
  });
});

test("all 14 safety diagrams and image choices have original local bytes and positions", () => {
  let total = 0;
  for (const paper of SAFETY_PAPER_BANKS) {
    const paths = paper.questions.flatMap(q => [...q.promptImages, ...q.choiceImages.flat()]);
    assert.deepEqual(paths.sort(), paper.assets.map(a => a.path).sort());
    total += paths.length;
    for (const asset of paper.assets) {
      assert.match(asset.path, /^\/moducbt\/safety-2026-[12]\/q\d{3}-(?:prompt-\d|choice-\d-\d)\.(svg|gif|png)$/);
      const bytes = readFileSync(resolve(__dirname, "../public", "." + asset.path));
      assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
      if (asset.path.endsWith(".svg")) {
        assert.match(bytes.toString(), /^<svg\s/);
        assert.ok(!/<(?:script|foreignObject|iframe|image)\b|\son[a-z]+\s*=/i.test(bytes.toString()));
      } else {
        assert.ok(bytes.subarray(0, 3).toString() === "GIF" || bytes.subarray(1, 4).toString() === "PNG");
      }
    }
    const imageChoices = paper.questions[paper.round === 1 ? 28 : 5];
    assert.ok(imageChoices.choiceImages.every(images => images.length === 1));
  }
  assert.equal(total, 14);
});

test("safety notebooks use six subjects and remain separate from 60-question hazmat papers", () => {
  const safety = notebookPapers(empty("industrial-safety"));
  assert.deepEqual(safety.map(p => p.title), ["2026년 2회차", "2026년 1회차"]);
  assert.equal(notebookSubjects("industrial-safety").length, 6);
  for (const paper of safety) {
    for (let subject = 1; subject <= 6; subject++) {
      assert.equal(paper.questions.filter(q => Math.ceil(q.number / 20) === subject).length, 20);
    }
  }
  assert.notEqual(paperQuestionKey(safety[1], 1), paperQuestionKey(notebookPapers(empty("hazmat-industrial"))[0], 1));
});

test("120-question learning snapshots retain captured dates, unanswered questions and review results", () => {
  const paper = SAFETY_PAPER_BANKS[0];
  const data = empty("industrial-safety");
  const record = { date: "2026-01-01", dateKind: "captured", title: paper.title,
    questions: paper.questions.map((q, i) => ({ ...q, selected: i >= 38 ? 0 : i % 2 ? q.answer : q.answer % 4 + 1 })) };
  data.modu = [importRecord(JSON.stringify(record), 120)];
  let restored = parseProgress(JSON.stringify(data), data.exam);
  const snapshot = notebookPapers(restored)[0];
  assert.equal(notebookPapers(restored).length, 2);
  assert.equal(paperLabel(snapshot), "가져온 날짜 2026-01-01 · 2026년 2회차");
  assert.equal(snapshot.questions.filter(q => !q.selected).length, 82);
  assert.equal(snapshot.questions.filter(q => paperMistake(q)).length, 19);
  const key = paperQuestionKey(snapshot, 1);
  restored.results[key] = grade(undefined, String(snapshot.questions[0].answer), true, 123);
  restored = parseProgress(JSON.stringify(restored), restored.exam);
  assert.equal(paperMistake(snapshot.questions[0], restored.results[key]), false);
  assert.equal(restored.modu![0].questions[0].selected, record.questions[0].selected);
  assert.throws(() => importRecord(JSON.stringify(record), 60));
  assert.throws(() => parseProgress(JSON.stringify({ ...data, exam: "hazmat-industrial" }), "hazmat-industrial"));
  assert.throws(() => importRecord(JSON.stringify({ ...record, questions: record.questions.slice(1) })));
  assert.throws(() => importRecord(JSON.stringify({ ...record, dateKind: "invented" })));
});
