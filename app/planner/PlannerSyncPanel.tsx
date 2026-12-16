"use client";

import { useId, useState } from "react";
import { Cloud, Copy, Eye, EyeOff, Laptop, RefreshCw, WifiOff } from "lucide-react";
import styles from "./PlannerSyncPanel.module.css";

export interface PlannerSyncPanelProps {
  syncStatus: "local" | "connecting" | "synced" | "offline";
  cloudAvailable: boolean | null;
  syncCode: string | null;
  saving: boolean;
  ready: boolean;
  createCloud: () => Promise<boolean>;
  connect: (code: string) => Promise<boolean>;
  disconnect: () => void;
  reload: () => Promise<void>;
}

type PendingAction = "create" | "connect" | "reload" | "copy" | null;

export function PlannerSyncPanel({
  syncStatus, cloudAvailable, syncCode, saving, ready,
  createCloud, connect, disconnect, reload,
}: PlannerSyncPanelProps) {
  const fieldId = useId();
  const [inputCode, setInputCode] = useState("");
  const [codeVisible, setCodeVisible] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const busy = saving || pending !== null || syncStatus === "connecting";
  const connected = syncStatus === "synced" || syncStatus === "offline" || Boolean(syncCode);

  const title = syncStatus === "offline"
    ? "동기화 연결 끊김"
    : syncStatus === "connecting"
      ? "동기화 연결 중…"
      : syncStatus === "synced"
        ? "동기화됨"
        : "이 브라우저에만 저장";

  async function runAction(action: Exclude<PendingAction, "copy" | null>) {
    if (busy) return;
    setFeedback(null);
    setPending(action);
    try {
      if (action === "reload") {
        await reload();
        return;
      }
      const success = action === "create" ? await createCloud() : await connect(inputCode.trim());
      if (success) {
        setInputCode("");
        setCodeVisible(false);
        setConfirmDisconnect(false);
      } else {
        setFeedback({ text: "계획 연결 실패", error: true });
      }
    } catch {
      setFeedback({ text: "계획 불러오기 실패", error: true });
    } finally {
      setPending(null);
    }
  }

  async function copyCode() {
    if (!syncCode || busy) return;
    setFeedback(null);
    setPending("copy");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(syncCode);
      setFeedback({ text: "연결 코드 복사 완료", error: false });
    } catch {
      setCodeVisible(true);
      setFeedback({ text: "자동 복사 실패. 코드를 직접 복사하세요.", error: true });
    } finally {
      setPending(null);
    }
  }

  function returnToLocal() {
    if (busy) return;
    setFeedback(null);
    try {
      disconnect();
      setCodeVisible(false);
      setConfirmDisconnect(false);
      setInputCode("");
    } catch {
      setFeedback({ text: "기존 계획 불러오기 실패", error: true });
    }
  }

  const reloadLabel = syncStatus === "offline" ? "다시 연결" : connected ? "새로고침" : "연결 상태 확인";
  return (
    <section className={`${styles.panel} ${syncStatus === "offline" ? styles.offline : ""}`} aria-label="공부 계획 동기화" aria-busy={busy}>
      <div className={styles.heading}>
        <span className={styles.icon} aria-hidden="true">
          {syncStatus === "offline" ? <WifiOff size={21} /> : connected || syncStatus === "connecting" ? <Cloud size={21} /> : <Laptop size={21} />}
        </span>
        <div className={styles.headingText}>
          <h2>{title}</h2>
          {syncStatus === "offline" && <p>재연결 전까지 읽기 전용</p>}
        </div>
        {saving && <span className={styles.saving} role="status">저장 중…</span>}
        {(connected || cloudAvailable !== true) && <button type="button" className={styles.secondaryButton} disabled={busy || (!connected && !ready)} aria-label={reloadLabel} title={reloadLabel} onClick={() => void runAction("reload")}>
          <RefreshCw size={14} aria-hidden="true" />
        </button>}
      </div>

      {!connected && cloudAvailable === true && <div className={styles.localOptions}>
        <div className={styles.createOption}>
          <button type="button" className={styles.primaryButton} disabled={busy || !ready} onClick={() => void runAction("create")}>
            <Cloud size={15} aria-hidden="true" />{pending === "create" ? "동기화하는 중…" : "계획·완료 기록 동기화"}
          </button>
        </div>
        <form className={styles.connectOption} onSubmit={(event) => { event.preventDefault(); if (inputCode.trim()) void runAction("connect"); }}>
          <label htmlFor={fieldId}>연결 코드</label>
          <div className={styles.connectRow}>
            <input id={fieldId} type="password" value={inputCode} onChange={(event) => setInputCode(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="다른 PC의 연결 코드 입력" required disabled={busy || !ready} aria-describedby={`${fieldId}-help`} />
            <button type="submit" className={styles.secondaryButton} disabled={busy || !ready || !inputCode.trim()}>{pending === "connect" ? "연결하는 중…" : "다른 PC의 계획 연결"}</button>
          </div>
          <p id={`${fieldId}-help`}>기존 계획은 별도 보관됩니다.</p>
        </form>
      </div>}

      {connected && <div className={styles.connectedOptions}>
        {syncCode && <div className={styles.codeSection}>
          <div className={styles.codeRow}>
            <span className={styles.codeLabel}>연결 코드</span>
            <code className={styles.code} aria-label={codeVisible ? undefined : "연결 코드 숨김"}>{codeVisible ? syncCode : "•••• •••• ••••"}</code>
            <div className={styles.codeActions}>
              <button type="button" className={styles.smallButton} disabled={busy} aria-label={codeVisible ? "코드 숨기기" : "코드 보기"} title={codeVisible ? "코드 숨기기" : "코드 보기"} aria-expanded={codeVisible} onClick={() => setCodeVisible(!codeVisible)}>
                {codeVisible ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              </button>
              <button type="button" className={styles.smallButton} disabled={busy} aria-label="코드 복사" title="코드 복사" onClick={() => void copyCode()}><Copy size={14} aria-hidden="true" /></button>
            </div>
          </div>
          <p>코드 보유자는 계획을 조회·수정할 수 있습니다.</p>
        </div>}
        <button type="button" className={styles.textButton} disabled={busy} aria-expanded={confirmDisconnect} onClick={() => setConfirmDisconnect(!confirmDisconnect)}>이 PC의 기존 계획으로 돌아가기</button>
      </div>}

      {connected && confirmDisconnect && <div className={styles.confirm}>
        <p>기존 계획으로 전환할까요? 동기화 기록은 서버에 유지됩니다.</p>
        <div><button type="button" className={styles.secondaryButton} disabled={busy} onClick={returnToLocal}>기존 계획으로 돌아가기</button><button type="button" className={styles.smallButton} disabled={busy} onClick={() => setConfirmDisconnect(false)}>취소</button></div>
      </div>}
      {feedback && <p className={`${styles.feedback} ${feedback.error ? styles.error : ""}`} role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
    </section>
  );
}
