import { CONCEPTS_BY_EXAM } from "./concepts";
import { HAZMAT_CBT_SUBJECTS } from "./hazmatCbt";
import { studyQuestions } from "./questionGenerator";
import { PLANNER_CONCEPTS } from "./studyPlanner";
import type { ExamId, QuestionTemplate } from "./types";
import type { Progress } from "./learning";

export type Exercise = QuestionTemplate & { id: string };
export function course(exam: ExamId) {
  const lessons = PLANNER_CONCEPTS.filter((item) => item.examId === exam);
  const exercises: Exercise[] = studyQuestions(exam);
  const subjects =
    exam === "hazmat-industrial"
      ? HAZMAT_CBT_SUBJECTS.map(({ name }, index) => ({
          name,
          topics: [
            ["hazmat-general-chem"],
            ["fire-extinction"],
            [
              "hazmat-properties",
              "hazmat-class1",
              "hazmat-class2",
              "hazmat-class3",
              "hazmat-class4",
              "hazmat-class5",
              "hazmat-class6",
              "hazmat-law",
            ],
          ][index],
        }))
      : CONCEPTS_BY_EXAM[exam].map((section) => ({
          name: section.title ?? lessons.find((l) => l.topicId === section.topicId)!.topicName,
          topics: [section.topicId] as string[],
        }));
  if (exam === "hazmat-industrial") {
    HAZMAT_CBT_SUBJECTS.forEach(({ questions, name }, index) => {
      for (const q of questions)
        exercises.push({
          id: q.id,
          topicId: (["hazmat-general-chem", "fire-extinction", "hazmat-properties"] as const)[index],
          type: "scenario",
          keyword: name,
          prompt: q.prompt,
          explanation: q.explanation,
          choices: [...q.choices],
          answer: q.choices[q.correctIndex],
        });
    });
  }
  return {
    lessons,
    exercises,
    subjects: subjects.map((s) => {
      const section = CONCEPTS_BY_EXAM[exam].find((entry) => entry.topicId === s.topics[0]);
      return {
        ...s,
        outline: section?.chapters ? section : undefined,
        lessons: lessons.filter((l) => s.topics.includes(l.topicId)),
        exercises: exercises.filter((q) => s.topics.includes(q.topicId)),
      };
    }),
  };
}
export function stats(
  { lessons, exercises }: Pick<ReturnType<typeof course>, "lessons" | "exercises">,
  data: Progress,
) {
  let attempts = 0,
    misses = 0;
  for (const { id } of exercises) {
    attempts += data.results[id]?.total ?? 0;
    misses += data.results[id]?.misses ?? 0;
  }
  const done = lessons.filter((l) => data.notes[l.id]?.status === "학습 완료").length;
  return {
    attempts,
    misses,
    done,
    accuracy: attempts ? Math.round(((attempts - misses) * 100) / attempts) : null,
    percent: lessons.length ? Math.round((done * 100) / lessons.length) : 0,
  };
}
