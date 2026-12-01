import { BLOCK_LABEL, type BuildingPlan, type PlacementBlock } from '../game/build'
import { ChestMark } from './TileFace'
import { MinerMark } from './MinerMark'

interface PlacementGhostProps {
  plan: BuildingPlan
  left: number
  top: number
  width: number
  height: number
  above: boolean
  block: PlacementBlock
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
      role="group"
      aria-label={`${plan.name} 고스트`}
    >
      {plan.kind === 'chest' ? <ChestMark /> : <MinerMark />}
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
        {blocked && (
          <p id="placement-block-reason" className="placement-hint">
            {reason}
          </p>
        )}
      </div>
    </div>
  )
}
