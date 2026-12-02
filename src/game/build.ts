import { VIEWPORT_TILES } from './layout'
import type { ItemId } from './items'
import { canAfford, canConstructNear, isItemStorage, releaseEmptyStashes, spend, type Storage } from './storage'
import { structureAt, type Camera, type Direction, type PortKind, type Structure, type StructureKind, type World } from './world'

export interface BuildCost {
  id: ItemId
  count: number
}

export interface BuildingPlan {
  id: 'miner' | 'chest' | 'conveyor' | 'assembler' | PortKind
  name: string
  kind: StructureKind
  w: number
  h: number
  cost: BuildCost[]
}

/** 채굴기 하나는 보관함의 채굴기 하나를 쓴다. */
export const MINER_PLAN: BuildingPlan = {
  id: 'miner',
  name: '채굴기',
  kind: 'miner',
  w: 2,
  h: 2,
  cost: [{ id: 'miner', count: 1 }],
}

/** 나무상자 하나는 보관함의 나무상자 하나를 쓴다. */
export const CHEST_PLAN: BuildingPlan = {
  id: 'chest',
  name: '나무상자',
  kind: 'chest',
  w: 1,
  h: 1,
  cost: [{ id: 'chest', count: 1 }],
}

/** 컨베이어 한 칸은 보관함의 나무 컨베이어 하나를 쓴다. */
export const CONVEYOR_PLAN: BuildingPlan = {
  id: 'conveyor',
  name: '컨베이어',
  kind: 'conveyor',
  w: 1,
  h: 1,
  cost: [{ id: 'conveyor', count: 1 }],
}

/** 가로 2, 세로 3. 철판 8과 구리판 4를 쓴다. */
export const ASSEMBLER_PLAN: BuildingPlan = {
  id: 'assembler',
  name: '조합기',
  kind: 'assembler',
  w: 2,
  h: 3,
  cost: [
    { id: 'iron-plate', count: 8 },
    { id: 'copper-plate', count: 4 },
  ],
}

/** 컨베이어 한 칸 위에 올린다. 철판 하나를 쓴다. */
export const INPUT_PLAN: BuildingPlan = {
  id: 'input',
  name: '입력기',
  kind: 'conveyor',
  w: 1,
  h: 1,
  cost: [{ id: 'iron-plate', count: 1 }],
}

/** 컨베이어 한 칸 위에 올린다. 철판 하나를 쓴다. */
export const OUTPUT_PLAN: BuildingPlan = {
  id: 'output',
  name: '출력기',
  kind: 'conveyor',
  w: 1,
  h: 1,
  cost: [{ id: 'iron-plate', count: 1 }],
}

export type BuildTool = 'miner' | 'chest' | 'conveyor' | 'assembler' | PortKind

export function isPortPlan(plan: BuildingPlan): plan is BuildingPlan & { id: PortKind } {
  return plan.id === 'input' || plan.id === 'output'
}

export interface Placement {
  x: number
  y: number
}

export type PlacementBlock = 'none' | 'occupied' | 'short' | 'range' | 'belt'

export const BLOCK_LABEL: Record<Exclude<PlacementBlock, 'none'>, string> = {
  occupied: '여기에는 지을 수 없습니다',
  short: '자원이 부족합니다',
  range: '저장소 반경 밖입니다',
  belt: '컨베이어 위에만 놓을 수 있습니다',
}

export function clampPlacement(x: number, y: number, worldSize: number, w: number, h: number): Placement {
  return {
    x: clamp(x, 0, Math.max(0, worldSize - w)),
    y: clamp(y, 0, Math.max(0, worldSize - h)),
  }
}

/** 지금 화면 안에서 바로 지을 수 있는 자리. 없으면 화면 중앙. */
export function suggestPlacement(
  world: World,
  camera: Camera,
  plan: BuildingPlan,
  storages: Record<string, Storage>,
): Placement {
  const idealX = camera.x + (VIEWPORT_TILES - plan.w) / 2
  const idealY = camera.y + (VIEWPORT_TILES - plan.h) / 2
  const minX = Math.max(0, camera.x)
  const minY = Math.max(0, camera.y)
  const maxX = Math.min(world.size - plan.w, camera.x + VIEWPORT_TILES - plan.w)
  const maxY = Math.min(world.size - plan.h, camera.y + VIEWPORT_TILES - plan.h)
  let best: { x: number; y: number; score: number } | null = null

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (placementBlock(world, storages, plan, x, y) !== 'none') continue
      const score = Math.abs(x - idealX) + Math.abs(y - idealY)
      if (!best || score < best.score) best = { x, y, score }
    }
  }

  if (best) return { x: best.x, y: best.y }
  return clampPlacement(Math.round(idealX), Math.round(idealY), world.size, plan.w, plan.h)
}

