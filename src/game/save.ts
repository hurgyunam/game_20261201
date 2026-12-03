import type { AssemblerState } from './assembler'
import { ITEM_LABEL, ITEM_ORDER, type ItemId } from './items'
import type { LabState } from './lab'
import { BATTERY_CAPACITY, type BatteryState, type SteamState } from './power'
import { isItemStorage, type Storage } from './storage'
import type { StartedGame } from './start'
import {
  WORLD_SIZE,
  clampCamera,
  initialCamera,
  type Camera,
  type DepositKind,
  type Direction,
  type Floor,
  type Structure,
  type StructureKind,
  type World,
  type WorldTile,
} from './world'

/** 수동 저장 칸. 자동 저장은 이 칸들을 덮어쓰지 않는다. */
export const SLOT_COUNT = 5

const SETTINGS_KEY = 'game-20261201-save-settings'
const AUTO_KEY = 'game-20261201-save-auto'

/** 자동 저장 주기. 0은 끄기이고, 처음 값은 1분이다. */
export const AUTOSAVE_CHOICES = [
  { ms: 0, label: '끄기' },
  { ms: 60_000, label: '1분' },
  { ms: 180_000, label: '3분' },
  { ms: 300_000, label: '5분' },
] as const

export type AutosaveMs = (typeof AUTOSAVE_CHOICES)[number]['ms']

export const DEFAULT_AUTOSAVE_MS: AutosaveMs = 60_000

/** 수동 칸 번호 또는 자동 저장 전용 칸. */
export type SlotRef = number | 'auto'

export interface SaveSlot {
  savedAt: number
  camera: Camera
  game: StartedGame
}

export interface SlotSummary {
  savedAt: number
  researchPoints: number
  clockMs: number
}

export interface SaveIndex {
  slots: Array<SlotSummary | null>
  autosave: SlotSummary | null
  intervalMs: AutosaveMs
}

const ITEM_IDS = new Set<string>(ITEM_ORDER)
const FLOORS = new Set<Floor>(['grass', 'dirt', 'stone', 'water'])
const DEPOSITS = new Set<DepositKind>(['stone', 'coal', 'iron', 'copper', 'limestone'])
const DIRECTIONS = new Set<Direction>(['north', 'east', 'south', 'west'])
const STRUCTURE_KINDS = new Set<StructureKind>([
  'command-center',
  'chest',
  'miner',
  'powered-miner',
  'conveyor',
  'pipe',
  'power-line',
  'assembler',
  'lab',
  'water-wheel',
  'pump',
  'steam-generator',
  'battery',
])

export function readIndex(): SaveIndex {
  return {
    slots: Array.from({ length: SLOT_COUNT }, (_, index) => summarize(readStored(slotKey(index)))),
    autosave: summarize(readStored(AUTO_KEY)),
    intervalMs: readInterval(),
  }
}

export function loadSlot(ref: SlotRef): SaveSlot | null {
  if (ref === 'auto') return readStored(AUTO_KEY)
  if (!isSlotIndex(ref)) return null
  return readStored(slotKey(ref))
}

/** 고른 수동 칸에만 쓴다. 자동 저장 칸은 바꾸지 않는다. */
export function saveManualSlot(index: number, game: StartedGame, camera: Camera): boolean {
  if (!isSlotIndex(index)) return false
  return writeStored(slotKey(index), snapshot(game, camera))
}

/** 자동 저장 전용 칸만 덮어쓴다. */
export function saveAutosave(game: StartedGame, camera: Camera): boolean {
  return writeStored(AUTO_KEY, snapshot(game, camera))
}

export function writeInterval(ms: number): boolean {
  if (!isAutosaveMs(ms)) return false
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ intervalMs: ms }))
    return true
  } catch {
    return false
  }
}

export function isAutosaveMs(value: unknown): value is AutosaveMs {
  return AUTOSAVE_CHOICES.some((choice) => choice.ms === value)
}

function slotKey(index: number) {
  return `game-20261201-save-slot-${index}`
}

function isSlotIndex(value: number) {
  return Number.isInteger(value) && value >= 0 && value < SLOT_COUNT
}

function snapshot(game: StartedGame, camera: Camera): SaveSlot {
  return {
    savedAt: Date.now(),
    camera: { x: camera.x, y: camera.y },
    game: JSON.parse(JSON.stringify(game)) as StartedGame,
  }
}

function writeStored(key: string, slot: SaveSlot) {
  try {
    localStorage.setItem(key, JSON.stringify(slot))
    return true
  } catch {
    return false
  }
}

function readStored(key: string): SaveSlot | null {
  try {
    return parseSlot(localStorage.getItem(key))
  } catch {
    return null
  }
}

