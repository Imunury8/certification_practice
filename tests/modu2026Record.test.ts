import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import paper from "../data/moducbt/hazmat-2026-1.json";
import { empty, importRecord, parseProgress } from "../lib/learning";

test("the public 2026 round 1 bank preserves 60 questions and 240 choices without personal attempts", () => {
  assert.equal(paper.year, 2026);
  assert.equal(paper.round, 1);
  assert.equal(paper.sourceSite, "https://www.moducbt.com");
  for (const key of ["date", "takenAt", "sourceUrl", "sourceTitle", "summary"]) {
    assert.ok(!Object.hasOwn(paper, key), key);
  }
  assert.equal(paper.questions.length, 60);
  assert.equal(new Set(paper.questions.map(q => q.prompt)).size, 60);
  for (const [i, q] of paper.questions.entries()) {
    assert.equal(q.number, i + 1);
    assert.ok(q.prompt.trim() && q.explanation.trim(), String(q.number));
    assert.equal(q.choices.length, 4);
    assert.ok(q.choices.every(c => c.trim()));
    assert.ok(!Object.hasOwn(q, "selected"));
    assert.ok(Number.isInteger(q.answer) && q.answer >= 1 && q.answer <= 4);
    assert.ok(!/[\\_^{}]/.test([q.prompt, ...q.choices, q.explanation].join("")), String(q.number));
  }
  assert.ok(!JSON.stringify(paper).includes("/history/detail"));
});

test("all 13 source images are stored locally with their original bytes and choice positions", () => {
  const referenced = paper.questions.flatMap(q => [...q.promptImages, ...q.choiceImages.flat()]);
  assert.equal(referenced.length, 13);
  assert.deepEqual([...referenced].sort(), paper.assets.map(a => a.path).sort());
  for (const asset of paper.assets) {
    assert.match(asset.path, /^\/moducbt\/hazmat-2026-1\/q\d{2}-(?:prompt-\d|choice-\d-\d)\.gif$/);
    assert.ok(asset.sourceUrl.startsWith("https://dxw2azlbq2ays.cloudfront.net/mcq-past-exam/"));
    const bytes = readFileSync(resolve(__dirname, "../public", "." + asset.path));
    assert.match(bytes.subarray(0, 6).toString(), /^GIF8[79]a$/);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
  }
  assert.deepEqual(paper.questions.filter(q => q.promptImages.length).map(q => q.number), [3]);
  assert.deepEqual(paper.questions.filter(q => q.choiceImages.flat().length).map(q => q.number), [10, 18, 52]);
  assert.equal(paper.questions[9].choices[2], "atm·L/(mol·K)");
  assert.equal(paper.questions[17].choices[1], "K = [CH₃OH]/([CO][H₂]²)");
  assert.equal(paper.questions[51].choices[3], "벤즈알데히드 (C₆H₅–CHO)");
});

test("a simulated attempt survives notebook import and backup without losing source cautions", () => {
  const record = {
    date: "2026-01-01", title: paper.title,
    questions: paper.questions.map((q, i) => ({ ...q, selected: i % 4 + 1 })),
  };
  assert.deepEqual(importRecord(JSON.stringify(record)), record);
  const progress = { ...empty("hazmat-industrial"), modu: [record] };
  assert.deepEqual(parseProgress(JSON.stringify(progress), "hazmat-industrial").modu?.[0], record);
  assert.ok(record.questions[1].choices.every(c => c.includes("밑줄(")));
  assert.match(record.questions[31].explanation, /출제 당시 법령/);
  assert.match(record.questions[56].prompt, /옥내저장소/);
  assert.match(record.questions[56].explanation, /옥외저장소/);
  assert.match(record.questions[56].tip ?? "", /원문/);
});
