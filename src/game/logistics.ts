import { DEPOSIT_ITEM } from './items'
import { addItem, type Storage } from './storage'
import { DIRECTION_STEP, structureAt, type Structure, type World } from './world'

/** 채굴 한 번의 간격. 상자로 이어진 컨베이어가 있을 때만 바닥이 1 준다. */
export const MINING_MS = 1000

export interface LogisticsState {
  world: World
  storages: Record<string, Storage>
}

/**
 * 채굴기마다 한 칸을 캐서, 가장자리에서 컨베이어 방향을 따라 처음 만나는 상자에 넣는다.
 * 남은 양이 같으면 더 위, 그다음 더 왼쪽 칸을 고른다.
 * 밖으로 향하는 컨베이어가 여러 개면 더 위·더 왼쪽부터 길을 찾고, 상자에 닿는 첫 길을 쓴다.
 */
export function stepLogistics(state: LogisticsState): LogisticsState {
  const miners = state.world.structures
    .filter((structure) => structure.kind === 'miner')
    .sort(byPosition)

  let world = state.world
  let storages = state.storages
  for (const miner of miners) {
    const next = mineOne(world, storages, miner)
    if (!next) continue
    world = next.world
    storages = next.storages
  }

  if (world === state.world && storages === state.storages) return state
  return { world, storages }
}

function mineOne(world: World, storages: Record<string, Storage>, miner: Structure): LogisticsState | null {
  const chest = firstChest(world, miner)
  const storage = chest ? storages[chest.id] : undefined
  const source = richestDeposit(world, miner)
  if (!chest || !storage || !source) return null

  const tiles = world.tiles.slice()
  const tile = tiles[source.index]
  const deposit = tile.deposit
  if (!deposit || deposit.amount <= 0) return null
  const amount = deposit.amount - 1
  tiles[source.index] = {
    ...tile,
    deposit: amount > 0 ? { kind: deposit.kind, amount } : null,
  }

  return {
    world: { ...world, tiles },
    storages: {
      ...storages,
      [chest.id]: addItem(storage, DEPOSIT_ITEM[deposit.kind], 1),
    },
  }
}

function richestDeposit(world: World, miner: Structure) {
  let best: { index: number; amount: number; x: number; y: number } | null = null
  for (let dy = 0; dy < miner.h; dy++) {
    for (let dx = 0; dx < miner.w; dx++) {
      const x = miner.x + dx
      const y = miner.y + dy
      const index = y * world.size + x
      const amount = world.tiles[index]?.deposit?.amount ?? 0
      if (amount <= 0) continue
      if (!best || amount > best.amount || (amount === best.amount && (y < best.y || (y === best.y && x < best.x)))) {
        best = { index, amount, x, y }
      }
    }
  }
  return best
}

function firstChest(world: World, miner: Structure): Structure | null {
  const belts = edgeConveyors(world, miner).sort(byPosition)
  for (const belt of belts) {
    if (!pointsOut(miner, belt)) continue
    const chest = follow(world, belt)
    if (chest) return chest
  }
  return null
}

function edgeConveyors(world: World, miner: Structure) {
  const found = new Map<string, Structure>()
  for (let dy = 0; dy < miner.h; dy++) {
    for (let dx = 0; dx < miner.w; dx++) {
      const x = miner.x + dx
      const y = miner.y + dy
      for (const step of Object.values(DIRECTION_STEP)) {
        const belt = structureAt(world, x + step.x, y + step.y)
        if (belt?.kind === 'conveyor' && belt.dir) found.set(belt.id, belt)
      }
    }
  }
  return [...found.values()]
}

function pointsOut(miner: Structure, belt: Structure) {
  if (!belt.dir) return false
  const step = DIRECTION_STEP[belt.dir]
  const x = belt.x + step.x
  const y = belt.y + step.y
  return x < miner.x || y < miner.y || x >= miner.x + miner.w || y >= miner.y + miner.h
}

function follow(world: World, start: Structure): Structure | null {
  const seen = new Set<string>()
  let current = start
  while (current.kind === 'conveyor' && current.dir) {
    if (seen.has(current.id)) return null
    seen.add(current.id)
    const step = DIRECTION_STEP[current.dir]
    const next = structureAt(world, current.x + step.x, current.y + step.y)
    if (!next) return null
    if (next.kind === 'chest') return next
    if (next.kind !== 'conveyor') return null
    current = next
  }
  return null
}

function byPosition(a: Structure, b: Structure) {
  if (a.y !== b.y) return a.y - b.y
  if (a.x !== b.x) return a.x - b.x
  if (a.id < b.id) return -1
  if (a.id > b.id) return 1
  return 0
}
