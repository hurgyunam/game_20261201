import { isLocalHost, orderResearch, researchDepth, type ResearchDef } from '../game/research'

interface ResearchMenuProps {
  points: number
  catalog: ResearchDef[]
  completed: string[]
  onComplete: (id: string) => void
  onOpenAdmin: () => void
}

export function ResearchMenu({ points, catalog, completed, onComplete, onOpenAdmin }: ResearchMenuProps) {
  const done = new Set(completed)
  const ordered = orderResearch(catalog)

  return (
    <div className="research-menu">
      <p className="craft-source">연구 포인트 {points}</p>
      {isLocalHost() && (
        <button type="button" className="research-admin-link" onClick={onOpenAdmin}>
          연구 항목 편집
        </button>
      )}
      {ordered.length === 0 ? (
        <p className="craft-source">등록된 연구가 없습니다.</p>
      ) : (
        <ul className="research-list" aria-label="연구 목록">
          {ordered.map((item) => {
            const finished = done.has(item.id)
            const open = item.requires.every((id) => done.has(id))
            const affordable = points >= item.cost
            const missing = item.requires
              .filter((id) => !done.has(id))
              .map((id) => catalog.find((entry) => entry.id === id)?.name ?? id)
            const status = finished
              ? '완료'
              : !open
                ? `선행: ${missing.join(', ')}`
                : affordable
                  ? `${item.cost} 포인트`
                  : `${item.cost} 포인트 부족`
            const ready = open && !finished && affordable
            return (
              <li key={item.id} style={{ marginLeft: researchDepth(catalog, item.id) * 12 }}>
                <button
                  type="button"
                  className={finished ? 'research-row is-done' : 'research-row'}
                  disabled={!ready}
                  aria-label={
                    finished ? `${item.name}, 완료` : ready ? `${item.name}, ${item.cost} 포인트로 연구` : `${item.name}, ${status}`
                  }
                  onClick={() => onComplete(item.id)}
                >
                  <span>{item.name}</span>
                  <span>{status}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
