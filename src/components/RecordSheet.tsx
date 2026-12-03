import { useEffect, useRef, useState } from 'react'
import {
  AUTOSAVE_CHOICES,
  SLOT_COUNT,
  type AutosaveMs,
  type SaveIndex,
  type SlotRef,
  type SlotSummary,
} from '../game/save'

export type RecordMode = 'save' | 'load' | 'settings'

interface RecordSheetProps {
  mode: RecordMode
  index: SaveIndex
  playing: boolean
  onClose: () => void
  onSave: (index: number) => void
  onLoad: (ref: SlotRef) => void
  onInterval: (ms: AutosaveMs) => void
  onNew: () => void
  onMode: (mode: RecordMode) => void
}

interface SlotRow {
  ref: SlotRef
  label: string
  summary: SlotSummary | null
}

type Pending = { kind: 'save'; index: number } | { kind: 'load'; ref: SlotRef } | { kind: 'new' }

const SAVED_AT = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const TITLE: Record<RecordMode, string> = {
  save: '저장',
  load: '이어서 하기',
  settings: '설정',
}

export function RecordSheet({
  mode,
  index,
  playing,
  onClose,
  onSave,
  onLoad,
  onInterval,
  onNew,
  onMode,
}: RecordSheetProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const rows = slotRows(mode, index)

  useEffect(() => {
    setPending(null)
  }, [mode])

  useEffect(() => {
    closeRef.current?.focus()
  }, [mode])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (pending) {
        setPending(null)
        return
      }
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, pending])

  function askSave(slot: number, occupied: boolean) {
    if (!occupied) {
      onSave(slot)
      return
    }
    setPending({ kind: 'save', index: slot })
  }

  function askLoad(ref: SlotRef) {
    if (!playing) {
      onLoad(ref)
      return
    }
    setPending({ kind: 'load', ref })
  }

  return (
    <div className="popup-layer">
      <button type="button" className="popup-backdrop" aria-label="닫기" onClick={onClose} />
      <div className="popup save-popup" role="dialog" aria-modal="true" aria-labelledby="record-sheet-title">
        <div className="popup-header">
          <h2 id="record-sheet-title">{TITLE[mode]}</h2>
          <button ref={closeRef} type="button" className="popup-close" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="popup-body">
          {mode === 'settings' ? (
            <>
              <p className="popup-note">자동 저장은 전용 칸만 덮어씁니다. 저장 버튼으로 고른 칸은 바뀌지 않습니다.</p>
              <div className="save-intervals" role="group" aria-label="자동 저장 주기">
                {AUTOSAVE_CHOICES.map((choice) => {
                  const selected = index.intervalMs === choice.ms
                  return (
                    <button
                      key={choice.ms}
                      type="button"
                      className={selected ? 'save-choice is-selected' : 'save-choice'}
                      aria-pressed={selected}
                      onClick={() => onInterval(choice.ms)}
                    >
                      {choice.label}
                    </button>
                  )
                })}
              </div>
              {playing && (
                <div className="save-actions">
                  <button type="button" className="home-button" onClick={() => onMode('load')}>
                    이어서 하기
                  </button>
                  <button type="button" className="home-button" onClick={() => setPending({ kind: 'new' })}>
                    새 게임
                  </button>
                  {pending?.kind === 'new' && (
                    <div className="save-confirm">
                      <p>지금 판을 닫고 새 게임을 시작할까요?</p>
                      <button type="button" className="is-primary" onClick={onNew}>
                        새 게임
                      </button>
                      <button type="button" onClick={() => setPending(null)}>
                        취소
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <p className="popup-note">
                {mode === 'save' ? '고른 칸에 지금 판을 저장합니다.' : '칸을 고르면 그 기록부터 이어갑니다.'}
              </p>
              <ul className="save-list">
                {rows.map((row) => {
                  const occupied = row.summary !== null
                  const confirming =
                    (pending?.kind === 'save' && pending.index === row.ref) ||
                    (pending?.kind === 'load' && pending.ref === row.ref)
                  return (
                    <li key={String(row.ref)}>
                      <button
                        type="button"
                        className="save-slot"
                        disabled={mode === 'load' && !occupied}
                        onClick={() => {
                          if (mode === 'save' && typeof row.ref === 'number') askSave(row.ref, occupied)
                          if (mode === 'load' && occupied) askLoad(row.ref)
                        }}
                      >
                        <strong>{row.label}</strong>
                        <span>{occupied && row.summary ? describeSlot(row.summary) : '비어 있음'}</span>
                      </button>
                      {confirming && (
                        <div className="save-confirm">
                          <p>
                            {pending?.kind === 'save'
                              ? '이 칸의 기록을 덮어쓸까요?'
                              : '지금 판을 닫고 이 기록을 이어갈까요?'}
                          </p>
                          <button
                            type="button"
                            className="is-primary"
                            onClick={() => {
                              if (pending?.kind === 'save') onSave(pending.index)
                              if (pending?.kind === 'load') onLoad(pending.ref)
                            }}
                          >
                            {pending?.kind === 'save' ? '덮어쓰기' : '이어하기'}
                          </button>
                          <button type="button" onClick={() => setPending(null)}>
                            취소
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function slotRows(mode: RecordMode, index: SaveIndex): SlotRow[] {
  const manual = Array.from({ length: SLOT_COUNT }, (_, slot) => ({
    ref: slot,
    label: `저장 ${slot + 1}`,
    summary: index.slots[slot] ?? null,
  }))
  if (mode !== 'load') return manual
  return [{ ref: 'auto', label: '자동 저장', summary: index.autosave }, ...manual]
}

function describeSlot(summary: SlotSummary) {
  return `${SAVED_AT.format(summary.savedAt)} · 연구 ${summary.researchPoints} · ${formatClock(summary.clockMs)}`
}

function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  if (minutes <= 0) return `${seconds}초`
  return `${minutes}분 ${seconds.toString().padStart(2, '0')}초`
}
