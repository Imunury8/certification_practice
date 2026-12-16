import type { ExamId } from "./types";

export interface Formula {
  title: string;
  expression: string;
  inputs: [string, string];
  example: [number, number];
  unit: string;
  tip: string;
  source: string;
  calculate: (a: number, b: number) => number;
}
const electricity = "https://openstax.org/books/physics/pages/19-key-equations";
const metrics =
  "https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall?hl=ko";
const current: Formula = {
  title: "옴의 법칙 · 전류",
  expression: "I = V / R",
  inputs: ["전압 V (V)", "저항 R (Ω)"],
  example: [12, 6],
  unit: "A",
  tip: "일정한 양의 저항에서 전압의 크기를 입력하세요. 1 kΩ = 1,000 Ω입니다.",
  source: electricity,
  calculate: (v, r) => v / r,
};
const power: Formula = {
  title: "직류 전력",
  expression: "P = V × I",
  inputs: ["전압 V (V)", "전류 I (A)"],
  example: [12, 2],
  unit: "W",
  tip: "직류 저항 부하의 소비 전력입니다. 1,000 mA = 1 A입니다.",
  source: electricity,
  calculate: (v, i) => v * i,
};
const precision: Formula = {
  title: "정밀도",
  expression: "TP / (TP + FP)",
  inputs: ["참 양성 TP (건)", "거짓 양성 FP (건)"],
  example: [8, 2],
  unit: "%",
  tip: "양성으로 예측한 건수가 분모입니다. 건수는 정수로 입력하세요.",
  source: metrics,
  calculate: (tp, fp) => (100 * tp) / (tp + fp),
};
const recall: Formula = {
  ...precision,
  title: "재현율",
  expression: "TP / (TP + FN)",
  inputs: ["참 양성 TP (건)", "거짓 음성 FN (건)"],
  tip: "실제 양성 건수가 분모입니다. 건수는 정수로 입력하세요.",
};
const lists: Partial<Record<ExamId, Formula[]>> = {
  "bigdata-written": [precision, recall],
  "bigdata-practical": [precision, recall],
  "industrial-safety": [current, power],
  "fire-manager": [
    {
      title: "체적 유량",
      expression: "Q = A × v",
      inputs: ["단면적 A (m²)", "평균 유속 v (m/s)"],
      example: [0.02, 3],
      unit: "m³/s",
      tip: "단면 평균 유속의 크기를 사용합니다. 1 m³/s = 1,000 L/s입니다.",
      source: "https://openstax.org/books/university-physics-volume-1/pages/14-key-equations",
      calculate: (a, v) => a * v,
    },
    current,
    power,
  ],
  "hazmat-industrial": [
    {
      title: "몰 농도",
      expression: "M = n / V",
      inputs: ["용질의 양 n (mol)", "용액 부피 V (mL)"],
      example: [0.5, 250],
      unit: "mol/L",
      tip: "용액 전체 부피를 입력하세요. mL를 L로 자동 환산합니다.",
      source: "https://openstax.org/books/chemistry-2e/pages/3-3-molarity",
      calculate: (n, v) => n / (v / 1000),
    },
  ],
};
export function formulas(exam: ExamId) {
  return lists[exam] ?? [];
}
export function calculate(f: Formula, a: string, b: string) {
  if (
    [a, b].some(
      (v) => !v.trim() || !Number.isFinite(+v) || +v < 0 || (f.unit === "%" && !Number.isSafeInteger(+v)),
    )
  )
    return null;
  const result = f.calculate(+a, +b);
  return Number.isFinite(result) ? Number(result.toPrecision(10)) : null;
}
