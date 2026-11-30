import { VIEWPORT_ORIGIN, VIEWPORT_TILES } from '../game/layout'
import { previewTerrain } from '../game/previewMap'

interface GameScreenProps {
  onOpenCommandCenter: () => void
}

const commandX = VIEWPORT_ORIGIN + Math.floor(VIEWPORT_TILES / 2)
const commandY = VIEWPORT_ORIGIN + Math.floor(VIEWPORT_TILES / 2)

export function GameScreen({ onOpenCommandCenter }: GameScreenProps) {
  const tiles = Array.from({ length: VIEWPORT_TILES * VIEWPORT_TILES }, (_, index) => {
    const x = (index % VIEWPORT_TILES) + VIEWPORT_ORIGIN
    const y = Math.floor(index / VIEWPORT_TILES) + VIEWPORT_ORIGIN
    const terrain = previewTerrain(x, y)
    const shade = (x + y) % 2 === 0 ? 'a' : 'b'
    return { index, terrain, shade, command: x === commandX && y === commandY }
  })

  return (
    <main className="game-screen" aria-label={`${VIEWPORT_TILES}×${VIEWPORT_TILES} 게임 화면`}>
      <div
        className="board"
        style={{
          ['--viewport-tiles' as string]: VIEWPORT_TILES,
          gridTemplateColumns: `repeat(${VIEWPORT_TILES}, var(--tile-size))`,
          gridTemplateRows: `repeat(${VIEWPORT_TILES}, var(--tile-size))`,
        }}
      >
        {tiles.map((tile) =>
          tile.command ? (
            <button
              key={tile.index}
              type="button"
              className={`tile tile-button tile-${tile.terrain} tile-${tile.shade}`}
              aria-label="커맨드 센터, 보관함 열기"
              onClick={onOpenCommandCenter}
            >
              <span className="command-mark" />
            </button>
          ) : (
            <div
              key={tile.index}
              className={`tile tile-${tile.terrain} tile-${tile.shade}`}
            />
          ),
        )}
      </div>
    </main>
  )
}
