import { VIEWPORT_TILES } from './layout'
import type { ItemId } from './items'
import { canAfford, canConstructNear, isItemStorage, releaseEmptyStashes, spend, type Storage } from './storage'
import { structureAt, type Camera, type Direction, type PortKind, type Structure, type StructureKind, type World } from './world'

export interface BuildCost {
  id: ItemId
  count: number
}

export interface BuildingPlan {
  id:
    | 'miner'
    | 'powered-miner'
    | 'chest'
    | 'conveyor'
    | 'pipe'
    | 'power-line'
    | 'assembler'
    | 'lab'
    | 'water-wheel'
    | 'pump'
    | 'steam-generator'
    | 'battery'
    | PortKind
  name: string
  kind: StructureKind
  w: number
  h: number
  cost: BuildCost[]
}

/** 재래식 채굴기 하나는 보관함의 재래식 채굴기 하나를 쓴다. 동력이 없어도 캔다. */
export const MINER_PLAN: BuildingPlan = {
  id: 'miner',
  name: '재래식 채굴기',
  kind: 'miner',
  w: 2,
  h: 2,
  cost: [{ id: 'miner', count: 1 }],
}

/** 동력 채굴기 하나는 보관함의 채굴기 하나를 쓴다. 동력이 있어야 캔다. */
export const POWERED_MINER_PLAN: BuildingPlan = {
  id: 'powered-miner',
  name: '채굴기',
  kind: 'powered-miner',
  w: 2,
  h: 2,
  cost: [{ id: 'powered-miner', count: 1 }],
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

/** 수도관 한 칸은 보관함의 수도관 하나를 쓴다. 방향 없이 이어진다. */
export const PIPE_PLAN: BuildingPlan = {
  id: 'pipe',
  name: '수도관',
  kind: 'pipe',
  w: 1,
  h: 1,
  cost: [{ id: 'pipe', count: 1 }],
}

/** 동력선 한 칸은 보관함의 동력선 하나를 쓴다. 컨베이어·수도관 위에 겹친다. */
export const POWER_LINE_PLAN: BuildingPlan = {
  id: 'power-line',
  name: '동력선',
  kind: 'power-line',
  w: 1,
  h: 1,
  cost: [{ id: 'power-line', count: 1 }],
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

/** 물 칸에만 둔다. 나무 8과 철판 4를 쓴다. */
export const WATER_WHEEL_PLAN: BuildingPlan = {
  id: 'water-wheel',
  name: '물레방아',
  kind: 'water-wheel',
  w: 1,
  h: 1,
  cost: [
    { id: 'wood', count: 8 },
    { id: 'iron-plate', count: 4 },
  ],
}

/** 물 칸에만 둔다. 철판 4와 철봉 2를 쓴다. */
export const PUMP_PLAN: BuildingPlan = {
  id: 'pump',
  name: '물 펌프',
  kind: 'pump',
  w: 1,
  h: 1,
  cost: [
    { id: 'iron-plate', count: 4 },
    { id: 'iron-rod', count: 2 },
  ],
}

/** 가로 2, 세로 1. 철판 12, 강철 8, 톱니바퀴 4를 쓴다. */
export const STEAM_PLAN: BuildingPlan = {
  id: 'steam-generator',
  name: '증기 발전기',
  kind: 'steam-generator',
  w: 2,
  h: 1,
  cost: [
    { id: 'iron-plate', count: 12 },
    { id: 'steel', count: 8 },
    { id: 'gear', count: 4 },
  ],
}

/** 가로 2, 세로 2. 강철 8, 구리판 8, 톱니바퀴 4를 쓴다. 연구 「배터리」를 마친 뒤에 건설한다. */
export const BATTERY_PLAN: BuildingPlan = {
  id: 'battery',
  name: '배터리',
  kind: 'battery',
  w: 2,
  h: 2,
  cost: [
    { id: 'steel', count: 8 },
    { id: 'copper-plate', count: 8 },
    { id: 'gear', count: 4 },
  ],
}

/** 가로 2, 세로 2. 철판 10과 구리판 10을 쓴다. */
export const LAB_PLAN: BuildingPlan = {
  id: 'lab',
  name: '연구소',
  kind: 'lab',
  w: 2,
  h: 2,
  cost: [
    { id: 'iron-plate', count: 10 },
    { id: 'copper-plate', count: 10 },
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

export type BuildTool =
  | 'miner'
  | 'powered-miner'
  | 'chest'
  | 'conveyor'
  | 'pipe'
  | 'power-line'
  | 'assembler'
  | 'lab'
  | 'water-wheel'
  | 'pump'
  | 'steam-generator'
  | 'battery'
  | PortKind

export type LineTool = 'conveyor' | 'pipe' | 'power-line'

export function isLineTool(tool: BuildTool): tool is LineTool {
  return tool === 'conveyor' || tool === 'pipe' || tool === 'power-line'
}

export function isBuildTool(id: string): id is BuildTool {
  return (
    id === 'miner' ||
    id === 'powered-miner' ||
    id === 'chest' ||
    id === 'conveyor' ||
    id === 'pipe' ||
    id === 'power-line' ||
    id === 'assembler' ||
    id === 'lab' ||
    id === 'water-wheel' ||
    id === 'pump' ||
    id === 'steam-generator' ||
    id === 'battery' ||
    id === 'input' ||
    id === 'output'
  )
}

export function linePlan(tool: LineTool): BuildingPlan {
  if (tool === 'pipe') return PIPE_PLAN
  if (tool === 'power-line') return POWER_LINE_PLAN
  return CONVEYOR_PLAN
}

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

/** 지금 보는 7×7에서 건물 전체가 한가운데에 오도록 왼쪽 위를 둔다. 막을 수 없는 자리여도 그대로다. */
export function centerPlacement(camera: Camera, plan: BuildingPlan, worldSize: number): Placement {
  return clampPlacement(
    camera.x + Math.floor((VIEWPORT_TILES - plan.w) / 2),
    camera.y + Math.floor((VIEWPORT_TILES - plan.h) / 2),
    worldSize,
    plan.w,
    plan.h,
  )
}

/** 손가락이 건물 한가운데에 오도록 왼쪽 위를 고른다. */
export function placementCenteredOn(x: number, y: number, w: number, h: number, worldSize: number): Placement {
  return clampPlacement(Math.round(x - w / 2), Math.round(y - h / 2), worldSize, w, h)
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
  if (!footprintFree(world, x, y, plan.w, plan.h, plan.kind)) return 'occupied'
  return paymentBlock(world, storages, plan, x, y)
}

/** 빈 컨베이어 칸에만 올린다. 장치 방향은 자리와 상관없다. */
function portBlock(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan,
  x: number,
  y: number,
): PlacementBlock {
  const belt = structureAt(world, x, y)
  if (!belt || belt.kind !== 'conveyor') return belt ? 'occupied' : 'belt'
  if (belt.port) return 'occupied'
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
  if (!payerId || !footprintFree(world, placement.x, placement.y, plan.w, plan.h, plan.kind)) return null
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

/** 컨베이어는 그대로 둔다. 입력기는 넣을 건물 쪽, 출력기는 물건이 나오는 쪽에 붙인다. */
export function commitPort(
  world: World,
  storages: Record<string, Storage>,
  plan: BuildingPlan & { id: PortKind },
  placement: Placement,
  portDir: Direction,
): { world: World; storages: Record<string, Storage> } | null {
  if (portBlock(world, storages, plan, placement.x, placement.y) !== 'none') return null
  const belt = structureAt(world, placement.x, placement.y)
  const payerId = fundingStorage(world, storages, plan, placement.x, placement.y)
  const spent = payerId ? spend(storages[payerId], plan.cost) : null
  if (!belt || !payerId || !spent) return null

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

export type ConveyorTileStatus = 'place' | 'occupied' | 'short' | 'range'

export interface ConveyorTilePlan extends Placement {
  status: ConveyorTileStatus
}

export interface DirectedPlacement extends Placement {
  dir: Direction
}

/**
 * 시작에서 끝까지 한 줄을 만든다. 긴 축을 먼저 가고 짧은 축으로 한 번 꺾는다.
 * 두 축 길이가 같으면 가로를 먼저 간다. 같은 칸에서 손 떼면 null.
 * 각 칸은 다음 칸을 바라보고, 마지막 칸은 그 줄의 진행 방향을 유지한다.
 */
export function conveyorDragLine(start: Placement, end: Placement): DirectedPlacement[] | null {
  const dx = end.x - start.x
  const dy = end.y - start.y
  if (dx === 0 && dy === 0) return null

  const hDir: Direction = dx > 0 ? 'east' : 'west'
  const vDir: Direction = dy > 0 ? 'south' : 'north'
  const hStep = Math.sign(dx)
  const vStep = Math.sign(dy)

  if (dy === 0) return inclusive(start.x, end.x, hStep, (x) => ({ x, y: start.y, dir: hDir }))
  if (dx === 0) return inclusive(start.y, end.y, vStep, (y) => ({ x: start.x, y, dir: vDir }))

  if (Math.abs(dx) >= Math.abs(dy)) {
    return [
      ...exclusive(start.x, end.x, hStep, (x) => ({ x, y: start.y, dir: hDir })),
      ...inclusive(start.y, end.y, vStep, (y) => ({ x: end.x, y, dir: vDir })),
    ]
  }

  return [
    ...exclusive(start.y, end.y, vStep, (y) => ({ x: start.x, y, dir: vDir })),
    ...inclusive(start.x, end.x, hStep, (x) => ({ x, y: end.y, dir: hDir })),
  ]
}

function exclusive(from: number, until: number, step: number, at: (value: number) => DirectedPlacement) {
  const tiles: DirectedPlacement[] = []
  for (let value = from; value !== until; value += step) tiles.push(at(value))
  return tiles
}

function inclusive(from: number, to: number, step: number, at: (value: number) => DirectedPlacement) {
  return exclusive(from, to + step, step, at)
}

/** 줄에서 실제로 놓을 칸. 앞칸에서 쓴 재료는 뒤 칸 계산에 반영한다. */
export function planTileLine<T extends Placement>(
  world: World,
  storages: Record<string, Storage>,
  tiles: T[],
  plan: BuildingPlan,
): (T & ConveyorTilePlan)[] {
  let funds = storages
  return tiles.map((tile) => {
    if (!footprintFree(world, tile.x, tile.y, 1, 1, plan.kind)) return { ...tile, status: 'occupied' }
    const payerId = fundingStorage(world, funds, plan, tile.x, tile.y)
    if (!payerId) {
      const status = fundableStructures(world, funds, plan).length > 0 ? 'range' : 'short'
      return { ...tile, status }
    }
    const spent = spend(funds[payerId], plan.cost)
    if (!spent) return { ...tile, status: 'short' }
    funds = { ...funds, [payerId]: spent }
    return { ...tile, status: 'place' }
  })
}

/** 줄에서 실제로 놓을 칸. 앞칸에서 쓴 컨베이어는 뒤 칸 계산에 반영한다. */
export function planConveyorLine<T extends Placement>(
  world: World,
  storages: Record<string, Storage>,
  tiles: T[],
): (T & ConveyorTilePlan)[] {
  return planTileLine(world, storages, tiles, CONVEYOR_PLAN)
}

/** 빈 칸만 놓고, 칸마다 줄이 정한 방향을 따른다. 칸마다 반경 안의 저장소에서 컨베이어 1개를 뺀다. */
export function commitConveyorLine(
  world: World,
  storages: Record<string, Storage>,
  tiles: DirectedPlacement[],
): { world: World; storages: Record<string, Storage> } | null {
  return commitTileLine(world, storages, tiles, CONVEYOR_PLAN, (nextTiles, structure, tile) => {
    const placed: Structure = { ...structure, dir: tile.dir }
    const index = tile.y * world.size + tile.x
    nextTiles[index] = { ...nextTiles[index], structureId: placed.id, tree: false }
    return placed
  })
}

/** 빈 땅만 놓고, 칸마다 반경 안의 저장소에서 수도관 1개를 뺀다. */
export function commitPipeLine(
  world: World,
  storages: Record<string, Storage>,
  tiles: DirectedPlacement[],
): { world: World; storages: Record<string, Storage> } | null {
  return commitTileLine(world, storages, tiles, PIPE_PLAN, (nextTiles, structure, tile) => {
    const index = tile.y * world.size + tile.x
    nextTiles[index] = { ...nextTiles[index], structureId: structure.id, tree: false }
    return structure
  })
}

/** 땅, 컨베이어, 수도관 위에 겹쳐 놓고, 칸마다 동력선 1개를 뺀다. */
export function commitPowerLine(
  world: World,
  storages: Record<string, Storage>,
  tiles: DirectedPlacement[],
): { world: World; storages: Record<string, Storage> } | null {
  return commitTileLine(world, storages, tiles, POWER_LINE_PLAN, (nextTiles, structure, tile) => {
    const index = tile.y * world.size + tile.x
    nextTiles[index] = { ...nextTiles[index], powerLineId: structure.id, tree: false }
    return structure
  })
}

function commitTileLine(
  world: World,
  storages: Record<string, Storage>,
  tiles: DirectedPlacement[],
  plan: BuildingPlan,
  place: (tiles: World['tiles'], structure: Structure, tile: DirectedPlacement) => Structure,
): { world: World; storages: Record<string, Storage> } | null {
  const planned = planTileLine(world, storages, tiles, plan)
  if (!planned.some((tile) => tile.status === 'place')) return null

  let funds = storages
  const nextTiles = world.tiles.slice()
  const added: Structure[] = []

  for (const tile of planned) {
    if (tile.status !== 'place') continue
    const payerId = fundingStorage(world, funds, plan, tile.x, tile.y)
    const spent = payerId ? spend(funds[payerId], plan.cost) : null
    if (!payerId || !spent) continue
    funds = { ...funds, [payerId]: spent }
    const structure: Structure = {
      id: `${plan.kind}-${tile.x}-${tile.y}`,
      kind: plan.kind,
      name: plan.name,
      x: tile.x,
      y: tile.y,
      w: 1,
      h: 1,
    }
    added.push(place(nextTiles, structure, tile))
  }

  if (added.length === 0) return null
  return releaseEmptyStashes(
    { ...world, tiles: nextTiles, structures: [...world.structures, ...added] },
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

function footprintFree(world: World, x: number, y: number, w: number, h: number, kind: StructureKind) {
  if (x < 0 || y < 0 || x + w > world.size || y + h > world.size) return false
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (!tileAllows(world, x + dx, y + dy, kind)) return false
    }
  }
  return true
}

/**
 * 물 칸에는 물레방아와 물 펌프만 놓는다.
 * 동력선은 물 위에는 없고, 컨베이어·수도관·빈 땅 위에 겹친다.
 */
function tileAllows(world: World, x: number, y: number, kind: StructureKind) {
  const tile = world.tiles[y * world.size + x]
  if (!tile) return false
  if (kind === 'power-line') {
    if (tile.floor === 'water' || tile.powerLineId) return false
    if (!tile.structureId) return true
    const ground = world.structures.find((structure) => structure.id === tile.structureId)
    return ground?.kind === 'conveyor' || ground?.kind === 'pipe'
  }
  if (tile.structureId) return false
  if (kind === 'conveyor' || kind === 'pipe') return tile.floor !== 'water'
  if (kind === 'water-wheel' || kind === 'pump') return tile.floor === 'water'
  return tile.floor !== 'water' && !tile.powerLineId
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
