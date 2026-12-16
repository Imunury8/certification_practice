import { existsSync } from "node:fs";
import { lessonVisuals } from "../lib/lessonVisuals";
import assert from "node:assert/strict";
import { test } from "node:test";
import { course, stats } from "../lib/course";
import { dayLabel, empty, grade, parseProgress, review, enabled, importRecord } from "../lib/learning";
import { calculate, formulas } from "../lib/formulas";
import { EXAMS } from "../lib/exams";

test("CBT records survive backup without changing practice results", () => {
  const questions = Array.from({ length: 60 }, (_, i) => ({
    number: i + 1, prompt: "문제", choices: ["가", "나", "다", "라"],
    selected: 1, answer: 2, explanation: "해설",
  }));
  const record = { date: "2026-01-01", title: "연습", questions };
  const images = ["/moducbt/exam-1/diagram.gif"];
  Object.assign(questions[0], { promptImages: images, choiceImages: [[], images, [], []] });
  const data = { ...empty("hazmat-industrial"), modu: [importRecord(JSON.stringify(record))] };
  assert.deepEqual(parseProgress(JSON.stringify(data), data.exam), data);
  questions[0].selected = 0;
  assert.equal(importRecord(JSON.stringify(record)).questions[0].selected, 0);
  const unanswered = { ...data, modu: [importRecord(JSON.stringify(record))] };
  assert.equal(parseProgress(JSON.stringify(unanswered), data.exam).modu![0].questions[0].selected, 0);
  questions[0].selected = 1;
  images[0] = "https://example.org/diagram.gif";
  assert.throws(() => importRecord(JSON.stringify(record)));
  images[0] = "/moducbt/exam-1/diagram.gif";
  assert.throws(() => importRecord(JSON.stringify({ ...record, questions: questions.slice(1) })));
  questions[0].selected = 5;
  assert.throws(() => importRecord(JSON.stringify(record)));
  assert.throws(() => parseProgress(JSON.stringify({ ...data, modu: [record] }), data.exam));
});

test("legacy phenyl choices regain their diagrams without replacing original artwork", () => {
  const questions = Array.from({ length: 60 }, (_, i) => ({
    number: i + 1, prompt: "물질", choices: ["C₆H₅–NH₂", "C₆H₅–OH", "C₆H₅–NO₂", "C₆H₅–Cl"],
    selected: 1, answer: 2, explanation: "해설",
  }));
  const original = [["/moducbt/paper/image.gif"], [], [], []];
  Object.assign(questions[1], { choiceImages: original });
  const data = { ...empty("hazmat-industrial"), modu: [{ date: "2026-01-01", title: "연습", questions }] };
  const restored = parseProgress(JSON.stringify(data), data.exam);
  const saved = restored.modu![0].questions;
  assert.deepEqual(saved[0].choiceImages, ["amino", "hydroxy", "nitro", "chloro"].map(
    group => [`/moducbt/structures/${group}.svg`],
  ));
  assert.deepEqual(saved[1].choiceImages, original);
  assert.deepEqual(parseProgress(JSON.stringify(restored), data.exam), restored);
});

test("course groups cover every lesson and graded question exactly once", () => {
  for (const exam of EXAMS.filter((e) => enabled(e.id))) {
    const c = course(exam.id);
    for (const key of ["lessons", "exercises"] as const) {
      const ids = c[key].map((item) => item.id);
      assert.equal(new Set(ids).size, ids.length);
      assert.deepEqual(c.subjects.flatMap((s) => s[key].map((item) => item.id)).sort(), ids.sort());
    }
    assert.equal(stats(c, empty(exam.id)).accuracy, null);
    assert.equal(stats(c, empty(exam.id)).done, 0);
  }
  assert.equal(enabled("sqlp"), false);
  assert.equal(enabled("infosec-practical"), false);
  assert.equal(course("hazmat-industrial").subjects.length, 3);
  assert.equal(course("fire-manager").exercises.length, 90);
});

test("retries preserve previous errors and count correct attempts in the right subject", () => {
  const c = course("fire-manager"),
    data = empty("fire-manager");
  const key = c.exercises[0].id;
  const wrong = grade(undefined, "대류", false, 123);
  data.results[key] = grade({ ...wrong, memo: "메모" }, "전도", true, 456);
  assert.deepEqual(data.results[key], {
    misses: 1,
    total: 2,
    selected: "대류",
    wrongAt: 123,
    answeredAt: 456,
    reviewed: true,
    memo: "메모",
  });
  assert.equal(stats(c.subjects[0], data).accuracy, 50);
  assert.equal(stats(c.subjects[1], data).attempts, 0);
  assert.equal(grade(data.results[key], "복사", false).reviewed, false);
});

