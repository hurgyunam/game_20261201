import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { VIEWPORT_TILES } from '../game/layout'
import { anchorStructure, clampCamera, type Camera, type World } from '../game/world'
import { TileView } from './TileView'

interface GameScreenProps {
  world: World
  camera: Camera
  onCameraChange: (camera: Camera) => void
  onOpenStorage: (storageId: string) => void
}

interface Drag {
  pointerId: number
  startX: number
  startY: number
  origin: Camera
  moved: boolean
  storageId: string | null
}

const TAP_SLOP_PX = 8

export function GameScreen({ world, camera, onCameraChange, onOpenStorage }: GameScreenProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const panRef = useRef({ x: 0, y: 0 })
  const tilePxRef = useRef(0)
  const [tilePx, setTilePx] = useState(0)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [panning, setPanning] = useState(false)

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
    if (event.button !== 0) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // 포인터가 이미 끝났거나 캡처를 지원하지 않으면 요소 위 이동만 따라간다.
    }
    const target = event.target
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: camera,
      moved: false,
      storageId: storageIdFrom(target),
    }
    panRef.current = { x: 0, y: 0 }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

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

    if (!drag.moved) {
      setPan({ x: 0, y: 0 })
      if (allowTap && drag.storageId) onOpenStorage(drag.storageId)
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
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const tile = world.tiles[y * world.size + x]
      tiles.push(
        <TileView
          key={`${x}:${y}`}
          x={x}
          y={y}
          tile={tile}
          structure={anchorStructure(world, x, y)}
          onOpenStorage={onOpenStorage}
        />,
      )
    }
  }

  const tx = pan.x - (camera.x - x0) * tilePx
  const ty = pan.y - (camera.y - y0) * tilePx

  return (
    <main className="game-screen" aria-label={`${VIEWPORT_TILES}×${VIEWPORT_TILES} 게임 화면. 끌어서 다른 지역을 봅니다`}>
      <div
        ref={viewportRef}
        className={panning ? 'viewport is-panning' : 'viewport'}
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
          </div>
        )}
      </div>
    </main>
  )
}

function storageIdFrom(target: EventTarget | null) {
  if (!(target instanceof Element)) return null
  const id = target.closest('[data-storage-id]')?.getAttribute('data-storage-id')
  return id || null
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
