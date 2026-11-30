import type { MouseEvent } from 'react'
import type { Structure, WorldTile } from '../game/world'
import { TileFace } from './TileFace'

interface TileViewProps {
  x: number
  y: number
  tile: WorldTile
  structure: Structure | null
  onOpenCommandCenter?: () => void
}

export function TileView({ x, y, tile, structure, onOpenCommandCenter }: TileViewProps) {
  const shade = (x + y) % 2 === 0 ? 'a' : 'b'
  const command = structure?.kind === 'command-center'
  const className = [
    'tile',
    `tile-${tile.floor}`,
    `tile-${shade}`,
    command ? 'has-command' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const face = <TileFace tile={tile} structureKind={command ? 'command-center' : null} />

  if (command && onOpenCommandCenter) {
    return (
      <button
        type="button"
        className={`${className} tile-button`}
        data-structure="command-center"
        data-floor={tile.floor}
        aria-label="커맨드 센터, 보관함 열기"
        onClick={(event) => openFromKeyboard(event, onOpenCommandCenter)}
      >
        {face}
      </button>
    )
  }

  return (
    <div
      className={className}
      data-floor={tile.floor}
      data-deposit={tile.deposit?.kind ?? ''}
      data-tree={tile.tree ? 'true' : 'false'}
      data-structure={structure?.kind ?? ''}
    >
      {face}
    </div>
  )
}

/** 포인터 탭은 뷰포트 드래그와 구분해서 처리하고, 키보드는 버튼 클릭으로 연다. */
function openFromKeyboard(event: MouseEvent<HTMLButtonElement>, open: () => void) {
  if (event.detail !== 0) return
  open()
}
