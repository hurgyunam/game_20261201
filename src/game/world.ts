import { MAP_OVERVIEW_TILES, VIEWPORT_TILES } from './layout'

/** 한 변의 칸 수. 화면은 이 중 7×7만 보여 준다. */
export const WORLD_SIZE = 64

const WORLD_SEED = 20261201

export type Floor = 'grass' | 'dirt' | 'stone' | 'water'

/** 돌 바닥 위에 깔린 매장. 돌, 석탄, 철광석, 구리광석, 석회석. */
export type DepositKind = 'stone' | 'coal' | 'iron' | 'copper' | 'limestone'

export interface Deposit {
  kind: DepositKind
  /** 이 칸에 남은 양. 채굴하면 줄어든다. */
  amount: number
}

export type StructureKind =
  | 'command-center'
  | 'chest'
  | 'miner'
  | 'powered-miner'
  | 'conveyor'
  | 'pipe'
  | 'power-line'
  | 'assembler'
  | 'lab'
  | 'water-wheel'
  | 'pump'
  | 'steam-generator'
  | 'battery'

/** 컨베이어가 물건을 보내는 쪽. */
export type Direction = 'north' | 'east' | 'south' | 'west'

export const DIRECTION_STEP: Record<Direction, { x: number; y: number }> = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
}

const DIRECTION_ORDER: Direction[] = ['north', 'east', 'south', 'west']

/** 북에서 시작해 시계 방향으로 한 칸 돌린다. */
export function turnDirection(direction: Direction): Direction {
  const index = DIRECTION_ORDER.indexOf(direction)
  return DIRECTION_ORDER[(index + 1) % DIRECTION_ORDER.length]
}

const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  north: 'south',
  east: 'west',
  south: 'north',
  west: 'east',
}

/** 나온 쪽의 반대. 출력기 화살표 뒤에 있는 건물을 찾을 때 쓴다. */
export function oppositeDirection(direction: Direction): Direction {
  return OPPOSITE_DIRECTION[direction]
}

/** 컨베이어 칸 위에 올린 장치. 입력기는 벨트 물건을 넣고, 출력기는 건물에서 꺼낸다. */
export type PortKind = 'input' | 'output'

export interface Structure {
  id: string
  kind: StructureKind
  name: string
  x: number
  y: number
  w: number
  h: number
  /** 컨베이어가 물건을 보내는 방향. */
  dir?: Direction
  /** 이 컨베이어 칸에 올린 입력기 또는 출력기. */
  port?: PortKind
  /** 입력기는 넣을 건물 쪽. 출력기는 건물에서 물건이 나오는 쪽. */
  portDir?: Direction
  /** 받을 보관함이 없을 때 생긴 임시 보관함. 안이 비면 칸과 함께 사라진다. */
  temporary?: boolean
}

export interface WorldTile {
  floor: Floor
  deposit: Deposit | null
  tree: boolean
  /** 이 칸을 차지한 건물. 여러 칸 건물은 칸마다 같은 id를 가진다. */
  structureId: string | null
  /** 컨베이어·수도관 위를 지나는 동력선. 땅 칸의 건물과는 따로 둔다. */
  powerLineId: string | null
}

export interface World {
  size: number
  tiles: WorldTile[]
  structures: Structure[]
}

export interface Camera {
  x: number
  y: number
}

interface Patch {
  kind: DepositKind
  x: number
  y: number
  radius: number
}

const KIND_SALT: Record<DepositKind, number> = {
  stone: 3,
  coal: 11,
  iron: 19,
  copper: 29,
  limestone: 41,
}

export function createWorld(seed = WORLD_SEED): World {
  const size = WORLD_SIZE
  const cx = Math.floor(size / 2)
  const cy = Math.floor(size / 2)
  const tiles: WorldTile[] = new Array(size * size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const height = fbm(x, y, seed)
      const moisture = fbm(x, y, seed + 101)
      let floor: Floor = 'grass'
      if (height < 0.33) floor = 'water'
      else if (height > 0.78) floor = 'stone'
      else if (moisture < 0.4) floor = 'dirt'
      tiles[y * size + x] = { floor, deposit: null, tree: false, structureId: null, powerLineId: null }
    }
  }

  paintDeposits(tiles, size, makePatches(seed, size, cx, cy), seed)
  softenCamp(tiles, size, cx, cy, seed)
  plantTrees(tiles, size, cx, cy, seed)

  const command: Structure = {
    id: 'command-center',
    kind: 'command-center',
    name: '커맨드 센터',
    x: cx,
    y: cy,
    w: 1,
    h: 1,
  }
  const home = tiles[cy * size + cx]
  home.structureId = command.id
  home.tree = false
  home.deposit = null

  return { size, tiles, structures: [command] }
}

