"use client";

import { BrainCircuit, Download, FileQuestion, Sparkles } from "lucide-react";
import { useMemo, useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { getConceptAnchor } from "@/lib/studyPlanner";
import { enabled, recordAnswer } from "@/lib/learning";
import { StudyFrame } from "@/app/components/StudyFrame";
import { HazmatCbt } from "./HazmatCbt";
import { TOPICS_BY_EXAM } from "@/lib/questionBank";
import { generateQuestions, getAvailableQuestionCount, isQuestionAnswerCorrect } from "@/lib/questionGenerator";
import { readQuestionHistory, recordQuestionHistory } from "@/lib/questionHistory";
import type { GenerateQuestionInput, ProgrammingLanguage, Question, TopicId, ExamId } from "@/lib/types";

const browserHistoryStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
};

function generateWithHistory(input: GenerateQuestionInput, history: Record<string, string[]>): Question[] {
  const examId = input.examId ?? "infosec-practical";
  const key = `${examId}:${input.topicId}`;
  const previous = history[key] ?? readQuestionHistory(browserHistoryStorage, examId, input.topicId);
  const questions = generateQuestions({ ...input, previousQuestionIds: previous });
  history[key] = recordQuestionHistory(browserHistoryStorage, examId, input.topicId, previous, questions.map((question) => question.id));
  return questions;
}

export default function QuestionsPage() {
  const params = useParams();
  const examId = (params?.examId as ExamId) || "infosec-practical";

  return (
    <StudyFrame standalone examId={examId} view="questions">
      <div className="shell">
        {examId === "fire-manager" && <PastPapers />}
        {examId === "hazmat-industrial" ? <HazmatQuestions /> : <TopicQuestions examId={examId} />}
      </div>
    </StudyFrame>
  );
}

function HazmatQuestions() {
  const [showTopics, setShowTopics] = useState(false);

  return (
    <>
      <div hidden={showTopics}>
        <HazmatCbt onOpenTopics={() => setShowTopics(true)} />
      </div>
      {showTopics && <TopicQuestions examId="hazmat-industrial" onOpenCbt={() => setShowTopics(false)} />}
    </>
  );
}

