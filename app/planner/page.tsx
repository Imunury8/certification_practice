"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import {
  ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2, ChevronLeft,
  ChevronRight, Clock3, Pencil, Plus, RotateCcw, Trash2,
} from "lucide-react";
import { StudyFrame } from "@/app/components/StudyFrame";
import { EXAMS } from "@/lib/exams";
import { TOPICS_BY_EXAM } from "@/lib/questionBank";
import type { ExamId, TopicId } from "@/lib/types";
import {
  PLANNER_CONCEPTS, REVIEW_INTERVAL_DAYS, addDays, completeSession, conceptHref, deleteSession,
  getConceptProgress, getRecommendation, getSessionCompletion, localDateKey,
  saveSession, undoSessionCompletion, type StudySession,
} from "@/lib/studyPlanner";
import { useStudyPlanner } from "./useStudyPlanner";
import { PlannerSyncPanel } from "./PlannerSyncPanel";
import styles from "./planner.module.css";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const EXAM_SHORT_NAMES: Record<ExamId, string> = {
  "infosec-practical": "정보처리 실기",
  "bigdata-written": "빅데이터 필기",
  "bigdata-practical": "빅데이터 실기",
  sqlp: "SQLP",
  "hazmat-industrial": "위험물산업기사",
  "fire-manager": "소방시설관리사",
  "industrial-safety": "산업안전기사",
};
const EXAM_COLORS: Record<ExamId, string> = {
  "infosec-practical": "#3b82f6", "bigdata-written": "#8b5cf6",
  "bigdata-practical": "#0891b2", sqlp: "#d97706", "hazmat-industrial": "#e05c75",
  "fire-manager": "#c2410c",
  "industrial-safety": "#0f766e",
};

function readableDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "long" })
    .format(new Date(year, month - 1, day));
}

function duration(start: string, end: string) {
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const total = minutes(end) - minutes(start);
  return total >= 60 ? `${Math.floor(total / 60)}시간${total % 60 ? ` ${total % 60}분` : ""}` : `${total}분`;
}

export default function PlannerPage({ searchParams }: { searchParams: Promise<{ exam?: string }> }) {
  const { exam } = use(searchParams);
  const initialExam = EXAMS.find(item => item.id === exam)?.id ?? "infosec-practical";
  return <Planner key={initialExam} initialExam={initialExam} />;
}