export function structureAt(world: World, x: number, y: number): Structure | null {
  if (x < 0 || y < 0 || x >= world.size || y >= world.size) return null
  const id = world.tiles[y * world.size + x]?.structureId
  if (!id) return null
  return world.structures.find((item) => item.id === id) ?? null
}

/** 그 칸 위를 지나는 동력선. 컨베이어·수도관과 같이 있을 수 있다. */
export function powerLineAt(world: World, x: number, y: number): Structure | null {
  if (x < 0 || y < 0 || x >= world.size || y >= world.size) return null
  const id = world.tiles[y * world.size + x]?.powerLineId
  if (!id) return null
  return world.structures.find((item) => item.id === id) ?? null
}

export function anchorStructure(world: World, x: number, y: number): Structure | null {
  const structure = structureAt(world, x, y)
  if (!structure || structure.x !== x || structure.y !== y) return null
  return structure
}

export function clampCamera(camera: Camera, worldSize: number, view = VIEWPORT_TILES): Camera {
  const max = Math.max(0, worldSize - view)
  return {
    x: clamp(Math.round(camera.x), 0, max),
    y: clamp(Math.round(camera.y), 0, max),
  }
}

/** 커맨드 센터가 7×7 한가운데 오도록 맞춘 시작 시점. */
export function initialCamera(world: World): Camera {
  const command = world.structures.find((structure) => structure.kind === 'command-center')
  const x = (command?.x ?? Math.floor(world.size / 2)) - Math.floor(VIEWPORT_TILES / 2)
  const y = (command?.y ?? Math.floor(world.size / 2)) - Math.floor(VIEWPORT_TILES / 2)
  return clampCamera({ x, y }, world.size)
}

/** 지도 메뉴가 그리는 창의 왼쪽 위. 현재 시점을 가운데로 두되 월드 밖으로 나가지 않는다. */
export function mapWindowOrigin(
  camera: Camera,
  worldSize: number,
  span = MAP_OVERVIEW_TILES,
): Camera {
  const window = Math.min(span, worldSize)
  const centerX = camera.x + (VIEWPORT_TILES - 1) / 2
  const centerY = camera.y + (VIEWPORT_TILES - 1) / 2
  const max = Math.max(0, worldSize - window)
  return {
    x: clamp(Math.round(centerX - (window - 1) / 2), 0, max),
    y: clamp(Math.round(centerY - (window - 1) / 2), 0, max),
  }
}

/** 시작 지점 주변의 맨돌은 풀·흙으로 바꾸고, 광맥과 건물 자리는 그대로 둔다. */
function softenCamp(tiles: WorldTile[], size: number, cx: number, cy: number, seed: number) {
  const camp = 12
  for (let y = Math.max(0, cy - camp); y <= Math.min(size - 1, cy + camp); y++) {
    for (let x = Math.max(0, cx - camp); x <= Math.min(size - 1, cx + camp); x++) {
      const dist = Math.hypot(x - cx, y - cy)
      if (dist > camp) continue
      const tile = tiles[y * size + x]
      if (tile.deposit) continue
      if (dist <= 1.5) {
        tile.floor = 'grass'
        tile.tree = false
        continue
      }
      if (tile.floor === 'water') {
        tile.floor = hash01(x, y, seed + 6) > 0.72 ? 'dirt' : 'grass'
        continue
      }
      if (tile.floor === 'stone') {
        tile.floor = hash01(x, y, seed + 4) > 0.72 ? 'dirt' : 'grass'
      }
    }
  }

  const home = 3
  let dirt = 0
  for (let y = cy - home; y <= cy + home; y++) {
    for (let x = cx - home; x <= cx + home; x++) {
      const tile = tiles[y * size + x]
      if (tile.floor === 'dirt') dirt += 1
    }
  }
  if (dirt >= 2) return
  for (const [dx, dy] of [
    [3, 0],
    [-3, 1],
  ] as const) {
    const tile = tiles[(cy + dy) * size + (cx + dx)]
    if (!tile.deposit) tile.floor = 'dirt'
  }
}

