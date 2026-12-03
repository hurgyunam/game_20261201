import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  BLOCK_LABEL,
  conveyorDragLine,
  linePlan,
  planTileLine,
  fundableStructures,
  placementBlock,
  placementCenteredOn,
  type BuildingPlan,
  type ConveyorTilePlan,
  type DirectedPlacement,
  type LineTool,
  type Placement,
} from '../game/build'
import type { ItemId } from '../game/items'
import { VIEWPORT_TILES } from '../game/layout'
import type { BatteryState } from '../game/power'
import { CONSTRUCTION_RADIUS, type Storage } from '../game/storage'
import { clampCamera, structureAt, type Camera, type Direction, type World } from '../game/world'
import { ConveyorMark, PipeMark, PowerLineMark } from './TileFace'
import { PlacementActions, PlacementGhost } from './PlacementGhost'
import { StructureLayer } from './StructureLayer'
import { TileView } from './TileView'

export interface BeltCargo {
  id: string
  itemId: ItemId
  tiles: { x: number; y: number }[]
  born: number
  duration: number
}

interface GameScreenProps {
  world: World
  storages: Record<string, Storage>
  camera: Camera
  plan: BuildingPlan | null
  placement: Placement | null
  facing: Direction | null
  lineTool: LineTool | null
  demolishing: boolean
  demolishNote: string | null
  onToggleDemolish: () => void
  onDemolish: (x: number, y: number) => void
  onTouchTile: (x: number, y: number) => void
  onCameraChange: (camera: Camera) => void
  onOpenStorage: (storageId: string) => void
  onOpenAssembler: (assemblerId: string) => void
  onMovePlacement: (x: number, y: number) => void
  onConfirmPlacement: () => void
  onRotatePlacement: () => void
  onCancelPlacement: () => void
  onPlaceLine: (tiles: DirectedPlacement[]) => void
  cargo: BeltCargo[]
  belt: Record<string, ItemId>
  batteries: Record<string, BatteryState>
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
  ghost: boolean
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
  lineTool,
  demolishing,
  demolishNote,
  onToggleDemolish,
  onDemolish,
  onTouchTile,
  onCameraChange,
  onOpenStorage,
  onOpenAssembler,
  onMovePlacement,
  onConfirmPlacement,
  onRotatePlacement,
  onCancelPlacement,
  onPlaceLine,
  cargo,
  belt,
  batteries,
}: GameScreenProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const panRef = useRef({ x: 0, y: 0 })
  const tilePxRef = useRef(0)
  const [tilePx, setTilePx] = useState(0)
  const [viewportBox, setViewportBox] = useState({ left: 0, top: 0 })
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
      setViewportBox((prev) =>
        prev.left === element.offsetLeft && prev.top === element.offsetTop
          ? prev
          : { left: element.offsetLeft, top: element.offsetTop },
      )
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
    const point = pointAt(event, camera)
    const tile = point ? tileFrom(point) : null
    const ghost = Boolean(point && plan && placement && hitsFootprint(point, placement, plan.w, plan.h))
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: camera,
      moved: false,
      storageId: lineTool || placement ? null : storageIdFrom(event.target),
      assemblerId: lineTool || placement ? null : assemblerIdFrom(event.target),
      startTile: lineTool ? tile : null,
      ghost,
    }
    panRef.current = { x: 0, y: 0 }
    if (lineTool && tile) setConveyorDraft({ start: tile, end: tile })
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (lineTool && drag.startTile) {
      const tile = tileAt(event, drag.origin)
      if (tile) setConveyorDraft({ start: drag.startTile, end: tile })
      return
    }

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved) {
      if (dx * dx + dy * dy < TAP_SLOP_PX * TAP_SLOP_PX) return
      drag.moved = true
      if (!drag.ghost) setPanning(true)
    }

    if (drag.ghost && plan) {
      const point = pointAt(event, drag.origin)
      if (!point) return
      const next = placementCenteredOn(point.x, point.y, plan.w, plan.h, world.size)
      onMovePlacement(next.x, next.y)
      return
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

    if (lineTool && drag.startTile) {
      const tile = allowTap ? tileAt(event, drag.origin) : null
      setConveyorDraft(null)
      if (!tile) return
      const line = conveyorDragLine(drag.startTile, tile)
      if (line) onPlaceLine(line)
      return
    }

    if (drag.ghost) {
      setPan({ x: 0, y: 0 })
      if (drag.moved && allowTap && plan) {
        const point = pointAt(event, drag.origin)
        if (point) {
          const next = placementCenteredOn(point.x, point.y, plan.w, plan.h, world.size)
          onMovePlacement(next.x, next.y)
        }
      }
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
      if (placement && plan) return
      if (drag.assemblerId) onOpenAssembler(drag.assemblerId)
      else if (drag.storageId) onOpenStorage(drag.storageId)
      else {
        const tile = tileAt(event, drag.origin)
        if (tile) onTouchTile(tile.x, tile.y)
      }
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

  function pointAt(event: ReactPointerEvent<HTMLDivElement>, origin: Camera) {
    const viewport = viewportRef.current
    const size = tilePxRef.current
    if (!viewport || size <= 0) return null
    const rect = viewport.getBoundingClientRect()
    const x = origin.x + (event.clientX - rect.left) / size
    const y = origin.y + (event.clientY - rect.top) / size
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    return { x, y }
  }

  function tileFrom(point: { x: number; y: number }) {
    return {
      x: clamp(Math.floor(point.x), 0, world.size - 1),
      y: clamp(Math.floor(point.y), 0, world.size - 1),
    }
  }

  function tileAt(event: ReactPointerEvent<HTMLDivElement>, origin: Camera) {
    const point = pointAt(event, origin)
    return point ? tileFrom(point) : null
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
  const line = conveyorDraft ? conveyorDragLine(conveyorDraft.start, conveyorDraft.end) : null
  const activeLine = lineTool ? linePlan(lineTool) : null
  const conveyorPlan = line && activeLine ? planTileLine(world, storages, line, activeLine) : []
  const block = plan && placement ? placementBlock(world, storages, plan, placement.x, placement.y) : null
  const funders = plan && placement ? fundableStructures(world, storages, plan) : []
  const ghostTop = placement && tilePx > 0 ? (placement.y - camera.y) * tilePx + pan.y : 0
  const ghostHeight = (plan?.h ?? 0) * tilePx
  const viewSize = VIEWPORT_TILES * tilePx
  const actionBand = plan?.id === 'input' || plan?.id === 'output' ? 118 : ACTION_BAND_PX
  const actionsAbove = Boolean(placement) && ghostTop + ghostHeight + actionBand > viewSize && ghostTop >= actionBand
  const buildToast = block === 'short' || block === 'range' ? BLOCK_LABEL[block] : null
  const placingLabel = demolishing
    ? '철거. 건물을 터치하면 없애고, 쓴 자원과 안에 있던 것은 반경 안의 가장 가까운 보관함으로 돌려줍니다'
    : lineTool === 'pipe'
    ? '수도관 건설. 물 펌프와 증기 발전기를 잇습니다. 긴 쪽을 먼저 놓고, 짧은 쪽으로 한 번 꺾습니다'
    : lineTool === 'power-line'
      ? '동력선 건설. 컨베이어와 수도관 위에 겹칩니다. 긴 쪽을 먼저 놓고, 짧은 쪽으로 한 번 꺾습니다'
    : lineTool
    ? '컨베이어 건설. 긴 쪽을 먼저 놓고, 짧은 쪽으로 한 번 꺾습니다'
    : plan?.id === 'output'
      ? `${plan.name} 건설. 고스트를 끌어 컨베이어 칸에 맞추고, 회전으로 건물에서 나오는 방향을 맞춘 뒤 V로 확정합니다`
      : plan?.id === 'input'
        ? `${plan.name} 건설. 고스트를 끌어 컨베이어 칸에 맞추고, 회전으로 넣을 건물을 바라보게 한 뒤 V로 확정합니다`
        : plan
          ? `${plan.name} 건설. 고스트를 끌어 옮기고, 점선 원 안에서 V로 확정합니다`
          : `${VIEWPORT_TILES}×${VIEWPORT_TILES} 게임 화면. 끌어서 다른 지역을 봅니다`

  return (
    <main className="game-screen" aria-label={placingLabel}>
      <div
        ref={viewportRef}
        className={[
          'viewport',
          panning ? 'is-panning' : '',
          lineTool ? 'is-drawing' : '',
          demolishing ? 'is-demolishing' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-placing={lineTool ?? plan?.id ?? ''}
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
            <StructureLayer
              world={world}
              originX={x0}
              originY={y0}
              columns={columns}
              rows={rows}
              batteries={batteries}
            />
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
              conveyorPlan.map((tile, index) => (
                <ConveyorPreview
                  key={`preview-${tile.x}:${tile.y}`}
                  tile={tile}
                  kind={lineTool ?? 'conveyor'}
                  dir={line[index].dir}
                  left={(tile.x - x0) * tilePx}
                  top={(tile.y - y0) * tilePx}
                  size={tilePx}
                />
              ))}
            {tilePx > 0 &&
              restingCargo(world, belt, cargo).map((item) => (
                <BeltRest
                  key={item.id}
                  itemId={item.itemId}
                  x={item.x}
                  y={item.y}
                  originX={x0}
                  originY={y0}
                  tilePx={tilePx}
                />
              ))}
            {tilePx > 0 &&
              cargo.map((item) => (
                <BeltItem key={item.id} cargo={item} originX={x0} originY={y0} tilePx={tilePx} />
              ))}
            {plan && placement && block && (
              <PlacementGhost
                plan={plan}
                left={(placement.x - x0) * tilePx}
                top={(placement.y - y0) * tilePx}
                width={plan.w * tilePx}
                height={plan.h * tilePx}
                block={block}
                facing={facing ?? undefined}
              />
            )}
          </div>
        )}
        {lineTool && (
          <div className="conveyor-hint">
            <p>
              {lineTool === 'pipe'
                ? '수도관으로 물 펌프와 증기 발전기를 잇습니다'
                : lineTool === 'power-line'
                  ? '동력선은 컨베이어와 수도관 위를 지나갑니다'
                  : '긴 쪽을 먼저 놓고, 짧은 쪽으로 한 번 꺾습니다'}
            </p>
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
      {plan && placement && block && tilePx > 0 && (
        <div
          className="placement-overlay"
          style={{
            left: viewportBox.left + (placement.x - camera.x) * tilePx + pan.x,
            top: viewportBox.top + ghostTop,
            width: plan.w * tilePx,
            height: ghostHeight,
          }}
        >
          <PlacementActions
            above={actionsAbove}
            block={block}
            facing={facing ?? undefined}
            onRotate={plan.id === 'input' || plan.id === 'output' ? onRotatePlacement : undefined}
            onConfirm={onConfirmPlacement}
            onCancel={onCancelPlacement}
          />
        </div>
      )}
      {buildToast && (
        <p className="build-toast" role="status">
          {buildToast}
        </p>
      )}
    </main>
  )
}

function ConveyorPreview({
  tile,
  kind,
  dir,
  left,
  top,
  size,
}: {
  tile: ConveyorTilePlan
  kind: LineTool
  dir: Direction
  left: number
  top: number
  size: number
}) {
  if (tile.status === 'occupied') return null
  return (
    <div
      className={`conveyor-preview is-${kind} is-${tile.status}`}
      style={{ left, top, width: size, height: size }}
      data-conveyor-preview={tile.status}
    >
      {tile.status === 'place' && kind === 'conveyor' && <ConveyorMark direction={dir} />}
      {tile.status === 'place' && kind === 'pipe' && <PipeMark />}
      {tile.status === 'place' && kind === 'power-line' && <PowerLineMark />}
    </div>
  )
}

function restingCargo(world: World, belt: Record<string, ItemId>, cargo: BeltCargo[]) {
  const arriving = new Set(
    cargo.map((item) => {
      const end = item.tiles[item.tiles.length - 1]
      return end ? `${end.x}:${end.y}` : ''
    }),
  )
  return world.structures.flatMap((structure) => {
    const itemId = belt[structure.id]
    if (!itemId || structure.kind !== 'conveyor') return []
    if (arriving.has(`${structure.x}:${structure.y}`)) return []
    return [{ id: structure.id, itemId, x: structure.x, y: structure.y }]
  })
}

function BeltRest({
  itemId,
  x,
  y,
  originX,
  originY,
  tilePx,
}: {
  itemId: ItemId
  x: number
  y: number
  originX: number
  originY: number
  tilePx: number
}) {
  const size = tilePx * 0.42
  return (
    <div
      className={`belt-cargo swatch-${itemId}`}
      data-cargo={itemId}
      style={{
        width: size,
        height: size,
        transform: `translate3d(${(x + 0.5 - originX) * tilePx - size / 2}px, ${(y + 0.5 - originY) * tilePx - size / 2}px, 0)`,
      }}
    />
  )
}

function BeltItem({
  cargo,
  originX,
  originY,
  tilePx,
}: {
  cargo: BeltCargo
  originX: number
  originY: number
  tilePx: number
}) {
  const nodeRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef({ originX, originY, tilePx })
  viewRef.current = { originX, originY, tilePx }

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return
    let frame = 0
    const place = (now: number) => {
      const view = viewRef.current
      const t = Math.min(1, (now - cargo.born) / cargo.duration)
      const point = pointAlong(cargo.tiles, t)
      const size = view.tilePx * 0.42
      node.style.width = `${size}px`
      node.style.height = `${size}px`
      node.style.transform = `translate3d(${(point.x - view.originX) * view.tilePx - size / 2}px, ${(point.y - view.originY) * view.tilePx - size / 2}px, 0)`
      return t < 1
    }
    place(performance.now())
    const loop = (now: number) => {
      if (place(now)) frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [cargo])

  return <div ref={nodeRef} className={`belt-cargo swatch-${cargo.itemId}`} data-cargo={cargo.itemId} />
}

function pointAlong(tiles: { x: number; y: number }[], t: number) {
  if (tiles.length === 0) return { x: 0, y: 0 }
  const last = tiles[tiles.length - 1]
  if (tiles.length === 1 || t >= 1) return { x: last.x + 0.5, y: last.y + 0.5 }
  const scaled = t * (tiles.length - 1)
  const index = Math.min(tiles.length - 2, Math.floor(scaled))
  const local = scaled - index
  const from = tiles[index]
  const to = tiles[index + 1]
  return {
    x: from.x + 0.5 + (to.x - from.x) * local,
    y: from.y + 0.5 + (to.y - from.y) * local,
  }
}

function hitsFootprint(point: { x: number; y: number }, origin: Placement, w: number, h: number) {
  return point.x >= origin.x && point.x < origin.x + w && point.y >= origin.y && point.y < origin.y + h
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
