import { countList, recipeById, type AssemblerState } from './assembler'
import {
  ASSEMBLER_PLAN,
  CHEST_PLAN,
  CONVEYOR_PLAN,
  INPUT_PLAN,
  LAB_PLAN,
  MINER_PLAN,
  OUTPUT_PLAN,
  type BuildCost,
} from './build'
import type { ItemId } from './items'
import { addItem, canConstructNear, isItemStorage, type Storage } from './storage'
import type { StartedGame } from './start'
import { structureAt, type Structure, type World } from './world'

export interface DemolishOutcome {
  state: StartedGame
  /** 실제로 없앤 건물. 없으면 맵은 그대로다. */
  removedId: string | null
  notice: string | null
}

/**
 * 터치한 칸의 건물 전체를 없앤다.
 * 건설에 쓴 것과 안에 있던 것은, 그 건물 중심에서 반경 5칸 안의 가장 가까운 보관함으로 돌린다.
 * 받을 보관함이 없으면 건물 왼쪽 위 칸에 임시 보관함을 둔다.
 */
export function demolishAt(state: StartedGame, x: number, y: number): DemolishOutcome {
  const structure = structureAt(state.world, x, y)
  if (!structure) return { state, removedId: null, notice: null }
  if (structure.kind === 'command-center') {
    return { state, removedId: null, notice: '커맨드 센터는 철거할 수 없습니다' }
  }
  if (structure.temporary) {
    return { state, removedId: null, notice: '임시 보관함은 안을 비우면 사라집니다' }
  }

  const carried = structure.kind === 'conveyor' ? state.belt?.[structure.id] : undefined
  const refund = withCarried(refundOf(state, structure), carried)
  const receiver = nearestStorage(state.world, state.storages, structure)
  let world = eraseStructure(state.world, structure)
  const storages: Record<string, Storage> = { ...state.storages }
  delete storages[structure.id]
  const assemblers: Record<string, AssemblerState> = { ...state.assemblers }
  delete assemblers[structure.id]
  const labs = { ...(state.labs ?? {}) }
  delete labs[structure.id]
  const belt = { ...(state.belt ?? {}) }
  delete belt[structure.id]
  const base = {
    ...state,
    world,
    storages,
    assemblers,
    labs,
    belt,
    researchPoints: state.researchPoints ?? 0,
    completedResearch: state.completedResearch ?? [],
  }

  if (refund.length === 0) {
    return { state: base, removedId: structure.id, notice: null }
  }

  if (receiver) {
    let storage = storages[receiver.id]
    if (storage) {
      for (const item of refund) storage = addItem(storage, item.id, item.count)
      storages[receiver.id] = storage
    }
    return { state: { ...base, storages }, removedId: structure.id, notice: null }
  }

  const placed = placeStash(world, structure.x, structure.y, refund)
  world = placed.world
  storages[placed.storage.id] = placed.storage
  return { state: { ...base, world, storages }, removedId: structure.id, notice: null }
}

function withCarried(refund: BuildCost[], itemId: ItemId | undefined): BuildCost[] {
  if (!itemId) return refund
  const found = refund.find((item) => item.id === itemId)
  if (!found) return [...refund, { id: itemId, count: 1 }]
  return refund.map((item) => (item.id === itemId ? { ...item, count: item.count + 1 } : item))
}

function refundOf(state: StartedGame, structure: Structure): BuildCost[] {
  const counts: Partial<Record<ItemId, number>> = {}
  const add = (id: ItemId, count: number) => {
    if (count <= 0) return
    counts[id] = (counts[id] ?? 0) + count
  }

  const plan =
    structure.kind === 'miner'
      ? MINER_PLAN
      : structure.kind === 'chest'
        ? CHEST_PLAN
        : structure.kind === 'conveyor'
          ? CONVEYOR_PLAN
          : structure.kind === 'assembler'
            ? ASSEMBLER_PLAN
            : structure.kind === 'lab'
              ? LAB_PLAN
              : null
  if (plan) for (const item of plan.cost) add(item.id, item.count)
  if (structure.port === 'input') for (const item of INPUT_PLAN.cost) add(item.id, item.count)
  if (structure.port === 'output') for (const item of OUTPUT_PLAN.cost) add(item.id, item.count)

  if (structure.kind === 'chest') {
    const storage = state.storages[structure.id]
    if (storage) for (const stack of storage.stacks) add(stack.id, stack.count)
  }

  if (structure.kind === 'assembler') {
    const machine = state.assemblers[structure.id]
    if (machine) for (const item of assemblerContents(machine)) add(item.id, item.count)
  }

  if (structure.kind === 'lab') {
    const lab = state.labs?.[structure.id]
    if (lab && lab.held > 0) add('science-pack', lab.held)
  }

  return countList(counts)
}

function assemblerContents(machine: AssemblerState): BuildCost[] {
  const counts: Partial<Record<ItemId, number>> = { ...machine.incoming }
  for (const item of countList(machine.outgoing)) {
    counts[item.id] = (counts[item.id] ?? 0) + item.count
  }
  if (machine.craftMs !== null) {
    const recipe = recipeById(machine.recipeId)
    if (recipe) for (const item of recipe.cost) counts[item.id] = (counts[item.id] ?? 0) + item.count
  }
  return countList(counts)
}

/** 자기 자신은 빼고, 중심 사이 유클리드 거리가 반경 안인 보관함 중 가장 가까운 것. */
function nearestStorage(world: World, storages: Record<string, Storage>, structure: Structure) {
  const ax = structure.x + structure.w / 2
  const ay = structure.y + structure.h / 2
  let best: { structure: Structure; dist: number } | null = null

  for (const other of world.structures) {
    if (other.id === structure.id || !isItemStorage(other.kind) || !storages[other.id]) continue
    const dx = ax - (other.x + other.w / 2)
    const dy = ay - (other.y + other.h / 2)
    if (!canConstructNear(dx, dy)) continue
    const dist = dx * dx + dy * dy
    const closer =
      !best ||
      dist < best.dist ||
      (dist === best.dist &&
        (other.y < best.structure.y || (other.y === best.structure.y && other.x < best.structure.x)))
    if (closer) best = { structure: other, dist }
  }

  return best?.structure ?? null
}

function eraseStructure(world: World, structure: Structure): World {
  return {
    ...world,
    tiles: world.tiles.map((tile) =>
      tile.structureId === structure.id ? { ...tile, structureId: null } : tile,
    ),
    structures: world.structures.filter((item) => item.id !== structure.id),
  }
}

function placeStash(world: World, x: number, y: number, items: BuildCost[]) {
  const id = stashId(world, x, y)
  const structure: Structure = {
    id,
    kind: 'chest',
    name: '임시 보관함',
    x,
    y,
    w: 1,
    h: 1,
    temporary: true,
  }
  const tiles = world.tiles.slice()
  const index = y * world.size + x
  tiles[index] = { ...tiles[index], structureId: id, tree: false }
  let storage: Storage = { id, name: structure.name, stacks: [] }
  for (const item of items) storage = addItem(storage, item.id, item.count)
  return {
    world: { ...world, tiles, structures: [...world.structures, structure] },
    storage,
  }
}

function stashId(world: World, x: number, y: number) {
  const base = `stash-${x}-${y}`
  if (!world.structures.some((structure) => structure.id === base)) return base
  let n = 2
  while (world.structures.some((structure) => structure.id === `${base}-${n}`)) n += 1
  return `${base}-${n}`
}