/**
 * 건물 중심이, 비용을 모두 가진 저장소 중심에서 반경 안이어야 한다.
 * 자리의 건물은 막고, 자원이 아예 없으면 부족, 멀리 있으면 범위 밖이다.
 */
export function placementBlock(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan,
  x: number,
  y: number,
): PlacementBlock {
  if (isPortPlan(plan)) return portBlock(world, storages, plan, x, y)
  if (!footprintFree(world, x, y, plan.w, plan.h)) return 'occupied'
  return paymentBlock(world, storages, plan, x, y)
}

/**
 * 빈 컨베이어에는 새로 올린다.
 * 같은 장치가 있으면 방향만 바꿀 수 있고, 다른 장치가 있으면 막는다.
 */
function portBlock(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan,
  x: number,
  y: number,
): PlacementBlock {
  const belt = structureAt(world, x, y)
  if (!belt || belt.kind !== 'conveyor') return belt ? 'occupied' : 'belt'
  if (belt.port) return belt.port === plan.id ? 'none' : 'occupied'
  return paymentBlock(world, storages, plan, x, y)
}

function paymentBlock(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan,
  x: number,
  y: number,
): PlacementBlock {
  if (fundingStorage(world, storages, plan, x, y)) return 'none'
  if (fundableStructures(world, storages, plan).length > 0) return 'range'
  return 'short'
}

export function fundableStructures(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan,
): Structure[] {
  return world.structures.filter((structure) => {
    if (!isItemStorage(structure.kind)) return false
    const storage = storages[structure.id]
    return Boolean(storage && canAfford(storage, plan.cost))
  })
}

export function commitPlacement(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan,
  placement: Placement,
): { world: World; storages: Record<string, Storage> } | null {
  if (isPortPlan(plan)) return null
  const payerId = fundingStorage(world, storages, plan, placement.x, placement.y)
  if (!payerId || !footprintFree(world, placement.x, placement.y, plan.w, plan.h)) return null
  const storage = storages[payerId]
  const nextStorage = storage ? spend(storage, plan.cost) : null
  if (!nextStorage) return null

  const structure: Structure = {
    id: `${plan.kind}-${placement.x}-${placement.y}`,
    kind: plan.kind,
    name: plan.name,
    x: placement.x,
    y: placement.y,
    w: plan.w,
    h: plan.h,
  }
  const tiles = stampStructure(world, structure)
  const nextStorages: Record<string, Storage> = { ...storages, [payerId]: nextStorage }
  if (structure.kind === 'chest') nextStorages[structure.id] = emptyStorage(structure)

  return releaseEmptyStashes(
    { ...world, tiles, structures: [...world.structures, structure] },
    nextStorages,
  )
}

/**
 * 빈 컨베이어에는 입력기나 출력기를 붙인다.
 * 같은 장치가 이미 있으면 철판을 다시 쓰지 않고 바라보는 방향만 바꾼다.
 */
export function commitPort(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan & { id: PortKind },
  placement: Placement,
  portDir: Direction,
): { world: World; storages: Record<string, Storage> } | null {
  if (portBlock(world, storages, plan, placement.x, placement.y) !== 'none') return null
  const belt = structureAt(world, placement.x, placement.y)
  if (!belt || belt.kind !== 'conveyor') return null
  if (belt.port === plan.id) {
    return {
      world: {
        ...world,
        structures: world.structures.map((structure) =>
          structure.id === belt.id ? { ...structure, portDir } : structure,
        ),
      },
      storages,
    }
  }

  const payerId = fundingStorage(world, storages, plan, placement.x, placement.y)
  const spent = payerId ? spend(storages[payerId], plan.cost) : null
  if (!payerId || !spent) return null

  return releaseEmptyStashes(
    {
      ...world,
      structures: world.structures.map((structure) =>
        structure.id === belt.id ? { ...structure, port: plan.id, portDir } : structure,
      ),
    },
    { ...storages, [payerId]: spent },
  )
}

export type ConveyorTileStatus = 'place' | 'replace' | 'occupied' | 'short' | 'range'

export interface ConveyorTilePlan extends Placement {
  status: ConveyorTileStatus
}

/**
 * 드래그의 긴 축으로 한 줄을 만든다. 가로·세로가 같으면 가로를 따른다.
 * 같은 칸에서 손 떼면 방향이 없으므로 null.
 */
export function straightConveyorLine(
  start: Placement,
  end: Placement,
): { tiles: Placement[]; dir: Direction } | null {
  const dx = end.x - start.x
  const dy = end.y - start.y
  if (dx === 0 && dy === 0) return null

  if (Math.abs(dx) >= Math.abs(dy)) {
    const step = dx > 0 ? 1 : -1
    const tiles: Placement[] = []
    for (let x = start.x; x !== end.x + step; x += step) tiles.push({ x, y: start.y })
    return { tiles, dir: dx > 0 ? 'east' : 'west' }
  }

  const step = dy > 0 ? 1 : -1
  const tiles: Placement[] = []
  for (let y = start.y; y !== end.y + step; y += step) tiles.push({ x: start.x, y })
  return { tiles, dir: dy > 0 ? 'south' : 'north' }
}

