import { VIEWPORT_TILES } from './layout'
import type { ItemId } from './items'
import { canAfford, canConstructNear, isItemStorage, spend, type Storage } from './storage'
import type { Camera, Structure, StructureKind, World } from './world'

export interface BuildCost {
  id: ItemId
  count: number
}

export interface BuildingPlan {
  id: 'miner'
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

export interface Placement {
  x: number
  y: number
}

export type PlacementBlock = 'none' | 'occupied' | 'short' | 'range'

export const BLOCK_LABEL: Record<Exclude<PlacementBlock, 'none'>, string> = {
  occupied: '여기에는 지을 수 없습니다',
  short: '자원이 부족합니다',
  range: '저장소 반경 밖입니다',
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
  if (!footprintFree(world, x, y, plan.w, plan.h)) return 'occupied'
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
  const tiles = world.tiles.slice()
  for (let dy = 0; dy < plan.h; dy++) {
    for (let dx = 0; dx < plan.w; dx++) {
      const index = (placement.y + dy) * world.size + (placement.x + dx)
      const tile = tiles[index]
      tiles[index] = { ...tile, structureId: structure.id, tree: false }
    }
  }

  return {
    world: { ...world, tiles, structures: [...world.structures, structure] },
    storages: { ...storages, [payerId]: nextStorage },
  }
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