function readInterval(): AutosaveMs {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_AUTOSAVE_MS
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || !isAutosaveMs(parsed.intervalMs)) return DEFAULT_AUTOSAVE_MS
    return parsed.intervalMs
  } catch {
    return DEFAULT_AUTOSAVE_MS
  }
}

function summarize(slot: SaveSlot | null): SlotSummary | null {
  if (!slot) return null
  return {
    savedAt: slot.savedAt,
    researchPoints: slot.game.researchPoints,
    clockMs: slot.game.clockMs,
  }
}

function parseSlot(raw: string | null): SaveSlot | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || !isFiniteNumber(parsed.savedAt) || parsed.savedAt <= 0) return null
    const game = readGame(parsed.game)
    if (!game) return null
    return {
      savedAt: parsed.savedAt,
      camera: readCamera(parsed.camera, game.world),
      game,
    }
  } catch {
    return null
  }
}

function readCamera(value: unknown, world: World): Camera {
  if (!isRecord(value) || !isFiniteNumber(value.x) || !isFiniteNumber(value.y)) return initialCamera(world)
  return clampCamera({ x: value.x, y: value.y }, world.size)
}

function readGame(value: unknown): StartedGame | null {
  if (!isRecord(value)) return null
  const world = readWorld(value.world)
  if (!world) return null
  const storages = readStorageMap(value.storages)
  const assemblers = readAssemblerMap(value.assemblers)
  const labs = readLabMap(value.labs)
  const belt = readBelt(value.belt)
  const steams = readSteamMap(value.steams)
  const batteries = readBatteryMap(value.batteries)
  const clockMs = value.clockMs === undefined ? 0 : value.clockMs
  const researchPoints = value.researchPoints === undefined ? 0 : value.researchPoints
  const completedResearch = value.completedResearch === undefined ? [] : value.completedResearch
  if (!storages || !assemblers || !labs || !belt || !steams || !batteries) return null
  if (!isWhole(clockMs) || !isWhole(researchPoints) || !isStringList(completedResearch)) return null

  for (const structure of world.structures) {
    if (!isItemStorage(structure.kind) || storages[structure.id]) continue
    storages[structure.id] = { id: structure.id, name: structure.name, stacks: [] }
  }

  return {
    world,
    storages,
    assemblers,
    labs,
    belt,
    steams,
    batteries,
    clockMs,
    researchPoints,
    completedResearch: [...new Set(completedResearch)],
  }
}

function readWorld(value: unknown): World | null {
  if (!isRecord(value) || value.size !== WORLD_SIZE || !Array.isArray(value.tiles) || !Array.isArray(value.structures)) {
    return null
  }
  if (value.tiles.length !== WORLD_SIZE * WORLD_SIZE) return null
  const tiles: WorldTile[] = []
  for (const tile of value.tiles) {
    const read = readTile(tile)
    if (!read) return null
    tiles.push(read)
  }
  const structures: Structure[] = []
  const ids = new Set<string>()
  for (const structure of value.structures) {
    const read = readStructure(structure)
    if (!read || ids.has(read.id)) return null
    ids.add(read.id)
    structures.push(read)
  }
  if (!structures.some((structure) => structure.kind === 'command-center')) return null
  for (const tile of tiles) {
    if (tile.structureId) {
      const ground = structures.find((structure) => structure.id === tile.structureId)
      if (!ground || ground.kind === 'power-line') return null
    }
    if (tile.powerLineId) {
      const line = structures.find((structure) => structure.id === tile.powerLineId)
      if (!line || line.kind !== 'power-line') return null
    }
  }
  return { size: WORLD_SIZE, tiles, structures }
}

function readTile(value: unknown): WorldTile | null {
  if (!isRecord(value) || typeof value.floor !== 'string' || !FLOORS.has(value.floor as Floor)) return null
  if (typeof value.tree !== 'boolean') return null
  if (value.structureId !== null && typeof value.structureId !== 'string') return null
  if (value.powerLineId !== null && typeof value.powerLineId !== 'string') return null
  const deposit = readDeposit(value.deposit)
  if (deposit === undefined) return null
  return {
    floor: value.floor as Floor,
    deposit,
    tree: value.tree,
    structureId: value.structureId,
    powerLineId: value.powerLineId,
  }
}

function readDeposit(value: unknown): WorldTile['deposit'] | undefined {
  if (value === null) return null
  if (!isRecord(value) || typeof value.kind !== 'string' || !DEPOSITS.has(value.kind as DepositKind)) return undefined
  if (!isWhole(value.amount)) return undefined
  if (value.amount <= 0) return null
  return { kind: value.kind as DepositKind, amount: value.amount }
}

