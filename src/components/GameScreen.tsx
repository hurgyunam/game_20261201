import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  planConveyorLine,
  straightConveyorLine,
  fundableStructures,
  placementBlock,
  type BuildingPlan,
  type ConveyorTilePlan,
  type Placement,
} from '../game/build'
import { VIEWPORT_TILES } from '../game/layout'
import { CONSTRUCTION_RADIUS, type Storage } from '../game/storage'
import { clampCamera, structureAt, type Camera, type Direction, type World } from '../game/world'
import { ConveyorMark } from './TileFace'
import { PlacementGhost } from './PlacementGhost'
import { StructureLayer } from './StructureLayer'
import { TileView } from './TileView'

interface GameScreenProps {
  world: World
  storages: Record<string, Storage>
  camera: Camera
  plan: BuildingPlan | null
  placement: Placement | null
  facing: Direction | null
  conveyor: boolean
  demolishing: boolean
  demolishNote: string | null
  onToggleDemolish: () => void
  onDemolish: (x: number, y: number) => void
  onCameraChange: (camera: Camera) => void
  onOpenStorage: (storageId: string) => void
  onOpenAssembler: (assemblerId: string) => void
  onMovePlacement: (x: number, y: number) => void
  onConfirmPlacement: () => void
  onRotatePlacement: () => void
  onCancelPlacement: () => void
  onPlaceConveyors: (tiles: Placement[], dir: Direction) => void
}

interface Drag {
  pointerId: number
  startX: number
  startY: number
  origin: Camera
  moved: boolean
  storageId: string | null
  assemblerId: string | null
  startTile: Placement | null
}

const TAP_SLOP_PX = 8
const ACTION_BAND_PX = 76

