import { MAP_OVERVIEW_TILES, VIEWPORT_TILES } from '../game/layout'
import { CONSTRUCTION_RADIUS } from '../game/storage'
import { mapWindowOrigin, structureAt, type Camera, type World } from '../game/world'
import { StructureLayer } from './StructureLayer'
import { TileView } from './TileView'

interface MapMenuProps {
  world: World
  camera: Camera
}

export function MapMenu({ world, camera }: MapMenuProps) {
  const origin = mapWindowOrigin(camera, world.size)
  const command = world.structures.find((structure) => structure.kind === 'command-center')
  const cells = []

  for (let y = 0; y < MAP_OVERVIEW_TILES; y++) {
    for (let x = 0; x < MAP_OVERVIEW_TILES; x++) {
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
        aria-label="주변 지도. 금색 테두리는 지금 보이는 화면이고, 점선 원 안은 커맨드 센터 자원으로 건설할 수 있는 범위다"
        style={{
          gridTemplateColumns: `repeat(${MAP_OVERVIEW_TILES}, 1fr)`,
          gridTemplateRows: `repeat(${MAP_OVERVIEW_TILES}, 1fr)`,
        }}
      >
        {cells}
        <StructureLayer
          world={world}
          originX={origin.x}
          originY={origin.y}
          columns={MAP_OVERVIEW_TILES}
          rows={MAP_OVERVIEW_TILES}
        />
        {command && (
          <div
            className="map-range"
            style={{
              left: `${((command.x + command.w / 2 - CONSTRUCTION_RADIUS - origin.x) / MAP_OVERVIEW_TILES) * 100}%`,
              top: `${((command.y + command.h / 2 - CONSTRUCTION_RADIUS - origin.y) / MAP_OVERVIEW_TILES) * 100}%`,
              width: `${((CONSTRUCTION_RADIUS * 2) / MAP_OVERVIEW_TILES) * 100}%`,
              height: `${((CONSTRUCTION_RADIUS * 2) / MAP_OVERVIEW_TILES) * 100}%`,
            }}
          />
        )}
        <div
          className="map-view-frame"
          style={{
            left: `${((camera.x - origin.x) / MAP_OVERVIEW_TILES) * 100}%`,
            top: `${((camera.y - origin.y) / MAP_OVERVIEW_TILES) * 100}%`,
            width: `${(VIEWPORT_TILES / MAP_OVERVIEW_TILES) * 100}%`,
            height: `${(VIEWPORT_TILES / MAP_OVERVIEW_TILES) * 100}%`,
          }}
        />
      </div>
    </div>
  )
}
