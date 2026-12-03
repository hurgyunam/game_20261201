import type { MouseEvent } from 'react'
import { isItemStorage } from '../game/storage'
import type { Structure, WorldTile } from '../game/world'
import { TileFace } from './TileFace'

interface TileViewProps {
  x: number
  y: number
  tile: WorldTile
  occupied: Structure | null
  onOpenStorage?: (storageId: string) => void
  onOpenAssembler?: (assemblerId: string) => void
}

export function TileView({ x, y, tile, occupied, onOpenStorage, onOpenAssembler }: TileViewProps) {
  const anchor = occupied && occupied.x === x && occupied.y === y ? occupied : null
  const shade = (x + y) % 2 === 0 ? 'a' : 'b'
  const className = [
    'tile',
    `tile-${tile.floor}`,
    `tile-${shade}`,
    occupied?.kind === 'command-center' ? 'has-command' : '',
    occupied?.kind === 'chest' ? 'has-chest' : '',
    occupied?.temporary ? 'is-stash' : '',
    occupied?.kind === 'miner' ? 'has-miner' : '',
    occupied?.kind === 'powered-miner' ? 'has-powered-miner' : '',
    occupied?.kind === 'assembler' ? 'has-assembler' : '',
    occupied?.kind === 'lab' ? 'has-lab' : '',
    occupied?.kind === 'conveyor' ? 'has-conveyor' : '',
    occupied?.kind === 'pipe' ? 'has-pipe' : '',
    occupied?.kind === 'water-wheel' ? 'has-water-wheel' : '',
    occupied?.kind === 'pump' ? 'has-pump' : '',
    occupied?.kind === 'steam-generator' ? 'has-steam' : '',
    occupied?.kind === 'battery' ? 'has-battery' : '',
    tile.powerLineId ? 'has-power-line' : '',
    occupied?.port === 'input' ? 'has-input' : '',
    occupied?.port === 'output' ? 'has-output' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const face = (
    <TileFace
      tile={tile}
      structureKind={occupied?.kind ?? null}
      direction={occupied?.dir}
      port={occupied?.port}
      portDir={occupied?.portDir}
      drawMark={Boolean(
        anchor &&
          anchor.kind !== 'miner' &&
          anchor.kind !== 'powered-miner' &&
          anchor.kind !== 'assembler' &&
          anchor.kind !== 'lab' &&
          anchor.kind !== 'steam-generator' &&
          anchor.kind !== 'battery',
      )}
    />
  )
  const storageId = anchor && isItemStorage(anchor.kind) ? anchor.id : null
  const assemblerId = occupied?.kind === 'assembler' ? occupied.id : null

  if (assemblerId && onOpenAssembler) {
    const open = () => onOpenAssembler(assemblerId)
    return (
      <button
        type="button"
        className={`${className} tile-button`}
        data-assembler-id={assemblerId}
        data-floor={tile.floor}
        data-structure={occupied?.kind ?? ''}
        data-direction={occupied?.dir ?? ''}
        data-port={occupied?.port ?? ''}
        data-port-direction={occupied?.portDir ?? ''}
        data-deposit-amount={tile.deposit?.amount ?? ''}
        aria-label="조합기, 만들 수 있는 아이템 열기"
        onClick={(event) => openFromKeyboard(event, open)}
      >
        {face}
      </button>
    )
  }

  if (storageId && onOpenStorage) {
    const open = () => onOpenStorage(storageId)
    return (
      <button
        type="button"
        className={`${className} tile-button`}
        data-storage-id={storageId}
        data-floor={tile.floor}
        data-structure={occupied?.kind ?? ''}
        data-direction={occupied?.dir ?? ''}
        data-port={occupied?.port ?? ''}
        data-port-direction={occupied?.portDir ?? ''}
        data-deposit-amount={tile.deposit?.amount ?? ''}
        aria-label={`${anchor?.name ?? '보관함'}, 보관함 열기`}
        onClick={(event) => openFromKeyboard(event, open)}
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
      data-structure={occupied?.kind ?? ''}
      data-direction={occupied?.dir ?? ''}
      data-port={occupied?.port ?? ''}
      data-port-direction={occupied?.portDir ?? ''}
      data-deposit-amount={tile.deposit?.amount ?? ''}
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
