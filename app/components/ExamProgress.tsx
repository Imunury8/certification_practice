"use client";

import { useSyncExternalStore } from "react";
import { parseProgress, snapshot, subscribe } from "@/lib/learning";
import type { ExamId } from "@/lib/types";

export function ExamProgress({ exam, total }: { exam: ExamId; total: number }) {
  const raw = useSyncExternalStore(
    subscribe,
    () => snapshot(exam),
    () => null,
  );
  let done;
  try {
    const notes = raw ? parseProgress(raw, exam).notes : {};
    done = Object.values(notes).filter((n) => n.status === "학습 완료").length;
  } catch {
    return <small>학습 기록을 불러올 수 없습니다.</small>;
  }
  return (
    <div>
      <small>개념 {done} / {total} 완료</small>
      <progress aria-label="학습 완료" max={total} value={done} />
    </div>
  );
}