/**
 * 줄에서 놓을 칸과 방향을 바꿀 칸.
 * 이미 있는 벨트는 비용을 쓰지 않는다. 빈 칸에서 쓴 컨베이어는 뒤 칸 계산에 반영한다.
 */
export function planConveyorLine(
  world: World,
  storages: Record<string, Storage>,
  tiles: Placement[],
): ConveyorTilePlan[] {
  let funds = storages
  return tiles.map((tile) => {
    const belt = structureAt(world, tile.x, tile.y)
    if (belt?.kind === 'conveyor') return { ...tile, status: 'replace' }
    if (!footprintFree(world, tile.x, tile.y, 1, 1)) return { ...tile, status: 'occupied' }
    const payerId = fundingStorage(world, funds, CONVEYOR_PLAN, tile.x, tile.y)
    if (!payerId) {
      const status = fundableStructures(world, funds, CONVEYOR_PLAN).length > 0 ? 'range' : 'short'
      return { ...tile, status }
    }
    const spent = spend(funds[payerId], CONVEYOR_PLAN.cost)
    if (!spent) return { ...tile, status: 'short' }
    funds = { ...funds, [payerId]: spent }
    return { ...tile, status: 'place' }
  })
}

/**
 * 빈 칸은 드래그 방향으로 짓고, 이미 있는 벨트는 그 방향으로 바꾼다.
 * 새 칸만 반경 안의 저장소에서 컨베이어 1개를 뺀다. 벨트의 입력기·출력기는 유지한다.
 */
export function commitConveyorLine(
  world: World,
  storages: Record<string, Storage>,
  tiles: Placement[],
  dir: Direction,
): { world: World; storages: Record<string, Storage> } | null {
  const planned = planConveyorLine(world, storages, tiles)
  if (!planned.some((tile) => tile.status === 'place' || tile.status === 'replace')) return null

  let funds = storages
  const nextTiles = world.tiles.slice()
  const added: Structure[] = []
  const turned = new Set<string>()

  for (const tile of planned) {
    if (tile.status === 'replace') {
      const belt = structureAt(world, tile.x, tile.y)
      if (belt?.kind === 'conveyor') turned.add(belt.id)
      continue
    }
    if (tile.status !== 'place') continue
    const payerId = fundingStorage(world, funds, CONVEYOR_PLAN, tile.x, tile.y)
    const spent = payerId ? spend(funds[payerId], CONVEYOR_PLAN.cost) : null
    if (!payerId || !spent) continue
    funds = { ...funds, [payerId]: spent }
    const structure: Structure = {
      id: `conveyor-${tile.x}-${tile.y}`,
      kind: 'conveyor',
      name: CONVEYOR_PLAN.name,
      x: tile.x,
      y: tile.y,
      w: 1,
      h: 1,
      dir,
    }
    added.push(structure)
    const index = tile.y * world.size + tile.x
    nextTiles[index] = { ...nextTiles[index], structureId: structure.id, tree: false }
  }

  if (added.length === 0 && turned.size === 0) return null
  const structures = world.structures.map((structure) =>
    turned.has(structure.id) ? { ...structure, dir } : structure,
  )
  return releaseEmptyStashes(
    { ...world, tiles: nextTiles, structures: [...structures, ...added] },
    funds,
  )
}

function fundingStorage(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan,
  x: number,
  y: number,
): string | null {
  const bx = x + plan.w / 2
  const by = y + plan.h / 2
  let best: { id: string; dist: number } | null = null

  for (const structure of fundableStructures(world, storages, plan)) {
    const dx = bx - (structure.x + structure.w / 2)
    const dy = by - (structure.y + structure.h / 2)
    if (!canConstructNear(dx, dy)) continue
    const dist = dx * dx + dy * dy
    if (!best || dist < best.dist) best = { id: structure.id, dist }
  }

  return best?.id ?? null
}

function emptyStorage(structure: Structure): Storage {
  return { id: structure.id, name: structure.name, stacks: [] }
}

function stampStructure(world: World, structure: Structure) {
  const tiles = world.tiles.slice()
  for (let dy = 0; dy < structure.h; dy++) {
    for (let dx = 0; dx < structure.w; dx++) {
      const index = (structure.y + dy) * world.size + (structure.x + dx)
      tiles[index] = { ...tiles[index], structureId: structure.id, tree: false }
    }
  }
  return tiles
}

function footprintFree(world: World, x: number, y: number, w: number, h: number) {
  if (x < 0 || y < 0 || x + w > world.size || y + h > world.size) return false
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (world.tiles[(y + dy) * world.size + (x + dx)].structureId) return false
    }
  }
  return true
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
