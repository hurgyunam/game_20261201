import { VIEWPORT_TILES } from '../game/layout'

type Terrain = 'grass' | 'dirt' | 'rock'

function previewTerrain(x: number, y: number): Terrain {
  const n = (x * 3 + y * 5) % 11
  if (n === 0) return 'rock'
  if (n < 3) return 'dirt'
  return 'grass'
}

export function GameScreen() {
  const tiles = Array.from({ length: VIEWPORT_TILES * VIEWPORT_TILES }, (_, index) => {
    const x = index % VIEWPORT_TILES
    const y = Math.floor(index / VIEWPORT_TILES)
    const terrain = previewTerrain(x, y)
    const shade = (x + y) % 2 === 0 ? 'a' : 'b'
    return { index, terrain, shade }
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
        {tiles.map((tile) => (
          <div
            key={tile.index}
            className={`tile tile-${tile.terrain} tile-${tile.shade}`}
          />
        ))}
      </div>
    </main>
  )
}
