import {
  advanceAssembler,
  countList,
  emptyAssembler,
  insertIncoming,
  takeOutgoing,
  tryStartCraft,
  type AssemblerState,
} from './assembler'
import { DEPOSIT_ITEM, ITEM_ORDER, type ItemId } from './items'
import { addItem, releaseEmptyStashes, spend, type Storage } from './storage'
import type { StartedGame } from './start'
import { DIRECTION_STEP, structureAt, type Structure, type World } from './world'

/** 채굴 한 번의 간격. 출력기가 연결된 채굴기만 바닥을 1 줄인다. */
export const MINING_MS = 1000

/**
 * 출력기가 바라보는 건물에서 항목 하나를 꺼내 벨트 진행 방향으로 보낸다.
 * 입력기가 그 물건을 받아, 바라보는 건물에 넣는다. 받지 못하면 다음 입력기로 넘어간다.
 * 상자·커맨드 센터에서는 보관함 순서의 마지막 종류부터 하나씩 꺼낸다.
 * 출력기가 여러 개면 더 위·더 왼쪽부터 작동한다.
 */
export function stepLogistics(state: StartedGame): StartedGame {
  let assemblers = advanceAll(state.assemblers)
  let storages = state.storages
  let world = state.world

  for (const port of outputPorts(world)) {
    const next = pullOne(world, storages, assemblers, port)
    if (!next) continue
    world = next.world
    storages = next.storages
    assemblers = next.assemblers
  }

  assemblers = startReady(assemblers)
  const released = releaseEmptyStashes(world, storages)
  if (
    released.world === state.world &&
    released.storages === state.storages &&
    assemblers === state.assemblers
  ) {
    return state
  }
  return { world: released.world, storages: released.storages, assemblers }
}

function advanceAll(assemblers: Record<string, AssemblerState>) {
  let next = assemblers
  let changed = false
  for (const [id, machine] of Object.entries(assemblers)) {
    const stepped = advanceAssembler(machine, MINING_MS)
    if (stepped === machine) continue
    if (!changed) {
      next = { ...assemblers }
      changed = true
    }
    next[id] = stepped
  }
  return next
}

function startReady(assemblers: Record<string, AssemblerState>) {
  let next = assemblers
  let changed = false
  for (const [id, machine] of Object.entries(assemblers)) {
    const started = tryStartCraft(machine)
    if (started === machine) continue
    if (!changed) {
      next = { ...assemblers }
      changed = true
    }
    next[id] = started
  }
  return next
}

function pullOne(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  port: Structure,
): StartedGame | null {
  const offer = offerFrom(world, storages, assemblers, port)
  if (!offer) return null
  const sent = deliverAlongBelt(world, storages, assemblers, port, offer.itemId)
  if (!sent.accepted) return null
  const taken = offer.take({ world, storages: sent.storages, assemblers: sent.assemblers })
  if (!taken) return null
  return taken
}

interface Offer {
  itemId: ItemId
  take: (state: StartedGame) => StartedGame | null
}

function offerFrom(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  port: Structure,
): Offer | null {
  const source = facedStructure(world, port)
  if (!source) return null

  if (source.kind === 'miner') {
    const spot = richestDeposit(world, source)
    const deposit = spot ? world.tiles[spot.index]?.deposit : null
    if (!spot || !deposit || deposit.amount <= 0) return null
    const itemId = DEPOSIT_ITEM[deposit.kind]
    return {
      itemId,
      take: (state) => {
        const tiles = state.world.tiles.slice()
        const amount = deposit.amount - 1
        tiles[spot.index] = {
          ...tiles[spot.index],
          deposit: amount > 0 ? { kind: deposit.kind, amount } : null,
        }
        return { ...state, world: { ...state.world, tiles } }
      },
    }
  }

  if (source.kind === 'chest' || source.kind === 'command-center') {
    const storage = storages[source.id]
    const itemId = storage ? lastStored(storage) : null
    if (!storage || !itemId) return null
    return {
      itemId,
      take: (state) => {
        const current = state.storages[source.id]
        const spent = current ? spend(current, [{ id: itemId, count: 1 }]) : null
        if (!spent) return null
        return { ...state, storages: { ...state.storages, [source.id]: spent } }
      },
    }
  }

  if (source.kind === 'assembler') {
    const machine = assemblers[source.id]
    const item = machine ? countList(machine.outgoing)[0] : undefined
    if (!machine || !item) return null
    return {
      itemId: item.id,
      take: (state) => {
        const current = state.assemblers[source.id] ?? machine
        const taken = takeOutgoing(current, item.id, 1)
        if (taken.taken < 1) return null
        return { ...state, assemblers: { ...state.assemblers, [source.id]: taken.state } }
      },
    }
  }

  return null
}

function deliverAlongBelt(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  start: Structure,
  itemId: ItemId,
) {
  const seen = new Set<string>()
  let current = start
  while (current.kind === 'conveyor' && current.dir) {
    if (seen.has(current.id)) return { storages, assemblers, accepted: false }
    seen.add(current.id)
    const step = DIRECTION_STEP[current.dir]
    const next = structureAt(world, current.x + step.x, current.y + step.y)
    if (!next || next.kind !== 'conveyor') return { storages, assemblers, accepted: false }
    if (next.port === 'input') {
      const inserted = insertAt(world, storages, assemblers, next, itemId)
      if (inserted) return { ...inserted, accepted: true }
    }
    current = next
  }
  return { storages, assemblers, accepted: false }
}

function insertAt(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  port: Structure,
  itemId: ItemId,
) {
  const target = facedStructure(world, port)
  if (!target || target.id === port.id) return null
  if (target.kind === 'chest' || target.kind === 'command-center') {
    const storage = storages[target.id]
    if (!storage) return null
    return { storages: { ...storages, [target.id]: addItem(storage, itemId, 1) }, assemblers }
  }
  if (target.kind !== 'assembler') return null
  const machine = assemblers[target.id] ?? emptyAssembler(target.id)
  const inserted = insertIncoming(machine, itemId, 1)
  if (inserted.accepted < 1) return null
  return { storages, assemblers: { ...assemblers, [target.id]: inserted.state } }
}

function facedStructure(world: World, port: Structure) {
  if (!port.portDir) return null
  const step = DIRECTION_STEP[port.portDir]
  return structureAt(world, port.x + step.x, port.y + step.y)
}

function lastStored(storage: Storage): ItemId | null {
  for (let index = ITEM_ORDER.length - 1; index >= 0; index -= 1) {
    const id = ITEM_ORDER[index]
    if (storage.stacks.some((stack) => stack.id === id && stack.count > 0)) return id
  }
  return null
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

function outputPorts(world: World) {
  return world.structures
    .filter((structure) => structure.kind === 'conveyor' && structure.port === 'output' && structure.portDir && structure.dir)
    .sort(byPosition)
}

function byPosition(a: Structure, b: Structure) {
  if (a.y !== b.y) return a.y - b.y
  if (a.x !== b.x) return a.x - b.x
  if (a.id < b.id) return -1
  if (a.id > b.id) return 1
  return 0
}
