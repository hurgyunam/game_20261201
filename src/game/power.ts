import { DIRECTION_STEP, type Structure, type World } from './world'

/** 물류가 한 번 도는 간격. 동력 채굴기는 이 간격마다 1개를 캔다. */
export const TICK_MS = 500

/** 기계 하나가 켜져 있으려면 필요한 동력. */
export const MACHINE_DRAW = 1

/** 물레방아 하나. 채굴기 5, 조합기 2, 연구소 1을 동시에 돌린다. */
export const WATER_WHEEL_SUPPLY = 8

/** 증기 발전기 하나. 물레방아의 5배. */
export const STEAM_SUPPLY = 40

/** 증기 발전기가 석탄 하나를 태우는 시간. 물이 있을 때만 줄어든다. */
export const COAL_BURN_MS = 60_000

export interface SteamState {
  id: string
  coal: number
  /** 타고 있는 석탄의 남은 시간. 물이 끊기면 줄어들지 않는다. */
  burnMs: number | null
}

export function emptySteam(id: string): SteamState {
  return { id, coal: 0, burnMs: null }
}

export function acceptCoal(state: SteamState): SteamState {
  return { ...state, coal: state.coal + 1 }
}

/**
 * 물이 이어져 있을 때만 석탄을 태운다.
 * 한 덩이가 끝나면 바로 다음 석탄을 물린다.
 */
export function burnSteam(state: SteamState, elapsedMs: number, watered: boolean): SteamState {
  if (!watered) return state
  let coal = state.coal
  let burnMs = state.burnMs
  if (burnMs === null || burnMs <= 0) {
    if (coal <= 0) return burnMs === null ? state : { ...state, burnMs: null }
    coal -= 1
    burnMs = COAL_BURN_MS
  }
  burnMs -= elapsedMs
  while (burnMs <= 0 && coal > 0) {
    coal -= 1
    burnMs += COAL_BURN_MS
  }
  if (burnMs <= 0) burnMs = null
  if (coal === state.coal && burnMs === state.burnMs) return state
  return { ...state, coal, burnMs }
}

export function steamProduces(state: SteamState, watered: boolean) {
  return watered && state.burnMs !== null && state.burnMs > 0
}

const POWERED_KIND = new Set<Structure['kind']>([
  'water-wheel',
  'steam-generator',
  'powered-miner',
  'assembler',
  'lab',
])

/**
 * 동력선으로 이어진 망마다 공급을 합친다.
 * 건물이 서로 다른 동력선을 맞닿으면 그 선도 한 망으로 잇는다.
 * 소비는 더 위, 더 왼쪽 기계부터 1씩 채우고, 남은 생산은 버린다.
 */
export function allocatePower(world: World, liveSteam: Set<string>): Set<string> {
  const lines = world.structures.filter((structure) => structure.kind === 'power-line')
  if (lines.length === 0) return new Set()

  const parent = new Map<string, string>()
  for (const line of lines) parent.set(line.id, line.id)

  const find = (id: string) => {
    let root = id
    while (parent.get(root) !== root) root = parent.get(root) ?? root
    let cursor = id
    while (cursor !== root) {
      const next = parent.get(cursor) ?? root
      parent.set(cursor, root)
      cursor = next
    }
    return root
  }
  const union = (a: string, b: string) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }

  const lineAt = new Map<string, string>()
  for (const line of lines) lineAt.set(`${line.x}:${line.y}`, line.id)
  for (const line of lines) {
    for (const step of Object.values(DIRECTION_STEP)) {
      const other = lineAt.get(`${line.x + step.x}:${line.y + step.y}`)
      if (other) union(line.id, other)
    }
  }

  const linked = world.structures.filter((structure) => POWERED_KIND.has(structure.kind))
  const touches = new Map<string, string[]>()
  for (const structure of linked) {
    const ids = adjacentLineIds(world, structure)
    if (ids.length === 0) continue
    touches.set(structure.id, ids)
    for (let index = 1; index < ids.length; index += 1) union(ids[0], ids[index])
  }

  const supply = new Map<string, number>()
  const consumers = new Map<string, Structure[]>()
  for (const structure of linked) {
    const ids = touches.get(structure.id)
    if (!ids || ids.length === 0) continue
    const root = find(ids[0])
    if (structure.kind === 'water-wheel') {
      supply.set(root, (supply.get(root) ?? 0) + WATER_WHEEL_SUPPLY)
    } else if (structure.kind === 'steam-generator' && liveSteam.has(structure.id)) {
      supply.set(root, (supply.get(root) ?? 0) + STEAM_SUPPLY)
    } else if (
      structure.kind === 'powered-miner' ||
      structure.kind === 'assembler' ||
      structure.kind === 'lab'
    ) {
      const list = consumers.get(root) ?? []
      list.push(structure)
      consumers.set(root, list)
    }
  }

  const powered = new Set<string>()
  for (const [root, machines] of consumers) {
    let left = supply.get(root) ?? 0
    machines.sort(byPosition)
    for (const machine of machines) {
      if (left < MACHINE_DRAW) break
      left -= MACHINE_DRAW
      powered.add(machine.id)
    }
  }
  return powered
}