test("progress and exam date survive JSON roundtrip and invalid backups are rejected", () => {
  const p = empty("industrial-safety");
  p.date = "2028-03-01";
  p.notes[course(p.exam).lessons[0].id] = { memo: "복습", status: "학습 완료", star: true };
  const raw = JSON.stringify(p);
  assert.deepEqual(parseProgress(raw, p.exam), p);
  assert.throws(() => parseProgress(raw, "fire-manager"));
  assert.throws(() => parseProgress(raw.replace("학습 완료", "unknown"), p.exam));
  assert.throws(() => parseProgress(raw.replace(p.date, "2027-02-29"), p.exam));
  assert.equal(dayLabel(p.date, "2028-02-28"), "D-2");
  assert.equal(dayLabel(p.date, p.date), "D-Day");
});

test("review intervals grow for repeated recall and reset for forgotten cards", () => {
  const known = review({}, "알고 있음", 0);
  const next = review(known, "알고 있음", 0);
  const unsure = review(next, "헷갈림", 0);
  const missed = review(next, "모름", 0);
  assert.ok(missed.due! < unsure.due! && unsure.due! < known.due! && known.due! < next.due!);
  assert.equal(missed.streak, 0);
  assert.equal(missed.status, "복습 필요");
});

test("calculator converts mL and checks units, zero denominators and integer counts", () => {
  const [molarity] = formulas("hazmat-industrial"),
    [precision] = formulas("bigdata-written");
  assert.equal(calculate(molarity, "0.5", "250"), 2);
  assert.equal(calculate(molarity, "1", "0"), null);
  assert.equal(calculate(precision, "8", "2"), 80);
  assert.equal(calculate(precision, "0", "0"), null);
  assert.equal(calculate(precision, "1.5", "2"), null);
  assert.equal(calculate(formulas("fire-manager")[0], "0.02", "3"), 0.06);
  assert.equal(calculate(formulas("industrial-safety")[0], "12", "6"), 2);
});

test("each study room lesson has a local illustration or a labelled diagram", () => {
  const used = new Set<string>();
  for (const exam of EXAMS.filter(e => enabled(e.id))) {
    for (const lesson of course(exam.id).lessons) {
      if (lesson.imageUrl) {
        assert.ok(existsSync("public" + lesson.imageUrl), lesson.term);
        assert.ok(lesson.imageAlt, lesson.term);
      } else {
        const visual = lessonVisuals[lesson.term];
        assert.ok(visual && visual.every(value => value.trim()), lesson.term);
        used.add(lesson.term);
      }
    }
  }
  assert.deepEqual([...used].sort(), Object.keys(lessonVisuals).sort());
});

test("2027 fire manager syllabus keeps the original progress keys and separates both stages", () => {
  const c = course("fire-manager");
  assert.deepEqual(
    c.subjects.map((s) => s.name),
    [
      "1차 · 소방안전관리론",
      "1차 · 소방기계 점검실무",
      "1차 · 소방전기 점검실무",
      "1차 · 소방 관계 법령",
      "2차 · 소방시설등 점검실무",
      "2차 · 소방시설등 관리실무",
    ],
  );
  assert.deepEqual(
    c.subjects.map((s) => s.outline?.chapters?.length),
    [4, 3, 5, 6, 3, 2],
  );
  const hazard = c.subjects[0].outline?.chapters?.find((ch) => ch.title === "위험물");
  assert.equal(hazard?.description, "위험물 안전관리");
  for (const subject of c.subjects) {
    const mapped = subject.outline?.chapters?.flatMap((ch) => ch.items.map((item) => item.term));
    assert.deepEqual(mapped?.sort(), subject.lessons.map((l) => l.term).sort());
  }
  const data = empty("fire-manager");
  data.notes['["fire-manager","fm-management","전도"]'] = { status: "학습 완료", star: true };
  assert.equal(c.lessons.length, 30);
  assert.equal(stats(c, parseProgress(JSON.stringify(data), data.exam)).done, 1);
  assert.equal(stats(c.subjects[0], data).percent, 10);
});