function plantTrees(tiles: WorldTile[], size: number, cx: number, cy: number, seed: number) {
  let opening = 0
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tile = tiles[y * size + x]
      if (tile.deposit || tile.floor === 'stone' || tile.floor === 'water') continue
      if (Math.hypot(x - cx, y - cy) <= 1.5) continue
      const woods = valueNoise(x, y, 3, seed + 51)
      if (woods <= 0.74 || hash01(x, y, seed + 9) <= 0.45) continue
      tile.tree = true
      if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= 3) opening += 1
    }
  }

  if (opening >= 2) return
  for (const [dx, dy] of [
    [-3, -1],
    [2, -3],
    [3, 2],
  ] as const) {
    const tile = tiles[(cy + dy) * size + (cx + dx)]
    if (tile.deposit || tile.floor === 'stone' || tile.floor === 'water') continue
    tile.tree = true
  }
}

function paintDeposits(tiles: WorldTile[], size: number, patches: Patch[], seed: number) {
  const depth = new Array<number>(size * size).fill(0)

  for (const patch of patches) {
    const minX = Math.max(0, Math.floor(patch.x - patch.radius - 1))
    const maxX = Math.min(size - 1, Math.ceil(patch.x + patch.radius + 1))
    const minY = Math.max(0, Math.floor(patch.y - patch.radius - 1))
    const maxY = Math.min(size - 1, Math.ceil(patch.y + patch.radius + 1))
    const salt = seed + KIND_SALT[patch.kind]

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const reach = patch.radius * (0.7 + valueNoise(x, y, 3, salt) * 0.5)
        const dist = Math.hypot(x - patch.x, y - patch.y)
        if (dist > reach || reach <= 0) continue
        const richness = 1 - dist / reach
        const index = y * size + x
        if (richness <= depth[index]) continue
        depth[index] = richness
        const tile = tiles[index]
        tile.floor = 'stone'
        tile.deposit = { kind: patch.kind, amount: Math.round(40 + richness * 280) }
      }
    }
  }
}

function makePatches(seed: number, size: number, cx: number, cy: number): Patch[] {
  const random = mulberry32(seed)
  const ring: Array<{ kind: DepositKind; angle: number; dist: number }> = [
    { kind: 'coal', angle: -0.9, dist: 6 },
    { kind: 'iron', angle: 0.7, dist: 6 },
    { kind: 'copper', angle: 2.4, dist: 6 },
    { kind: 'stone', angle: 3.6, dist: 6 },
    { kind: 'limestone', angle: 4.5, dist: 9 },
  ]
  const patches: Patch[] = ring.map((spot) => ({
    kind: spot.kind,
    x: clamp(Math.round(cx + Math.cos(spot.angle) * spot.dist), 2, size - 3),
    y: clamp(Math.round(cy + Math.sin(spot.angle) * spot.dist), 2, size - 3),
    radius: 2.4,
  }))

  const extra: Record<DepositKind, number> = { stone: 6, coal: 5, iron: 5, copper: 5, limestone: 5 }
  for (const kind of Object.keys(extra) as DepositKind[]) {
    let placed = 0
    let guard = 0
    while (placed < extra[kind] && guard < 80) {
      guard += 1
      const x = 2 + Math.floor(random() * (size - 4))
      const y = 2 + Math.floor(random() * (size - 4))
      if (Math.hypot(x - cx, y - cy) < 12) continue
      if (patches.some((patch) => Math.hypot(patch.x - x, patch.y - y) < 7)) continue
      patches.push({ kind, x, y, radius: 1.8 + random() * 1.6 })
      placed += 1
    }
  }

  return patches
}

function fbm(x: number, y: number, seed: number) {
  return valueNoise(x, y, 10, seed) * 0.65 + valueNoise(x, y, 4, seed + 19) * 0.35
}

function valueNoise(x: number, y: number, cell: number, seed: number) {
  const x0 = Math.floor(x / cell)
  const y0 = Math.floor(y / cell)
  const fx = x / cell - x0
  const fy = y / cell - y0
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const v00 = hash01(x0, y0, seed)
  const v10 = hash01(x0 + 1, y0, seed)
  const v01 = hash01(x0, y0 + 1, seed)
  const v11 = hash01(x0 + 1, y0 + 1, seed)
  return lerp(lerp(v00, v10, sx), lerp(v01, v11, sx), sy)
}

function hash01(x: number, y: number, seed: number) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
