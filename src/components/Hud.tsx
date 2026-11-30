const RESOURCES = [
  { id: 'stone', name: '돌', color: '#9aa3ad' },
  { id: 'coal', name: '석탄', color: '#3a4148' },
  { id: 'iron', name: '철', color: '#d7c3b4' },
  { id: 'copper', name: '구리', color: '#d4894e' },
  { id: 'wood', name: '나무', color: '#c4a574' },
] as const

export function Hud() {
  return (
    <header className="hud">
      <p className="hud-title">기지</p>
      <ul className="hud-resources" aria-label="보유 자원">
        {RESOURCES.map((resource) => (
          <li key={resource.id} className="resource-chip">
            <span className="resource-swatch" style={{ background: resource.color }} />
            <span>{resource.name}</span>
            <span className="resource-count">–</span>
          </li>
        ))}
      </ul>
    </header>
  )
}
