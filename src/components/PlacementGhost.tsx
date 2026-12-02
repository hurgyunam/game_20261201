import { BLOCK_LABEL, type BuildingPlan, type PlacementBlock } from '../game/build'
import type { Direction } from '../game/world'
import { AssemblerMark } from './AssemblerMark'
import { ChestMark, PortMark } from './TileFace'
import { MinerMark } from './MinerMark'

const FACING_LABEL: Record<Direction, string> = {
  north: '북쪽',
  east: '동쪽',
  south: '남쪽',
  west: '서쪽',
}

interface PlacementGhostProps {
  plan: BuildingPlan
  left: number
  top: number
  width: number
  height: number
  above: boolean
  block: PlacementBlock
  facing?: Direction
  onRotate?: () => void
  onConfirm: () => void
  onCancel: () => void
}

export function PlacementGhost({
  plan,
  left,
  top,
  width,
  height,
  above,
  block,
  facing,
  onRotate,
  onConfirm,
  onCancel,
}: PlacementGhostProps) {
  const blocked = block !== 'none'
  const reason = block === 'none' ? '' : BLOCK_LABEL[block]

  return (
    <div
      className={blocked ? 'placement-ghost is-blocked' : 'placement-ghost'}
      style={{ left, top, width, height }}
      data-placement-block={block}
      data-facing={facing ?? ''}
      role="group"
      aria-label={facing ? `${plan.name} 고스트, ${FACING_LABEL[facing]}` : `${plan.name} 고스트`}
    >
      {(plan.id === 'input' || plan.id === 'output') && facing ? (
        <PortMark kind={plan.id} direction={facing} />
      ) : plan.kind === 'chest' ? (
        <ChestMark />
      ) : plan.kind === 'assembler' ? (
        <AssemblerMark />
      ) : (
        <MinerMark />
      )}
      <div
        className={above ? 'placement-actions is-above' : 'placement-actions'}
        data-placement-control=""
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="placement-buttons">
          <button type="button" className="placement-action cancel" aria-label="건설 취소" onClick={onCancel}>
            X
          </button>
          <button
            type="button"
            className="placement-action confirm"
            aria-label={blocked ? `건설 확정, ${reason}` : '건설 확정'}
            aria-describedby={blocked ? 'placement-block-reason' : undefined}
            aria-disabled={blocked}
            onClick={() => {
              if (!blocked) onConfirm()
            }}
          >
            V
          </button>
        </div>
        {onRotate && facing && (
          <button type="button" className="placement-rotate" aria-label={`방향 돌리기, 지금 ${FACING_LABEL[facing]}`} onClick={onRotate}>
            회전
          </button>
        )}
        {blocked && (
          <p id="placement-block-reason" className="placement-hint">
            {reason}
          </p>
        )}
      </div>
    </div>
  )
}