function readStructure(value: unknown): Structure | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== 'string' || value.id.length === 0 || typeof value.name !== 'string') return null
  if (typeof value.kind !== 'string' || !STRUCTURE_KINDS.has(value.kind as StructureKind)) return null
  if (!isWhole(value.x) || !isWhole(value.y) || !isWhole(value.w, 1) || !isWhole(value.h, 1)) return null
  if (value.x >= WORLD_SIZE || value.y >= WORLD_SIZE) return null
  if (value.x + value.w > WORLD_SIZE || value.y + value.h > WORLD_SIZE) return null
  const structure: Structure = {
    id: value.id,
    kind: value.kind as StructureKind,
    name: value.name,
    x: value.x,
    y: value.y,
    w: value.w,
    h: value.h,
  }
  if (value.dir !== undefined) {
    if (typeof value.dir !== 'string' || !DIRECTIONS.has(value.dir as Direction)) return null
    structure.dir = value.dir as Direction
  }
  if (value.port !== undefined) {
    if (value.port !== 'input' && value.port !== 'output') return null
    structure.port = value.port
  }
  if (value.portDir !== undefined) {
    if (typeof value.portDir !== 'string' || !DIRECTIONS.has(value.portDir as Direction)) return null
    structure.portDir = value.portDir as Direction
  }
  if (value.temporary !== undefined) {
    if (typeof value.temporary !== 'boolean') return null
    if (value.temporary) structure.temporary = true
  }
  return structure
}

function readStorageMap(value: unknown): Record<string, Storage> | null {
  if (value === undefined) return {}
  if (!isRecord(value)) return null
  const storages: Record<string, Storage> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry) || typeof entry.name !== 'string' || !Array.isArray(entry.stacks)) return null
    const stacks = []
    const seen = new Set<string>()
    for (const stack of entry.stacks) {
      if (!isRecord(stack) || !isItemId(stack.id) || !isWhole(stack.count, 1)) return null
      if (seen.has(stack.id)) return null
      seen.add(stack.id)
      stacks.push({ id: stack.id, name: ITEM_LABEL[stack.id], count: stack.count })
    }
    storages[key] = { id: key, name: entry.name, stacks }
  }
  return storages
}

function readAssemblerMap(value: unknown): Record<string, AssemblerState> | null {
  if (value === undefined) return {}
  if (!isRecord(value)) return null
  const machines: Record<string, AssemblerState> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry)) return null
    const recipeId = entry.recipeId === undefined ? null : entry.recipeId
    if (recipeId !== null && !isItemId(recipeId)) return null
    const incoming = readCounts(entry.incoming ?? {})
    const outgoing = readCounts(entry.outgoing ?? {})
    const craftMs = entry.craftMs === undefined ? null : entry.craftMs
    if (!incoming || !outgoing || (craftMs !== null && !isWhole(craftMs))) return null
    machines[key] = { id: key, recipeId, incoming, craftMs, outgoing }
  }
  return machines
}

function readLabMap(value: unknown): Record<string, LabState> | null {
  if (value === undefined) return {}
  if (!isRecord(value)) return null
  const labs: Record<string, LabState> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry) || !isWhole(entry.held)) return null
    const leftMs = entry.leftMs === undefined ? null : entry.leftMs
    if (leftMs !== null && !isWhole(leftMs)) return null
    labs[key] = { id: key, held: entry.held, leftMs }
  }
  return labs
}

function readSteamMap(value: unknown): Record<string, SteamState> | null {
  if (value === undefined) return {}
  if (!isRecord(value)) return null
  const steams: Record<string, SteamState> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry) || !isWhole(entry.coal)) return null
    const burnMs = entry.burnMs === undefined ? null : entry.burnMs
    if (burnMs !== null && !isWhole(burnMs)) return null
    steams[key] = { id: key, coal: entry.coal, burnMs }
  }
  return steams
}

function readBatteryMap(value: unknown): Record<string, BatteryState> | null {
  if (value === undefined) return {}
  if (!isRecord(value)) return null
  const batteries: Record<string, BatteryState> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry) || !isWhole(entry.stored)) return null
    batteries[key] = { id: key, stored: Math.min(entry.stored, BATTERY_CAPACITY) }
  }
  return batteries
}

function readBelt(value: unknown): Record<string, ItemId> | null {
  if (value === undefined) return {}
  if (!isRecord(value)) return null
  const belt: Record<string, ItemId> = {}
  for (const [key, item] of Object.entries(value)) {
    if (!isItemId(item)) return null
    belt[key] = item
  }
  return belt
}

function readCounts(value: unknown): Partial<Record<ItemId, number>> | null {
  if (!isRecord(value)) return null
  const counts: Partial<Record<ItemId, number>> = {}
  for (const [key, count] of Object.entries(value)) {
    if (!isItemId(key) || !isWhole(count)) return null
    if (count > 0) counts[key] = count
  }
  return counts
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.length > 0)
}

function isItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && ITEM_IDS.has(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isWhole(value: unknown, min = 0): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min
}
