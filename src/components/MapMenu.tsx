import { MAP_OVERVIEW_TILES, VIEWPORT_ORIGIN, VIEWPORT_TILES } from '../game/layout'
import { previewTerrain } from '../game/previewMap'
import { CONSTRUCTION_RADIUS } from '../game/storage'

const commandX = VIEWPORT_ORIGIN + Math.floor(VIEWPORT_TILES / 2)
const commandY = VIEWPORT_ORIGIN + Math.floor(VIEWPORT_TILES / 2)

export function MapMenu() {
  const cells = Array.from({ length: MAP_OVERVIEW_TILES * MAP_OVERVIEW_TILES }, (_, index) => {
    const x = index % MAP_OVERVIEW_TILES
    const y = Math.floor(index / MAP_OVERVIEW_TILES)
    const terrain = previewTerrain(x, y)
    const shade = (x + y) % 2 === 0 ? 'a' : 'b'
    const command = x === commandX && y === commandY
    return { index, terrain, shade, command }
  })

  return (
    <div className="map-menu">
      <div
        className="map-board"
        role="img"
        aria-label="주변 지도. 금색 테두리는 지금 보이는 화면, 가운데 점은 커맨드 센터, 점선 원 안에서만 그 자원으로 건설할 수 있다"
        style={{
          gridTemplateColumns: `repeat(${MAP_OVERVIEW_TILES}, 1fr)`,
          gridTemplateRows: `repeat(${MAP_OVERVIEW_TILES}, 1fr)`,
        }}
      >
        {cells.map((cell) => (
          <div
            key={cell.index}
            className={`tile tile-${cell.terrain} tile-${cell.shade}${cell.command ? ' map-command' : ''}`}
          />
        ))}
        <div
          className="map-range"
          style={{
            left: `${((commandX + 0.5 - CONSTRUCTION_RADIUS) / MAP_OVERVIEW_TILES) * 100}%`,
            top: `${((commandY + 0.5 - CONSTRUCTION_RADIUS) / MAP_OVERVIEW_TILES) * 100}%`,
            width: `${((CONSTRUCTION_RADIUS * 2) / MAP_OVERVIEW_TILES) * 100}%`,
            height: `${((CONSTRUCTION_RADIUS * 2) / MAP_OVERVIEW_TILES) * 100}%`,
          }}
        />
        <div
          className="map-view-frame"
          style={{
            left: `${(VIEWPORT_ORIGIN / MAP_OVERVIEW_TILES) * 100}%`,
            top: `${(VIEWPORT_ORIGIN / MAP_OVERVIEW_TILES) * 100}%`,
            width: `${(VIEWPORT_TILES / MAP_OVERVIEW_TILES) * 100}%`,
            height: `${(VIEWPORT_TILES / MAP_OVERVIEW_TILES) * 100}%`,
          }}
        />
      </div>
    </div>
  )
}
