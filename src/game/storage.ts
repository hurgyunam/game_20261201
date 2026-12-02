import type { ItemId } from './items'
import { ITEM_LABEL, ITEM_ORDER } from './items'
import type { StructureKind, World } from './world'

/** 건설이 가능한 거리(칸). 필요한 자원이 있는 저장소 중심에서 이 원 밖이면 건설 자체가 되지 않는다. */
export const CONSTRUCTION_RADIUS = 5

export interface StorageStack {
  id: ItemId
  name: string
  count: number
}

/** 한 건물의 보관함. 다른 저장소와 배열을 공유하지 않는다. */
export interface Storage {
  id: string
  name: string
  stacks: StorageStack[]
}

export function isItemStorage(kind: StructureKind): boolean {
  return kind === 'command-center' || kind === 'chest'
}

export function stacksFrom(counts: Partial<Record<ItemId, number>>): StorageStack[] {
  const stacks: StorageStack[] = []
  for (const id of ITEM_ORDER) {
    const count = counts[id] ?? 0
    if (count <= 0) continue
    stacks.push({ id, name: ITEM_LABEL[id], count })
  }
  return stacks
}

export function canConstructNear(
  dx: number,
  dy: number,
  radius = CONSTRUCTION_RADIUS,
): boolean {
  return dx * dx + dy * dy <= radius * radius
}

export function canAfford(storage: Storage, cost: Array<{ id: ItemId; count: number }>): boolean {
  return cost.every((item) => stackCount(storage, item.id) >= item.count)
}

/** 보관함에 항목을 더한다. 다른 저장소 배열은 건드리지 않는다. */
export function addItem(storage: Storage, id: ItemId, count: number): Storage {
  const counts: Partial<Record<ItemId, number>> = {}
  for (const stack of storage.stacks) counts[stack.id] = stack.count
  counts[id] = (counts[id] ?? 0) + count
  return { ...storage, stacks: stacksFrom(counts) }
}

/** 한 저장소에서 비용을 모두 뺀 새 보관함. 부족하면 null. */
export function spend(storage: Storage, cost: Array<{ id: ItemId; count: number }>): Storage | null {
  if (!canAfford(storage, cost)) return null
  const counts: Partial<Record<ItemId, number>> = {}
  for (const stack of storage.stacks) counts[stack.id] = stack.count
  for (const item of cost) counts[item.id] = (counts[item.id] ?? 0) - item.count
  return { ...storage, stacks: stacksFrom(counts) }
}

function stackCount(storage: Storage, id: ItemId) {
  return storage.stacks.find((stack) => stack.id === id)?.count ?? 0
}

/** 안이 빈 임시 보관함은 칸에서 치운다. 물건이 남아 있으면 그대로 둔다. */
export function releaseEmptyStashes(world: World, storages: Record<string, Storage>) {
  const emptyIds = world.structures
    .filter((structure) => structure.temporary && (storages[structure.id]?.stacks.length ?? 0) === 0)
    .map((structure) => structure.id)
  if (emptyIds.length === 0) return { world, storages }

  const empty = new Set(emptyIds)
  const nextStorages = { ...storages }
  for (const id of emptyIds) delete nextStorages[id]
  return {
    world: {
      ...world,
      tiles: world.tiles.map((tile) =>
        tile.structureId && empty.has(tile.structureId) ? { ...tile, structureId: null } : tile,
      ),
      structures: world.structures.filter((structure) => !empty.has(structure.id)),
    },
    storages: nextStorages,
  }
}