export function GameScreen({
  world,
  storages,
  camera,
  plan,
  placement,
  facing,
  conveyor,
  demolishing,
  demolishNote,
  onToggleDemolish,
  onDemolish,
  onCameraChange,
  onOpenStorage,
  onOpenAssembler,
  onMovePlacement,
  onConfirmPlacement,
  onRotatePlacement,
  onCancelPlacement,
  onPlaceConveyors,
}: GameScreenProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const panRef = useRef({ x: 0, y: 0 })
  const tilePxRef = useRef(0)
  const [tilePx, setTilePx] = useState(0)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [panning, setPanning] = useState(false)
  const [conveyorDraft, setConveyorDraft] = useState<{ start: Placement; end: Placement } | null>(null)

  useLayoutEffect(() => {
    const element = viewportRef.current
    if (!element) return

    const measure = () => {
      const next = element.clientWidth / VIEWPORT_TILES
      tilePxRef.current = next
      setTilePx((prev) => (Math.abs(prev - next) < 0.2 ? prev : next))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || isPlacementControl(event.target)) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // 포인터가 이미 끝났거나 캡처를 지원하지 않으면 요소 위 이동만 따라간다.
    }
    const tile = conveyor ? tileAt(event, camera) : null
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: camera,
      moved: false,
      storageId: conveyor ? null : storageIdFrom(event.target),
      assemblerId: conveyor ? null : assemblerIdFrom(event.target),
      startTile: tile,
    }
    panRef.current = { x: 0, y: 0 }
    if (tile) setConveyorDraft({ start: tile, end: tile })
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (conveyor && drag.startTile) {
      const tile = tileAt(event, drag.origin)
      if (tile) setConveyorDraft({ start: drag.startTile, end: tile })
      return
    }

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved) {
      if (dx * dx + dy * dy < TAP_SLOP_PX * TAP_SLOP_PX) return
      drag.moved = true
      setPanning(true)
    }

    applyPan(drag, dx, dy)
  }

  function applyPan(drag: Drag, dx: number, dy: number) {
    const size = tilePxRef.current
    if (size <= 0) return
    const max = world.size - VIEWPORT_TILES
    const next = {
      x: clamp(dx, (drag.origin.x - max) * size, drag.origin.x * size),
      y: clamp(dy, (drag.origin.y - max) * size, drag.origin.y * size),
    }
    panRef.current = next
    setPan(next)
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    finishDrag(event, true)
  }

  function onPointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    finishDrag(event, false)
  }

  function finishDrag(event: ReactPointerEvent<HTMLDivElement>, allowTap: boolean) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    setPanning(false)

    if (conveyor && drag.startTile) {
      const tile = allowTap ? tileAt(event, drag.origin) : null
      setConveyorDraft(null)
      if (!tile) return
      const line = straightConveyorLine(drag.startTile, tile)
      if (line) onPlaceConveyors(line.tiles, line.dir)
      return
    }

    if (!drag.moved) {
      setPan({ x: 0, y: 0 })
      if (!allowTap) return
      if (demolishing) {
        const tile = tileAt(event, drag.origin)
        if (tile) onDemolish(tile.x, tile.y)
        return
      }
      if (placement && plan) {
        const tile = tileAt(event, drag.origin)
        if (tile) onMovePlacement(tile.x, tile.y)
        return
      }
      if (drag.assemblerId) onOpenAssembler(drag.assemblerId)
      else if (drag.storageId) onOpenStorage(drag.storageId)
      return
    }

    applyPan(drag, event.clientX - drag.startX, event.clientY - drag.startY)
    const size = tilePxRef.current
    const moved = panRef.current
    panRef.current = { x: 0, y: 0 }
    setPan({ x: 0, y: 0 })
    if (size <= 0) return

    const next = clampCamera(
      {
        x: drag.origin.x - moved.x / size,
        y: drag.origin.y - moved.y / size,
      },
      world.size,
    )
    if (next.x !== drag.origin.x || next.y !== drag.origin.y) onCameraChange(next)
  }

  function tileAt(event: ReactPointerEvent<HTMLDivElement>, origin: Camera) {
    const viewport = viewportRef.current
    const size = tilePxRef.current
    if (!viewport || size <= 0) return null
    const rect = viewport.getBoundingClientRect()
    const x = origin.x + (event.clientX - rect.left) / size
    const y = origin.y + (event.clientY - rect.top) / size
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    return {
      x: clamp(Math.floor(x), 0, world.size - 1),
      y: clamp(Math.floor(y), 0, world.size - 1),
    }
  }

  const shiftX = tilePx > 0 ? pan.x / tilePx : 0
  const shiftY = tilePx > 0 ? pan.y / tilePx : 0
  const left = camera.x - shiftX
  const top = camera.y - shiftY
  const x0 = clamp(Math.floor(left) - 1, 0, world.size)
  const y0 = clamp(Math.floor(top) - 1, 0, world.size)
  const x1 = clamp(Math.ceil(left + VIEWPORT_TILES) + 1, 0, world.size)
  const y1 = clamp(Math.ceil(top + VIEWPORT_TILES) + 1, 0, world.size)
  const columns = x1 - x0
  const rows = y1 - y0

  const tiles = []
  const deposits = []
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const tile = world.tiles[y * world.size + x]
      tiles.push(
        <TileView
          key={`${x}:${y}`}
          x={x}
          y={y}
          tile={tile}
          occupied={structureAt(world, x, y)}
          onOpenStorage={demolishing ? undefined : onOpenStorage}
          onOpenAssembler={demolishing ? undefined : onOpenAssembler}
        />,
      )
      if (tile.deposit && tile.deposit.amount > 0) {
        deposits.push({ x, y, amount: tile.deposit.amount })
      }
    }
  }

  const tx = pan.x - (camera.x - x0) * tilePx
  const ty = pan.y - (camera.y - y0) * tilePx
  const line = conveyorDraft ? straightConveyorLine(conveyorDraft.start, conveyorDraft.end) : null
  const conveyorPlan = line ? planConveyorLine(world, storages, line.tiles) : []
  const block = plan && placement ? placementBlock(world, storages, plan, placement.x, placement.y) : null
  const funders = plan && placement ? fundableStructures(world, storages, plan) : []
  const ghostTop = placement && tilePx > 0 ? (placement.y - camera.y) * tilePx + pan.y : 0
  const ghostHeight = (plan?.h ?? 0) * tilePx
  const viewSize = VIEWPORT_TILES * tilePx
  const actionBand = plan?.id === 'input' || plan?.id === 'output' ? 118 : ACTION_BAND_PX
  const actionsAbove = Boolean(placement) && ghostTop + ghostHeight + actionBand > viewSize && ghostTop >= actionBand
  const placingLabel = demolishing
    ? '철거. 건물을 터치하면 없애고, 쓴 자원과 안에 있던 것은 반경 안의 가장 가까운 보관함으로 돌려줍니다'
    : conveyor
    ? '컨베이어 건설. 가로·세로로 끌면 그 방향으로 놓입니다. 이미 있는 벨트는 그 방향으로 바뀝니다'
    : plan?.id === 'input' || plan?.id === 'output'
      ? `${plan.name} 건설. 컨베이어 칸을 터치하고, 아래 회전으로 바라볼 건물을 정한 뒤 V로 확정합니다. 같은 장치는 방향만 바뀝니다`
      : plan
        ? `${plan.name} 건설. 칸을 터치해 고스트의 왼쪽 위를 정하고, 점선 원 안에서 V로 확정합니다`
        : `${VIEWPORT_TILES}×${VIEWPORT_TILES} 게임 화면. 끌어서 다른 지역을 봅니다`

  return (
    <main className="game-screen" aria-label={placingLabel}>
      <div
        ref={viewportRef}
        className={[
          'viewport',
          panning ? 'is-panning' : '',
          conveyor ? 'is-drawing' : '',
          demolishing ? 'is-demolishing' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-placing={conveyor ? 'conveyor' : (plan?.id ?? '')}
        style={{ ['--viewport-tiles' as string]: VIEWPORT_TILES }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        {tilePx > 0 && columns > 0 && rows > 0 && (
          <div
            className="board"
            style={{
              width: columns * tilePx,
              height: rows * tilePx,
              transform: `translate3d(${tx}px, ${ty}px, 0)`,
              gridTemplateColumns: `repeat(${columns}, ${tilePx}px)`,
              gridTemplateRows: `repeat(${rows}, ${tilePx}px)`,
            }}
          >
            {tiles}
            {placement &&
              plan &&
              funders.map((structure) => {
                const cx = structure.x + structure.w / 2
                const cy = structure.y + structure.h / 2
                return (
                  <div
                    key={`range-${structure.id}`}
                    className="map-range build-range"
                    aria-hidden="true"
                    style={{
                      left: (cx - CONSTRUCTION_RADIUS - x0) * tilePx,
                      top: (cy - CONSTRUCTION_RADIUS - y0) * tilePx,
                      width: CONSTRUCTION_RADIUS * 2 * tilePx,
                      height: CONSTRUCTION_RADIUS * 2 * tilePx,
                    }}
                  />
                )
              })}
            <StructureLayer world={world} originX={x0} originY={y0} columns={columns} rows={rows} />
            {deposits.map((deposit) => (
              <span
                key={`amount-${deposit.x}:${deposit.y}`}
                className="deposit-amount"
                style={{
                  left: (deposit.x - x0) * tilePx,
                  top: (deposit.y - y0) * tilePx,
                  width: tilePx,
                  height: tilePx,
                }}
              >
                {deposit.amount}
              </span>
            ))}
            {line &&
              conveyorPlan.map((tile) => (
                <ConveyorPreview
                  key={`preview-${tile.x}:${tile.y}`}
                  tile={tile}
                  dir={line.dir}
                  left={(tile.x - x0) * tilePx}
                  top={(tile.y - y0) * tilePx}
                  size={tilePx}
                />
              ))}
            {plan && placement && block && (
              <PlacementGhost
                plan={plan}
                left={(placement.x - x0) * tilePx}
                top={(placement.y - y0) * tilePx}
                width={plan.w * tilePx}
                height={plan.h * tilePx}
                above={actionsAbove}
                block={block}
                facing={facing ?? undefined}
                onRotate={plan.id === 'input' || plan.id === 'output' ? onRotatePlacement : undefined}
                onConfirm={onConfirmPlacement}
                onCancel={onCancelPlacement}
              />
            )}
          </div>
        )}
        {conveyor && (
          <div className="conveyor-hint">
            <p>가로·세로로 끌면 그 방향으로 놓입니다. 이미 있는 벨트는 그 방향으로 바뀝니다</p>
            <button type="button" data-placement-control="" onClick={onCancelPlacement}>
              끝내기
            </button>
          </div>
        )}
      </div>
      {demolishing && (
        <p className="demolish-hint">{demolishNote ?? '건물을 터치하면 철거합니다'}</p>
      )}
      <button
        type="button"
        className={demolishing ? 'demolish-fab is-active' : 'demolish-fab'}
        aria-pressed={demolishing}
        onClick={onToggleDemolish}
      >
        철거
      </button>
    </main>
  )
}

function ConveyorPreview({
  tile,
  dir,
  left,
  top,
  size,
}: {
  tile: ConveyorTilePlan
  dir: Direction
  left: number
  top: number
  size: number
}) {
  if (tile.status === 'occupied') return null
  return (
    <div
      className={`conveyor-preview is-${tile.status}`}
      style={{ left, top, width: size, height: size }}
      data-conveyor-preview={tile.status}
    >
      {(tile.status === 'place' || tile.status === 'replace') && <ConveyorMark direction={dir} />}
    </div>
  )
}

function isPlacementControl(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('[data-placement-control]'))
}

function storageIdFrom(target: EventTarget | null) {
  if (!(target instanceof Element)) return null
  const id = target.closest('[data-storage-id]')?.getAttribute('data-storage-id')
  return id || null
}

function assemblerIdFrom(target: EventTarget | null) {
  if (!(target instanceof Element)) return null
  const id = target.closest('[data-assembler-id]')?.getAttribute('data-assembler-id')
  return id || null
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