function TopicQuestions({ examId, onOpenCbt }: { examId: ExamId; onOpenCbt?: () => void }) {
  const topics = TOPICS_BY_EXAM[examId] || TOPICS_BY_EXAM["infosec-practical"];
  const defaultTopicId = topics[0]?.id || "design-patterns";

  const [selectedTopic, setSelectedTopic] = useState<TopicId>(defaultTopicId as TopicId);
  const [count, setCount] = useState("8");
  const [focus, setFocus] = useState("");
  const [programmingLanguage, setProgrammingLanguage] = useState<ProgrammingLanguage | "all">("all");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResult, setShowResult] = useState<Record<string, boolean>>({});
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [requestedCount, setRequestedCount] = useState(8);
  const questionHistory = useRef<Record<string, string[]>>({});
  const initializedExam = useRef<ExamId | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const shouldScrollToResults = useRef(false);

  useEffect(() => {
    if (topics.length > 0 && initializedExam.current !== examId) {
      initializedExam.current = examId;
      const requested = new URLSearchParams(window.location.search).get("topic");
      const initialTopic = topics.find(topic => topic.id === requested)?.id ?? topics[0].id;
      setSelectedTopic(initialTopic);
      setQuestions(
        generateWithHistory({
          examId,
          topicId: initialTopic,
          count: 8,
        }, questionHistory.current),
      );
      setCount("8");
      setFocus("");
      setProgrammingLanguage("all");
      setRequestedCount(8);
      setAnswers({});
      setShowResult({});
    }
  }, [examId, topics]);

  useEffect(() => {
    if (!shouldScrollToResults.current || !resultsRef.current) return;
    shouldScrollToResults.current = false;
    const headerHeight = document.querySelector(".topbar")?.getBoundingClientRect().height ?? 0;
    const top = resultsRef.current.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [questions]);

  const activeTopic = useMemo(
    () => topics.find((topic) => topic.id === selectedTopic) ?? topics[0],
    [selectedTopic, topics],
  );
  const displayedTopic = topics.find((topic) => topic.id === questions[0]?.topicId) ?? activeTopic;

  function handleGenerate(topicId: TopicId) {
    setQuestions(
      generateWithHistory({
        examId,
        topicId,
        count: Number(count),
        focus,
        programmingLanguage: programmingLanguage === "all" ? undefined : programmingLanguage,
      }, questionHistory.current),
    );
    setRequestedCount(Number(count));
    setAnswers({});
    setShowResult({});
    shouldScrollToResults.current = true;
  }

  function handleExport() {
    const payload = questions
      .map((question, index) => {
        return [
          `${index + 1}. [${question.topicName}] ${question.prompt}`,
          ...(question.choices?.map((choice, i) => `  ${i + 1}) ${choice}`) ?? []),
          `정답: ${question.answer}`,
          `해설: ${question.explanation}`,
        ].join("\n");
      })
      .join("\n\n");

    const blob = new Blob([payload], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${examId}-문제.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
        <section className="intro compact">
          <div>
            <h1>문제 풀이</h1>
            {examId === "fire-manager" && <p>2027년 1차 기초 연습문제 · 자체 제작</p>}
            <p>출제 주제를 누르면 문제가 바로 생성됩니다. 정답을 제출하면 채점 결과와 해설을 확인할 수 있습니다.</p>
          </div>
          {onOpenCbt && <button className="secondary-button" type="button" onClick={onOpenCbt}>필기 CBT로 돌아가기</button>}
        </section>

        <section className="workspace">
          <aside className={`panel controls ${isCollapsed ? "collapsed" : ""}`} aria-label="문제 생성 설정">
            <div
              className="panel-title"
              onClick={() => setIsCollapsed(!isCollapsed)}
              style={{ cursor: "pointer", display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {!enabled(examId) && <BrainCircuit size={22} style={{ color: "var(--primary)" }} />}
                <h2 style={{ margin: 0, fontSize: "20px" }}>문제 설정</h2>
              </div>
              <button className="collapse-toggle-btn" type="button">
                {isCollapsed ? "설정 펼치기" : "설정 접기"}
              </button>
            </div>

            <div className="controls-content">
              <div className="field" style={{ marginTop: "18px" }}>
                <span className="label">출제 주제</span>
                <div className="topic-grid">
                  {topics.map((topic) => (
                    <button
                      className={`topic-button ${selectedTopic === topic.id ? "active" : ""}`}
                      key={topic.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTopic(topic.id as TopicId);
                        handleGenerate(topic.id as TopicId);
                      }}
                      type="button"
                    >
                      <span>{topic.name}</span>
                      <small style={{ marginLeft: "4px" }}>{getAvailableQuestionCount(examId, topic.id)}개 문제</small>
                    </button>
                  ))}
                </div>
              </div>

              {selectedTopic === "programming-languages" && (
                <div className="field">
                  <label htmlFor="programming-language">프로그래밍 언어</label>
                  <select className="select" id="programming-language" value={programmingLanguage}
                    onChange={(event) => setProgrammingLanguage(event.target.value as ProgrammingLanguage | "all")}>
                    <option value="all">C · Java · Python 혼합</option>
                    <option value="C">C</option>
                    <option value="Java">Java</option>
                    <option value="Python">Python</option>
                  </select>
                  <small>선택 범위 {getAvailableQuestionCount(examId, selectedTopic, programmingLanguage === "all" ? undefined : programmingLanguage)}문항</small>
                </div>
              )}

              <div className="field">
                <label htmlFor="count">문항 수</label>
                <select className="select" id="count" onChange={(event) => setCount(event.target.value)} value={count}>
                  {[5, 8, 10, 15, 20, 30, 50].map((value) => (
                    <option key={value} value={value}>
                      {value}문항
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="focus">추가 요청</label>
                <textarea
                  className="textarea"
                  id="focus"
                  onChange={(event) => setFocus(event.target.value)}
                  placeholder={examId === "industrial-safety" ? "도수율, 결함수, 감전 등 우선 출제할 키워드" : "예: Observer, 정규화, 교차검증 (해당 키워드 우선 출제)"}
                  value={focus}
                />
              </div>

              <div className="actions">
                <button className="primary-button" onClick={() => handleGenerate(selectedTopic)} type="button">
                  {!enabled(examId) && <Sparkles size={18} />}
                  문제 생성
                </button>
                <button className="secondary-button" onClick={handleExport} type="button">
                  <Download size={18} />
                  TXT 내보내기
                </button>
              </div>

              <div className="architecture">
                한 세트 안에서는 같은 문제가 나오지 않습니다. 출제 기록은 이 브라우저에 저장하며,
                전체 문제에서 아직 보지 않은 문제를 먼저 출제합니다. 모두 풀면 오래된 문제부터 복습하며,
                표시 순서는 문제를 생성할 때마다 무작위로 섞습니다.
              </div>
            </div>
          </aside>

          <section className="results" ref={resultsRef}>
            {displayedTopic && (
              <div className="panel toolbar">
                <div>
                  <h2>{displayedTopic.name}</h2>
                  {!enabled(examId) && <p>{displayedTopic.description}</p>}
                  <p aria-live="polite">생성된 문제 {questions.length}문항 · 주제별 문제 {getAvailableQuestionCount(examId, displayedTopic.id)}개</p>
                </div>
              </div>
            )}

            {questions.length > 0 && questions.length < requestedCount && (
              <div className="panel" role="status">
                요청한 {requestedCount}문항보다 출제 가능한 문제가 적어, 중복 없이 {questions.length}문항을 생성했습니다.
              </div>
            )}

            {questions.length === 0 ? (
              <div className="panel empty-state">
                <div>
                  <FileQuestion size={40} />
                  <p>출제 주제를 선택하면 문제가 바로 생성됩니다.</p>
                </div>
              </div>
            ) : (
              questions.map((question, index) => {
                const selected = answers[question.id] || "";
                const isSubmitted = !!showResult[question.id];
                
                const isCorrect = isQuestionAnswerCorrect(question, selected);
                function submit() {
                  if (isSubmitted || !selected.trim()) return;
                  recordAnswer(examId, question.id, selected, isCorrect);
                  setShowResult(current => ({ ...current, [question.id]: true }));
                }

                return (
                  <article className="question-card" key={question.id}>
                    <div className="question-head">
                      <div className="badges">
                        <span className="badge">Q{index + 1}</span>
                        <span className="badge">{question.typeLabel}</span>
                      </div>
                    </div>
                    
                    <h3 style={{ whiteSpace: "pre-wrap" }}>
                      {question.code ? question.prompt.slice(0, -question.code.source.length).trimEnd() : question.prompt}
                    </h3>
                    {question.code && (
                      <pre className="question-code" aria-label={`${question.code.language} 코드`}>
                        <code>{question.code.source}</code>
                      </pre>
                    )}

                    <div className={question.choices ? "quiz-options" : "input-group"}>
                      {question.choices ? question.choices.map(choice => (
                        <label key={choice} className={isSubmitted && choice === question.answer ? "right-option" : ""}>
                          <input type="radio" name={question.id} value={choice} checked={selected === choice}
                            disabled={isSubmitted}
                            onChange={() => setAnswers(current => ({ ...current, [question.id]: choice }))} />
                          {choice}
                        </label>
                      )) : question.code ? (
                        <textarea
                          className="text-input code-output-input"
                          aria-label="출력 결과"
                          placeholder="출력 결과를 입력하세요. 여러 줄로 입력할 수 있습니다."
                          rows={3}
                          value={selected}
                          onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                          disabled={isSubmitted}
                        />
                      ) : <input
                        type="text"
                        className="text-input"
                        placeholder="정답을 입력하세요"
                        value={selected}
                        onChange={(e) => setAnswers((current) => ({ ...current, [question.id]: e.target.value }))}
                        disabled={isSubmitted}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && selected.trim()) {
                            submit();
                          }
                        }}
                      />}
                      <button
                        className="primary-button check-btn"
                        onClick={submit}
                        disabled={!selected.trim() || isSubmitted}
                        type="button"
                      >
                        정답 제출
                      </button>
                    </div>

                    {isSubmitted && (
                      <div className={`answer-box ${isCorrect ? "correct" : "incorrect"}`}>
                        <strong>
                          {isCorrect ? "정답입니다! 🎉" : `오답입니다.`}
                        </strong>
                        <p style={{ marginTop: "4px", fontSize: "14px" }}>
                          내 입력: <code className="code-user">{selected}</code> 
                          | 실제 정답: <code className="code-answer">{question.answer}</code>
                        </p>
                        <p className="explanation" style={{ marginTop: "8px", whiteSpace: "pre-wrap" }}>{question.explanation}</p>
                        {examId === "industrial-safety" && <a className="study-link" href={`/exams/${examId}/concepts#${getConceptAnchor(question.topicId, question.keyword)}`} target="_blank" rel="noreferrer">{question.keyword} 이론 복습 ↗</a>}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </section>
    </>
  );
}

const papers = [
  [2026,5262732,5264525],
  [2025,5234124,5236124],
  [2024,5213280,5213390],
  [2023,5211910,5211935],
] as const;

function PastPapers(){
  const url=(article:number,answer=false)=>"https://www.q-net.or.kr/cst003.do?artlSeq="+article+"&boardId=Q004&gId=34&gSite=L&id=cst00302&menuType="+(answer?"cst00310":"cst00309");
  return <details className="sr-papers">
    <summary>큐넷 공식 기출 · 2023~2026년 1차 문제지와 최종정답</summary>
    <p>한국산업인력공단 제공 · 2027년 과목 개편 전 시험입니다. 법령과 기준은 응시 연도에 맞춰 확인하세요.</p>
    {papers.map(([year,paper,answer])=><div key={year}>
      <strong>{year}년 제{year-2000}회</strong>
      <a href={url(paper)} target="_blank" rel="noreferrer">문제지 ↗</a>
      <a href={url(answer,true)} target="_blank" rel="noreferrer">최종정답 ↗</a>
    </div>)}
  </details>
}
