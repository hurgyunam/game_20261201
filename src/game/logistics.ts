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
import { advanceLabs, emptyLab, insertSample, type LabState } from './lab'
import { addItem, releaseEmptyStashes, spend, type Storage } from './storage'
import type { StartedGame } from './start'
import { DIRECTION_STEP, oppositeDirection, structureAt, type Direction, type Structure, type World } from './world'

/** 채굴 한 번의 간격. 출력기가 연결된 채굴기만 바닥을 1 줄인다. */
export const MINING_MS = 1000

export interface Shipment {
  itemId: ItemId
  /** 한 칸 이동. 도착 칸은 벨트 위이거나, 입력기가 받아 간 칸이다. */
  tiles: { x: number; y: number }[]
}

export interface LogisticsStep {
  state: StartedGame
  shipments: Shipment[]
}

/**
 * 출력기만 있어도 빈 칸에 항목 하나를 올린다. 화살표는 건물에서 나오는 방향이다.
 * 벨트 위 항목은 한 번에 한 칸 진행한다. 다음 칸이 없거나 차 있으면 그 자리에서 멈춘다.
 * 입력기가 받을 수 있으면 그 건물로 들어가고, 아니면 벨트에 남는다.
 * 연구소는 기초 연구 표본만 받는다. 들어간 뒤 1초가 지나면 연구 포인트가 1 오른다.
 * 상자·커맨드 센터에서는 보관함 순서의 마지막 종류부터 하나씩 꺼낸다.
 * 출력기가 여러 개면 더 위·더 왼쪽부터 작동한다.
 */
