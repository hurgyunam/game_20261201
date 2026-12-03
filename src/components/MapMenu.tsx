import { useState } from 'react'
import { MAP_ZOOM_SPANS, VIEWPORT_TILES } from '../game/layout'
import type { BatteryState } from '../game/power'
import { CONSTRUCTION_RADIUS } from '../game/storage'
import { mapWindowOrigin, structureAt, type Camera, type World } from '../game/world'
import { StructureLayer } from './StructureLayer'
import { TileView } from './TileView'

interface MapMenuProps {
  world: World
  camera: Camera
  batteries: Record<string, BatteryState>
}

export function MapMenu({ world, camera, batteries }: MapMenuProps) {
  const [zoom, setZoom] = useState(0)
  const span = Math.min(MAP_ZOOM_SPANS[zoom], world.size)
  const origin = mapWindowOrigin(camera, world.size, span)
  const command = world.structures.find((structure) => structure.kind === 'command-center')
  const cells = []

  for (let y = 0; y < span; y++) {
    for (let x = 0; x < span; x++) {
      const wx = origin.x + x
      const wy = origin.y + y
      const tile = world.tiles[wy * world.size + wx]
      cells.push(
        <TileView
          key={`${wx}:${wy}`}
          x={wx}
          y={wy}
          tile={tile}
          occupied={structureAt(world, wx, wy)}
        />,
      )
    }
  }

  return (
    <div className="map-menu">
      <div
        className="map-board"
        role="img"
        aria-label={`${span}×${span} 지도. 금색 테두리는 지금 보이는 화면이고, 점선 원 안은 커맨드 센터 자원으로 건설할 수 있는 범위다`}
        style={{
          gridTemplateColumns: `repeat(${span}, 1fr)`,
          gridTemplateRows: `repeat(${span}, 1fr)`,
        }}
      >
        {cells}
        <StructureLayer
          world={world}
          originX={origin.x}
          originY={origin.y}
          columns={span}
          rows={span}
          batteries={batteries}
        />
        {command && (
          <div
            className="map-range"
            style={{
              left: `${((command.x + command.w / 2 - CONSTRUCTION_RADIUS - origin.x) / span) * 100}%`,
              top: `${((command.y + command.h / 2 - CONSTRUCTION_RADIUS - origin.y) / span) * 100}%`,
              width: `${((CONSTRUCTION_RADIUS * 2) / span) * 100}%`,
              height: `${((CONSTRUCTION_RADIUS * 2) / span) * 100}%`,
            }}
          />
        )}
        <div
          className="map-view-frame"
          style={{
            left: `${((camera.x - origin.x) / span) * 100}%`,
            top: `${((camera.y - origin.y) / span) * 100}%`,
            width: `${(VIEWPORT_TILES / span) * 100}%`,
            height: `${(VIEWPORT_TILES / span) * 100}%`,
          }}
        />
      </div>
      <div className="map-zoom" role="group" aria-label="지도 확대 축소">
        <button
          type="button"
          aria-label="확대"
          disabled={zoom === 0}
          onClick={() => setZoom((current) => current - 1)}
        >
          +
        </button>
        <button
          type="button"
          aria-label="축소"
          disabled={zoom === MAP_ZOOM_SPANS.length - 1}
          onClick={() => setZoom((current) => current + 1)}
        >
          −
        </button>
      </div>
    </div>
  )
}