/** 증기 발전기를 태우고, 이번 틱에 동력을 받은 기계 id를 돌려준다. */
export function stepPower(world: World, steams: Record<string, SteamState>, elapsedMs: number) {
  let next = steams
  let changed = false
  const live = new Set<string>()

  for (const structure of world.structures) {
    if (structure.kind !== 'steam-generator') continue
    const current = next[structure.id] ?? emptySteam(structure.id)
    const watered = steamHasWater(world, structure)
    const burned = burnSteam(current, elapsedMs, watered)
    if (burned !== current) {
      if (!changed) {
        next = { ...steams }
        changed = true
      }
      next[structure.id] = burned
    }
    if (steamProduces(burned, watered)) live.add(structure.id)
  }

  return { steams: changed ? next : steams, powered: allocatePower(world, live) }
}

/** 물 위의 펌프와 수도관으로 이어져 있으면 참. */
export function steamHasWater(world: World, steam: Structure) {
  const pipes = wateredPipes(world)
  for (let dy = 0; dy < steam.h; dy += 1) {
    for (let dx = 0; dx < steam.w; dx += 1) {
      for (const step of Object.values(DIRECTION_STEP)) {
        const x = steam.x + dx + step.x
        const y = steam.y + dy + step.y
        const neighbor = structureOn(world, x, y)
        if (neighbor?.kind === 'pipe' && pipes.has(neighbor.id)) return true
      }
    }
  }
  return false
}

function wateredPipes(world: World) {
  const at = new Map<string, Structure>()
  for (const structure of world.structures) {
    if (structure.kind === 'pipe') at.set(`${structure.x}:${structure.y}`, structure)
  }

  const watered = new Set<string>()
  const queue: Structure[] = []
  for (const structure of world.structures) {
    if (structure.kind !== 'pump') continue
    const tile = world.tiles[structure.y * world.size + structure.x]
    if (tile?.floor !== 'water') continue
    for (const step of Object.values(DIRECTION_STEP)) {
      const pipe = at.get(`${structure.x + step.x}:${structure.y + step.y}`)
      if (!pipe || watered.has(pipe.id)) continue
      watered.add(pipe.id)
      queue.push(pipe)
    }
  }

  while (queue.length > 0) {
    const pipe = queue.pop()
    if (!pipe) break
    for (const step of Object.values(DIRECTION_STEP)) {
      const next = at.get(`${pipe.x + step.x}:${pipe.y + step.y}`)
      if (!next || watered.has(next.id)) continue
      watered.add(next.id)
      queue.push(next)
    }
  }
  return watered
}

function adjacentLineIds(world: World, structure: Structure) {
  const ids: string[] = []
  const seen = new Set<string>()
  for (let dy = 0; dy < structure.h; dy += 1) {
    for (let dx = 0; dx < structure.w; dx += 1) {
      for (const step of Object.values(DIRECTION_STEP)) {
        const x = structure.x + dx + step.x
        const y = structure.y + dy + step.y
        if (x < 0 || y < 0 || x >= world.size || y >= world.size) continue
        const id = world.tiles[y * world.size + x]?.powerLineId
        if (!id || seen.has(id)) continue
        seen.add(id)
        ids.push(id)
      }
    }
  }
  return ids
}

function structureOn(world: World, x: number, y: number) {
  if (x < 0 || y < 0 || x >= world.size || y >= world.size) return null
  const id = world.tiles[y * world.size + x]?.structureId
  if (!id) return null
  return world.structures.find((structure) => structure.id === id) ?? null
}

function byPosition(a: Structure, b: Structure) {
  if (a.y !== b.y) return a.y - b.y
  if (a.x !== b.x) return a.x - b.x
  if (a.id < b.id) return -1
  if (a.id > b.id) return 1
  return 0
}