export function stepLogistics(state: StartedGame): LogisticsStep {
  const sourceLabs = state.labs ?? {}
  const steppedLabs = advanceLabs(sourceLabs, MINING_MS)
  let labs = steppedLabs.labs
  let researchPoints = (state.researchPoints ?? 0) + steppedLabs.points
  let assemblers = advanceAll(state.assemblers)
  let storages = state.storages
  let world = state.world

  const sourceBelt = state.belt ?? {}
  const moved = moveBelt(world, storages, assemblers, labs, sourceBelt)
  const spawned = spawnOutputs(
    world,
    moved.storages,
    moved.assemblers,
    moved.labs,
    moved.belt,
    researchPoints,
    state.completedResearch ?? [],
  )
  world = spawned.world
  storages = spawned.storages
  assemblers = startReady(spawned.assemblers)
  labs = spawned.labs
  const released = releaseEmptyStashes(world, storages)
  const belt = spawned.belt
  if (
    released.world === state.world &&
    released.storages === state.storages &&
    assemblers === state.assemblers &&
    labs === sourceLabs &&
    researchPoints === (state.researchPoints ?? 0) &&
    belt === sourceBelt
  ) {
    return { state, shipments: moved.shipments }
  }
  return {
    state: {
      ...state,
      world: released.world,
      storages: released.storages,
      assemblers,
      labs,
      belt,
      researchPoints,
      completedResearch: state.completedResearch ?? [],
    },
    shipments: moved.shipments,
  }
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
  const source = neighborStructure(world, port, port.portDir ? oppositeDirection(port.portDir) : null)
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
        const current = tiles[spot.index]?.deposit
        if (!current || current.amount <= 0) return null
        const amount = current.amount - 1
        tiles[spot.index] = {
          ...tiles[spot.index],
          deposit: amount > 0 ? { kind: current.kind, amount } : null,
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

/** 앞에 있는 항목부터 한 칸씩 보낸다. 끝이나 찬 칸 앞에서는 그대로 둔다. */
function moveBelt(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  labs: Record<string, LabState>,
  belt: Record<string, ItemId>,
) {
  const shipments: Shipment[] = []
  const occupied = Object.entries(belt).filter((entry): entry is [string, ItemId] => Boolean(entry[1]))
  if (occupied.length === 0) return { belt, storages, assemblers, labs, shipments }

  const structures = new Map(world.structures.map((structure) => [structure.id, structure]))
  const ordered = occupied
    .map(([id, itemId]) => ({ id, itemId, structure: structures.get(id) }))
    .filter((entry): entry is { id: string; itemId: ItemId; structure: Structure } =>
      Boolean(entry.structure && entry.structure.kind === 'conveyor'),
    )
    .sort(
      (a, b) => flowDistance(world, a.structure) - flowDistance(world, b.structure) || byPosition(a.structure, b.structure),
    )

  let nextBelt = belt
  let changed = false
  const write = () => {
    if (changed) return
    nextBelt = { ...belt }
    changed = true
  }

  for (const entry of ordered) {
    const tile = entry.structure
    const itemId = nextBelt[entry.id]
    if (!itemId) continue
    if (tile.port === 'input') {
      const inserted = insertAt(world, storages, assemblers, labs, tile, itemId)
      if (inserted) {
        write()
        delete nextBelt[entry.id]
        storages = inserted.storages
        assemblers = inserted.assemblers
        labs = inserted.labs
        continue
      }
    }
    if (!tile.dir) continue
    const step = DIRECTION_STEP[tile.dir]
    const next = structureAt(world, tile.x + step.x, tile.y + step.y)
    if (!next || next.kind !== 'conveyor' || nextBelt[next.id]) continue
    write()
    delete nextBelt[entry.id]
    if (next.port === 'input') {
      const inserted = insertAt(world, storages, assemblers, labs, next, itemId)
      if (inserted) {
        storages = inserted.storages
        assemblers = inserted.assemblers
        labs = inserted.labs
        shipments.push({
          itemId,
          tiles: [
            { x: tile.x, y: tile.y },
            { x: next.x, y: next.y },
          ],
        })
        continue
      }
    }
    nextBelt[next.id] = itemId
    shipments.push({
      itemId,
      tiles: [
        { x: tile.x, y: tile.y },
        { x: next.x, y: next.y },
      ],
    })
  }

  if (ordered.length !== occupied.length) {
    write()
    for (const [id] of occupied) {
      const structure = structures.get(id)
      if (!structure || structure.kind !== 'conveyor') delete nextBelt[id]
    }
  }

  return { belt: changed ? nextBelt : belt, storages, assemblers, labs, shipments }
}

/** 출력기 칸이 비어 있으면 건물에서 항목 하나를 그 칸에 올린다. */
function spawnOutputs(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  labs: Record<string, LabState>,
  belt: Record<string, ItemId>,
  researchPoints: number,
  completedResearch: string[],
) {
  let nextBelt = belt
  let changed = false
  for (const port of outputPorts(world)) {
    if (nextBelt[port.id]) continue
    const offer = offerFrom(world, storages, assemblers, port)
    if (!offer) continue
    const taken = offer.take({
      world,
      storages,
      assemblers,
      labs,
      belt: nextBelt,
      researchPoints,
      completedResearch,
    })
    if (!taken) continue
    world = taken.world
    storages = taken.storages
    assemblers = taken.assemblers
    if (!changed) {
      nextBelt = { ...nextBelt }
      changed = true
    }
    nextBelt[port.id] = offer.itemId
  }
  return { world, storages, assemblers, labs, belt: changed ? nextBelt : belt }
}

function flowDistance(world: World, structure: Structure) {
  let steps = 0
  let current = structure
  const seen = new Set<string>()
  while (current.kind === 'conveyor' && current.dir && !seen.has(current.id)) {
    seen.add(current.id)
    const step = DIRECTION_STEP[current.dir]
    const next = structureAt(world, current.x + step.x, current.y + step.y)
    if (!next || next.kind !== 'conveyor') return steps
    steps += 1
    current = next
  }
  return steps
}

function insertAt(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  labs: Record<string, LabState>,
  port: Structure,
  itemId: ItemId,
) {
  const target = neighborStructure(world, port, port.portDir ?? null)
  if (!target || target.id === port.id) return null
  if (target.kind === 'chest' || target.kind === 'command-center') {
    const storage = storages[target.id]
    if (!storage) return null
    return { storages: { ...storages, [target.id]: addItem(storage, itemId, 1) }, assemblers, labs }
  }
  if (target.kind === 'lab') {
    const lab = labs[target.id] ?? emptyLab(target.id)
    const inserted = insertSample(lab, itemId)
    if (!inserted.accepted) return null
    return { storages, assemblers, labs: { ...labs, [target.id]: inserted.state } }
  }
  if (target.kind !== 'assembler') return null
  const machine = assemblers[target.id] ?? emptyAssembler(target.id)
  const inserted = insertIncoming(machine, itemId, 1)
  if (inserted.accepted < 1) return null
  return { storages, assemblers: { ...assemblers, [target.id]: inserted.state }, labs }
}

function neighborStructure(world: World, port: Structure, direction: Direction | null) {
  if (!direction) return null
  const step = DIRECTION_STEP[direction]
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
