import type { ItemId } from './items'

/** 기초 연구 표본 하나가 연구 포인트 1이 되기까지. */
export const RESEARCH_MS = 1000

export interface LabState {
  id: string
  /** 처리 중인 기초 연구 표본. 한 번에 하나다. */
  held: number
  /** 포인트가 되기까지 남은 시간. 표본이 없으면 null. */
  leftMs: number | null
}

export function emptyLab(id: string): LabState {
  return { id, held: 0, leftMs: null }
}

/** 비어 있을 때만 기초 연구 표본 하나를 받는다. */
export function insertSample(state: LabState, itemId: ItemId): { state: LabState; accepted: boolean } {
  if (itemId !== 'science-pack' || state.held > 0) return { state, accepted: false }
  return { state: { ...state, held: 1, leftMs: RESEARCH_MS }, accepted: true }
}

/** 남은 시간이 0이 되면 표본을 연구 포인트 1로 바꾼다. */
export function advanceLab(state: LabState, elapsedMs: number): { state: LabState; points: number } {
  if (state.held <= 0 || state.leftMs === null) return { state, points: 0 }
  const left = state.leftMs - elapsedMs
  if (left > 0) return { state: { ...state, leftMs: left }, points: 0 }
  return { state: { id: state.id, held: 0, leftMs: null }, points: 1 }
}

export function advanceLabs(labs: Record<string, LabState>, elapsedMs: number) {
  let next = labs
  let points = 0
  let changed = false
  for (const [id, lab] of Object.entries(labs)) {
    const stepped = advanceLab(lab, elapsedMs)
    if (stepped.state === lab) continue
    points += stepped.points
    if (!changed) {
      next = { ...labs }
      changed = true
    }
    next[id] = stepped.state
  }
  return { labs: next, points }
}
