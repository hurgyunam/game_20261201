interface HudProps {
  researchPoints: number
  onSave: () => void
  onSettings: () => void
}

export function Hud({ researchPoints, onSave, onSettings }: HudProps) {
  return (
    <header className="hud">
      <p className="hud-title">기지</p>
      <div className="hud-side">
        <button type="button" className="hud-button" onClick={onSave}>
          저장
        </button>
        <button type="button" className="hud-button" onClick={onSettings}>
          설정
        </button>
        <p className="hud-points">연구 포인트 {researchPoints}</p>
      </div>
    </header>
  )
}