function Planner({ initialExam }: { initialExam: ExamId }) {
  const planner = useStudyPlanner();
  const { data, ready, storageError, saving, commit, reload, clearError } = planner;
  const [today, setToday] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [month, setMonth] = useState("");
  const [examId, setExamId] = useState<ExamId>(initialExam);
  const [topicId, setTopicId] = useState<TopicId | "">("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingOriginal, setEditingOriginal] = useState<StudySession | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const current = localDateKey();
    // These values depend on the browser's local date, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(current);
    setSelectedDate(current);
    setMonth(current.slice(0, 7));
    const refreshToday = () => setToday(localDateKey());
    const timer = window.setInterval(refreshToday, 30_000);
    window.addEventListener("focus", refreshToday);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshToday);
    };
  }, []);

  const selectedSessions = data.sessions.filter((session) => session.date === selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const monthSessions = data.sessions.filter((session) => session.date.startsWith(month));
  const learned = PLANNER_CONCEPTS.filter((concept) => getConceptProgress(data, concept.id).completionCount > 0);
  const dueToday = learned.filter((concept) => {
    const next = getConceptProgress(data, concept.id).nextReviewOn;
    return next && next <= today;
  });
  const recommendation = selectedDate ? getRecommendation({
    examId, topicId: topicId || undefined, date: selectedDate, data, excludeSessionId: editingId || undefined,
  }) : null;
  const editingSession = data.sessions.find((session) => session.id === editingId);
  const keepAssignment = editingSession && editingSession.examId === examId && (editingSession.topicId || "") === topicId;
  const suggestedConcept = keepAssignment
    ? PLANNER_CONCEPTS.find((concept) => concept.id === editingSession.conceptId)
    : recommendation?.concept;
  const suggestedProgress = suggestedConcept ? getConceptProgress(data, suggestedConcept.id) : null;
  const isReview = keepAssignment ? Boolean(suggestedProgress?.completionCount) : recommendation?.kind === "review";
  const matchingConcepts = PLANNER_CONCEPTS.filter((concept) => concept.examId === examId && (!topicId || concept.topicId === topicId));
  const nextReview = matchingConcepts.map((concept) => getConceptProgress(data, concept.id).nextReviewOn)
    .filter((date): date is string => Boolean(date && date > selectedDate)).sort()[0];
  const completedCount = selectedSessions.filter((session) => getSessionCompletion(data, session.id)).length;

  const calendarDates: string[] = [];
  if (month) {
    const first = `${month}-01`;
    const [year, monthNumber] = month.split("-").map(Number);
    const offset = new Date(year, monthNumber - 1, 1).getDay();
    const dayCount = new Date(year, monthNumber, 0).getDate();
    for (let index = 0; index < Math.ceil((offset + dayCount) / 7) * 7; index++) {
      calendarDates.push(addDays(first, index - offset));
    }
  }

  function pickDate(date: string) {
    setSelectedDate(date);
    setMonth(date.slice(0, 7));
    setEditingId(null);
    setEditingOriginal(null);
    setDeleteId(null);
    setNotice("");
    clearError();
  }

  function changeMonth(amount: number) {
    const [year, monthNumber] = month.split("-").map(Number);
    const target = new Date(year, monthNumber - 1 + amount, 1);
    pickDate(localDateKey(target));
  }

  function editSession(session: StudySession) {
    setEditingId(session.id);
    setEditingOriginal(session);
    setExamId(session.examId);
    setTopicId(session.topicId || "");
    setStartTime(session.startTime);
    setEndTime(session.endTime);
    setNotice("");
    clearError();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  async function submitSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || saving || !suggestedConcept) return;
    setNotice("");
    const success = await commit((current) => {
      if (editingOriginal && JSON.stringify(current.sessions.find((session) => session.id === editingOriginal.id)) !== JSON.stringify(editingOriginal)) {
        throw new Error("다른 기기에서 일정이 변경됐습니다. 수정 취소 후 다시 여세요.");
      }
      return saveSession(current, {
        id: editingId || undefined, date: selectedDate, examId,
        topicId: topicId || undefined, startTime, endTime, conceptId: suggestedConcept.id,
      });
    });
    if (success) {
      setNotice(editingId ? "일정 수정 완료" : "일정 추가 완료");
      setEditingId(null);
      setEditingOriginal(null);
      const nextHour = Math.min(Number(endTime.slice(0, 2)) + 1, 23);
      if (endTime < "23:00") {
        setStartTime(endTime);
        setEndTime(`${String(nextHour).padStart(2, "0")}:${endTime.slice(3)}`);
      }
    }
  }

  async function markComplete(session: StudySession) {
    setNotice("");
    if (await commit((current) => completeSession(current, session.id, localDateKey()))) {
      setNotice("학습 완료");
    }
  }

  async function undoComplete(session: StudySession) {
    setNotice("");
    if (await commit((current) => undoSessionCompletion(current, session.id))) {
      setNotice("완료 취소됨");
    }
  }

  async function removeSession(session: StudySession) {
    setNotice("");
    if (await commit((current) => deleteSession(current, session.id))) {
      setDeleteId(null);
      if (editingId === session.id) { setEditingId(null); setEditingOriginal(null); }
      setNotice("일정 삭제 완료");
    }
  }

  return (
    <StudyFrame standalone examId={examId} view="planner">
      <div className={`shell ${styles.shell}`}>
        <section className={styles.intro}>
          <h1>학습 계획</h1>
          <button className={styles.todayButton} onClick={() => today && pickDate(today)} disabled={!today || saving}>
            <CalendarDays size={17} /> 오늘
          </button>
        </section>

        <PlannerSyncPanel {...planner} />

        <section className={styles.stats} aria-label="학습 현황">
          <div><CalendarDays size={20} /><span>이번 달 일정<strong>{ready ? monthSessions.length : "–"}<small>개</small></strong></span></div>
          <div><CheckCircle2 size={20} /><span>누적 학습<strong>{ready ? learned.length : "–"}<small>개</small></strong></span></div>
          <div><RotateCcw size={20} /><span>오늘 복습<strong>{ready ? dueToday.length : "–"}<small>개</small></strong></span></div>
        </section>

        {storageError && <div role="alert" className={styles.error}>{storageError}<button disabled={saving} onClick={() => void reload()}>다시 불러오기</button></div>}
        <div role="status" aria-live="polite" className={notice ? styles.notice : styles.srOnly}>{notice}</div>

        <div className={styles.workspace}>
          <div className={styles.mainColumn}>
            <section className={styles.calendar} aria-label="월별 공부 달력">
              <div className={styles.calendarHeading}>
                <h2>{month ? `${month.slice(0, 4)}년 ${Number(month.slice(5))}월` : "달력 불러오는 중"}</h2>
                <div className={styles.monthControls}>
                  <button aria-label="이전 달" onClick={() => changeMonth(-1)} disabled={!month || saving}><ChevronLeft size={20} /></button>
                  <button aria-label="다음 달" onClick={() => changeMonth(1)} disabled={!month || saving}><ChevronRight size={20} /></button>
                </div>
              </div>
              <div className={styles.weekdays} aria-hidden="true">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
              <div className={styles.calendarGrid}>
                {calendarDates.map((date) => {
                  const sessions = data.sessions.filter((session) => session.date === date).sort((a, b) => a.startTime.localeCompare(b.startTime));
                  const done = sessions.filter((session) => getSessionCompletion(data, session.id)).length;
                  return (
                    <button key={date} type="button" onClick={() => pickDate(date)} disabled={saving}
                      className={`${styles.day} ${date.slice(0, 7) !== month ? styles.outside : ""} ${date === selectedDate ? styles.selected : ""}`}
                      aria-pressed={date === selectedDate} aria-current={date === today ? "date" : undefined}
                      aria-label={`${date} ${readableDate(date)}, 일정 ${sessions.length}개${done ? `, 완료 ${done}개` : ""}`}>
                      <span className={`${styles.dayNumber} ${date === today ? styles.today : ""}`}>{Number(date.slice(-2))}</span>
                      <span className={styles.dayEvents}>
                        {sessions.slice(0, 2).map((session) => <span key={session.id} className={styles.dayEvent} style={{ borderColor: EXAM_COLORS[session.examId] }}>
                          {getSessionCompletion(data, session.id) ? <Check size={10} /> : null}
                          <span>{session.startTime} <span className={styles.daySubject}>{EXAM_SHORT_NAMES[session.examId]}</span></span>
                        </span>)}
                        {sessions.length > 2 && <span className={styles.more}>+{sessions.length - 2}개</span>}
                      </span>
                      {sessions.length > 0 && <span className={styles.mobileDots} aria-hidden="true">{sessions.slice(0, 3).map((session) => <i key={session.id} style={{ background: EXAM_COLORS[session.examId] }} />)}</span>}
                    </button>
                  );
                })}
              </div>
              <div className={styles.legend}><span><i /> 선택한 날짜</span><span><Check size={13} /> 학습 완료</span></div>
            </section>

            <section className={styles.agenda} aria-labelledby="agenda-title">
              <div className={styles.sectionHeading}>
                <h2 id="agenda-title">{selectedDate ? readableDate(selectedDate) : "선택한 날"} 일정</h2>
                <span className={styles.count}>{completedCount} / {selectedSessions.length} 완료</span>
              </div>
              {!ready && !storageError ? <p className={styles.empty}>계획 불러오는 중…</p> : selectedSessions.length === 0 ? (
                <div className={styles.empty}><button className={styles.textButton} onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}><Plus size={16} /> 일정 추가</button></div>
              ) : <div className={styles.sessions}>
                {selectedSessions.map((session) => {
                  const concept = PLANNER_CONCEPTS.find((item) => item.id === session.conceptId);
                  const completion = getSessionCompletion(data, session.id);
                  const progress = getConceptProgress(data, session.conceptId);
                  return <article key={session.id} className={`${styles.session} ${completion ? styles.completed : ""}`} style={{ borderLeftColor: EXAM_COLORS[session.examId] }}>
                    <div className={styles.sessionTop}><span className={styles.sessionTime}><Clock3 size={14} />{session.startTime} – {session.endTime}<small>{duration(session.startTime, session.endTime)}</small></span><span className={completion ? styles.doneBadge : styles.pendingBadge}>{completion ? "완료" : "예정"}</span></div>
                    <p className={styles.subject}>{EXAM_SHORT_NAMES[session.examId]} <span>· {concept?.topicName}</span></p>
                    <h3>{concept?.title ?? concept?.term ?? "개념 없음"}</h3>
                    {concept && <p className={styles.summary}>{concept.summary}</p>}
                    {completion && <p className={styles.nextReview}><CheckCircle2 size={14} /> {readableDate(completion.completedOn)} 완료 · 다음 복습 {progress.nextReviewOn && readableDate(progress.nextReviewOn)}</p>}
                    <div className={styles.sessionActions}>
                      {concept && <Link className={styles.iconButton} aria-label="개념 읽기" title="개념 읽기" href={conceptHref(concept)}><BookOpen size={16} /></Link>}
                      <div>
                        {completion ? <button className={styles.iconButton} aria-label="완료 취소" title="완료 취소" disabled={!ready || saving} onClick={() => void undoComplete(session)}><RotateCcw size={16} /></button> : <>
                          <button className={styles.iconButton} disabled={!ready || saving} aria-label={`${session.startTime} 일정 수정`} onClick={() => editSession(session)}><Pencil size={15} /></button>
                          <button className={styles.completeButton} disabled={session.date > today || !ready || saving} title={session.date > today ? "예정일부터 완료 가능" : undefined} onClick={() => void markComplete(session)}><Check size={15} /> 학습 완료</button>
                        </>}
                        <button className={styles.iconButton} disabled={!ready || saving} aria-label={`${session.startTime} 일정 삭제`} onClick={() => setDeleteId(session.id)}><Trash2 size={15} /></button>
                      </div>
                    </div>
                    {!completion && session.date > today && <p className={styles.helper}>예정일부터 완료 가능</p>}
                    {deleteId === session.id && <div className={styles.deleteConfirm}><span>{completion ? "일정만 삭제하고 학습 기록은 보관할까요?" : "이 일정을 삭제할까요?"}</span><button disabled={!ready || saving} onClick={() => void removeSession(session)}>삭제</button><button disabled={saving} onClick={() => setDeleteId(null)}>취소</button></div>}
                  </article>;
                })}
              </div>}
            </section>
          </div>

          <aside className={styles.sideColumn}>
            <div className={styles.planForm} ref={formRef}>
              <div className={styles.formHeading}><div><h2>{editingId ? "일정 수정" : "일정 추가"}</h2><p>{selectedDate ? readableDate(selectedDate) : "날짜 선택"}</p></div></div>
              <form onSubmit={submitSession}>
                <fieldset disabled={!ready || !selectedDate || saving} className={styles.fields}>
                  <label htmlFor="plan-exam">자격증<select id="plan-exam" value={examId} onChange={(event) => { setExamId(event.target.value as ExamId); setTopicId(""); }}>
                    {EXAMS.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}
                  </select></label>
                  <label htmlFor="plan-topic">과목<select id="plan-topic" value={topicId} onChange={(event) => setTopicId(event.target.value as TopicId | "")}>
                    <option value="">전체 과목에서 추천</option>
                    {TOPICS_BY_EXAM[examId].filter((topic) => PLANNER_CONCEPTS.some((concept) => concept.examId === examId && concept.topicId === topic.id)).map((topic) => <option value={topic.id} key={topic.id}>{topic.name}</option>)}
                  </select></label>
                  <div className={styles.timeFields}>
                    <label htmlFor="plan-start">시작 시간<input type="time" id="plan-start" value={startTime} onChange={(event) => setStartTime(event.target.value)} required /></label>
                    <span aria-hidden="true">–</span>
                    <label htmlFor="plan-end">종료 시간<input type="time" id="plan-end" value={endTime} onChange={(event) => setEndTime(event.target.value)} required /></label>
                  </div>

                  <section className={styles.recommendation} aria-label="추천 학습 개념">
                    <div className={styles.recommendationHeading}><h3>{keepAssignment ? "학습 개념" : "추천 개념"}</h3></div>
                    {suggestedConcept ? <>
                      <span className={isReview ? styles.reviewBadge : styles.newBadge}>{isReview ? "복습" : "미학습"}</span>
                      <p className={styles.recommendedTopic}>{suggestedConcept.topicName}</p>
                      <h4>{suggestedConcept.title ?? suggestedConcept.term}</h4>
                      <p>{suggestedConcept.summary}</p>
                      <Link href={conceptHref(suggestedConcept)} className={styles.textButton}>개념 보기 <ArrowRight size={14} /></Link>
                    </> : <p>{ready ? "추천 개념 없음" : "기록 불러오는 중…"}{ready && nextReview && ` · 다음 복습 ${readableDate(nextReview)}`}</p>}
                  </section>
                  {storageError && ready && <div className={styles.formError}>{storageError}</div>}
                  <button className={styles.addButton} type="submit" disabled={!suggestedConcept}>{saving ? "저장 중…" : editingId ? "저장" : "일정 추가"}</button>
                  {editingId && <button className={styles.cancelButton} type="button" onClick={() => { setEditingId(null); setEditingOriginal(null); clearError(); }}>수정 취소</button>}
                </fieldset>
              </form>
              <p className={styles.helper}>복습 간격 {REVIEW_INTERVAL_DAYS.join(" → ")}일 · 이후 30일 반복</p>
            </div>
          </aside>
        </div>
      </div>
    </StudyFrame>
  );
}
