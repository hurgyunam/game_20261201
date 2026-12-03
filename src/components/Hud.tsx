export function Hud({ researchPoints }: { researchPoints: number }) {
  return (
    <header className="hud">
      <p className="hud-title">기지</p>
      <p className="hud-points">연구 포인트 {researchPoints}</p>
    </header>
  )
}
