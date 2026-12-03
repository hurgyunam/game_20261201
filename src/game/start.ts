import type { AssemblerState } from './assembler'
import { DEPOSIT_ITEM, STARTER_HARVEST, STARTER_SUPPLIES, WOOD_PER_TREE, type ItemId } from './items'
import type { LabState } from './lab'
import type { BatteryState, SteamState } from './power'
import { isItemStorage, stacksFrom, type Storage } from './storage'
import { createWorld, type DepositKind, type World, type WorldTile } from './world'

export interface StartedGame {
  world: World
  storages: Record<string, Storage>
  assemblers: Record<string, AssemblerState>
  labs: Record<string, LabState>
  /** 게임 전체에서 하나인 연구 포인트. */
  researchPoints: number
  /** 마친 연구 id. */
  completedResearch: string[]
  /** 컨베이어 칸에 올라 있는 항목. 칸마다 하나. */
  belt: Record<string, ItemId>
  /** 증기 발전기에 쌓인 석탄과 타고 있는 시간. */
  steams: Record<string, SteamState>
  /** 배터리에 저장된 동력. */
  batteries: Record<string, BatteryState>
  /** 물류가 흐른 시간. 재래식 채굴기는 1초마다, 동력 채굴기는 0.5초마다 캔다. */
  clockMs: number
}

/** 건설·물류가 월드와 보관함만 바꿀 때 연구 진행은 그대로 둔다. */
export function keepSession(current: StartedGame, next: Pick<StartedGame, 'world' | 'storages'>): StartedGame {
  return {
    world: next.world,
    storages: next.storages,
    assemblers: current.assemblers,
    labs: current.labs ?? {},
    belt: current.belt ?? {},
    steams: current.steams ?? {},
    batteries: current.batteries ?? {},
    clockMs: current.clockMs ?? 0,
    researchPoints: current.researchPoints ?? 0,
    completedResearch: current.completedResearch ?? [],
  }
}

/** 커맨드 센터를 두고, 주변에서 자원을 걷어 그 보관함에만 넣은 뒤 시작 물자를 더한다. */
export function startGame(): StartedGame {
  const world = createWorld()
  const command = world.structures.find((structure) => structure.kind === 'command-center')
  if (!command) throw new Error('커맨드 센터가 없습니다.')

  const counts: Partial<Record<ItemId, number>> = harvestNear(world, command.x, command.y)
  for (const supply of STARTER_SUPPLIES) {
    counts[supply.id] = (counts[supply.id] ?? 0) + supply.count
  }

  const storages: Record<string, Storage> = {}
  for (const structure of world.structures) {
    if (!isItemStorage(structure.kind)) continue
    storages[structure.id] = {
      id: structure.id,
      name: structure.name,
      stacks: structure.id === command.id ? stacksFrom(counts) : [],
    }
  }

  return {
    world,
    storages,
    assemblers: {},
    labs: {},
    belt: {},
    steams: {},
    batteries: {},
    clockMs: 0,
    researchPoints: 0,
    completedResearch: [],
  }
}

interface Spot {
  x: number
  y: number
  tile: WorldTile
}

function harvestNear(world: World, ox: number, oy: number): Partial<Record<ItemId, number>> {
  const piles: Record<DepositKind, Spot[]> = {
    stone: [],
    coal: [],
    iron: [],
    copper: [],
    limestone: [],
  }
  const trees: Spot[] = []

  for (let y = 0; y < world.size; y++) {
    for (let x = 0; x < world.size; x++) {
      const tile = world.tiles[y * world.size + x]
      if (tile.deposit) piles[tile.deposit.kind].push({ x, y, tile })
      if (tile.tree) trees.push({ x, y, tile })
    }
  }

  const gained: Partial<Record<ItemId, number>> = {}
  for (const kind of Object.keys(piles) as DepositKind[]) {
    gained[DEPOSIT_ITEM[kind]] = takeDeposit(piles[kind], ox, oy, STARTER_HARVEST)
  }
  gained.wood = takeWood(trees, ox, oy, STARTER_HARVEST)
  return gained
}

function takeDeposit(spots: Spot[], ox: number, oy: number, amount: number) {
  spots.sort(byDistance(ox, oy))
  let left = amount
  for (const spot of spots) {
    if (left <= 0) break
    const deposit = spot.tile.deposit
    if (!deposit || deposit.amount <= 0) continue
    const take = Math.min(left, deposit.amount)
    deposit.amount -= take
    left -= take
    if (deposit.amount <= 0) spot.tile.deposit = null
  }
  return amount - left
}

function takeWood(spots: Spot[], ox: number, oy: number, amount: number) {
  spots.sort(byDistance(ox, oy))
  let wood = 0
  for (const spot of spots) {
    if (wood >= amount) break
    if (!spot.tile.tree) continue
    spot.tile.tree = false
    wood += WOOD_PER_TREE
  }
  return Math.min(wood, amount)
}

function byDistance(ox: number, oy: number) {
  return (a: Spot, b: Spot) => {
    const da = (a.x - ox) ** 2 + (a.y - oy) ** 2
    const db = (b.x - ox) ** 2 + (b.y - oy) ** 2
    if (da !== db) return da - db
    if (a.y !== b.y) return a.y - b.y
    return a.x - b.x
  }
}
