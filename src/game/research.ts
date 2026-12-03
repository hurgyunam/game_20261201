const STORAGE_KEY = 'game-20261201-research'

export interface ResearchDef {
  id: string
  name: string
  /** 완료할 때 차감하는 연구 포인트. */
  cost: number
  /** 이 연구를 열기 전에 마쳐야 하는 연구. */
  requires: string[]
}

/** 배터리를 건설 메뉴에 연다. 선행은 없고, 비용은 연구 포인트 20이다. */
export const BATTERY_RESEARCH: ResearchDef = {
  id: 'battery',
  name: '배터리',
  cost: 20,
  requires: [],
}

/** 관리자 목록 앞에 코드에 고정된 배터리 연구를 둔다. 같은 id는 코드 값을 쓴다. */
export function withBuiltInResearch(items: ResearchDef[]): ResearchDef[] {
  return [BATTERY_RESEARCH, ...items.filter((item) => item.id !== BATTERY_RESEARCH.id)]
}

export function isLocalHost() {
  const host = window.location.hostname
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]'
}

export function isAdminRequest() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  return path === '/admin' || window.location.hash === '#/admin'
}

export function loadResearch(): ResearchDef[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isResearchDef)
  } catch {
    return []
  }
}

export function saveResearch(items: ResearchDef[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

/** 선행이 끝났고 연구 포인트가 비용 이상일 때만 마치고, 그 비용만큼 뺀다. */
export function finishResearch(
  catalog: ResearchDef[],
  completed: string[],
  points: number,
  id: string,
): { completed: string[]; researchPoints: number } | null {
  if (completed.includes(id)) return null
  const item = catalog.find((entry) => entry.id === id)
  if (!item || !isResearchCost(item.cost) || points < item.cost) return null
  const done = new Set(completed)
  if (!item.requires.every((req) => done.has(req))) return null
  return { completed: [...completed, id], researchPoints: points - item.cost }
}

/** 0 이상의 정수만 연구 비용으로 받는다. */
export function researchCost(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null
  return Number(value)
}

/** 선행이 앞에 오도록 줄 세운다. 순환은 뒤에 붙인다. */
export function orderResearch(items: ResearchDef[]): ResearchDef[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  const incoming = new Map<string, number>()
  const children = new Map<string, string[]>()

  for (const item of items) {
    const reqs = item.requires.filter((id) => byId.has(id) && id !== item.id)
    incoming.set(item.id, reqs.length)
    for (const req of reqs) {
      const list = children.get(req) ?? []
      list.push(item.id)
      children.set(req, list)
    }
  }

  const ready = items.filter((item) => (incoming.get(item.id) ?? 0) === 0).map((item) => item.id)
  const ordered: ResearchDef[] = []
  const seen = new Set<string>()

  while (ready.length > 0) {
    const id = ready.shift()
    if (!id || seen.has(id)) continue
    seen.add(id)
    const item = byId.get(id)
    if (item) ordered.push(item)
    for (const child of children.get(id) ?? []) {
      const left = (incoming.get(child) ?? 1) - 1
      incoming.set(child, left)
      if (left === 0) ready.push(child)
    }
  }

  for (const item of items) {
    if (!seen.has(item.id)) ordered.push(item)
  }
  return ordered
}

export function researchDepth(items: ResearchDef[], id: string) {
  const byId = new Map(items.map((item) => [item.id, item]))
  const memo = new Map<string, number>()

  function depth(current: string, stack: Set<string>): number {
    const cached = memo.get(current)
    if (cached !== undefined) return cached
    if (stack.has(current)) return 0
    stack.add(current)
    const item = byId.get(current)
    const deps = item?.requires.filter((req) => byId.has(req) && req !== current) ?? []
    const value = deps.length === 0 ? 0 : 1 + Math.max(...deps.map((req) => depth(req, stack)))
    stack.delete(current)
    memo.set(current, value)
    return value
  }

  return depth(id, new Set())
}

/** 서로 선행이 되는 연구가 있으면 그 이름을 돌려준다. */
export function findResearchCycle(items: ResearchDef[]): string | null {
  const byId = new Map(items.map((item) => [item.id, item]))
  const color = new Map<string, 0 | 1 | 2>()

  function visit(id: string): string | null {
    const mark = color.get(id) ?? 0
    if (mark === 1) return byId.get(id)?.name || id
    if (mark === 2) return null
    color.set(id, 1)
    const item = byId.get(id)
    if (item) {
      for (const req of item.requires) {
        if (!byId.has(req)) continue
        const found = visit(req)
        if (found) return found
      }
    }
    color.set(id, 2)
    return null
  }

  for (const item of items) {
    const found = visit(item.id)
    if (found) return found
  }
  return null
}

function isResearchDef(value: unknown): value is ResearchDef {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<ResearchDef>
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.name === 'string' &&
    isResearchCost(item.cost) &&
    Array.isArray(item.requires) &&
    item.requires.every((req) => typeof req === 'string')
  )
}

function isResearchCost(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}
