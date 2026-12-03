import { useState } from 'react'
import {
  BATTERY_RESEARCH,
  findResearchCycle,
  loadResearch,
  researchCost,
  saveResearch,
  withBuiltInResearch,
  type ResearchDef,
} from '../game/research'

interface AdminPageProps {
  onClose: () => void
}

export function AdminPage({ onClose }: AdminPageProps) {
  const [items, setItems] = useState(() => loadResearch().filter((item) => item.id !== BATTERY_RESEARCH.id))
  const [draftName, setDraftName] = useState('')
  const [draftCost, setDraftCost] = useState('')
  const [error, setError] = useState<string | null>(null)

  function persist(next: ResearchDef[]) {
    const named = next
      .filter((item) => item.id !== BATTERY_RESEARCH.id)
      .map((item) => ({ ...item, name: item.name.trim() }))
    if (named.some((item) => item.name.length === 0)) {
      setError('이름을 입력하세요.')
      return false
    }
    const cycle = findResearchCycle(named)
    if (cycle) {
      setError(`${cycle} 연구가 선행 순환에 들어 있어 저장할 수 없습니다.`)
      return false
    }
    if (named.some((item) => !Number.isInteger(item.cost) || item.cost < 0)) {
      setError('비용은 0 이상의 정수로 적으세요.')
      return false
    }
    saveResearch(named)
    setItems(named)
    setError(null)
    return true
  }

  function addResearch() {
    const name = draftName.trim()
    const cost = researchCost(draftCost)
    if (!name) {
      setError('이름을 입력하세요.')
      return
    }
    if (cost === null) {
      setError('비용은 0 이상의 정수로 적으세요.')
      return
    }
    const next = [...items, { id: `research-${crypto.randomUUID()}`, name, cost, requires: [] }]
    if (persist(next)) {
      setDraftName('')
      setDraftCost('')
    }
  }

  function setCost(id: string, raw: string) {
    if (id === BATTERY_RESEARCH.id) return
    const cost = researchCost(raw)
    if (cost === null) {
      setError('비용은 0 이상의 정수로 적으세요.')
      return
    }
    persist(items.map((item) => (item.id === id ? { ...item, cost } : item)))
  }

  function rename(id: string, name: string) {
    if (id === BATTERY_RESEARCH.id) return
    const next = items.map((item) => (item.id === id ? { ...item, name } : item))
    setItems(next)
    if (next.some((item) => item.name.trim().length === 0)) {
      setError('이름을 입력하세요.')
      return
    }
    const named = next.map((item) => ({ ...item, name: item.name.trim() }))
    const cycle = findResearchCycle(named)
    if (cycle) {
      setError(`${cycle} 연구가 선행 순환에 들어 있어 저장할 수 없습니다.`)
      return
    }
    saveResearch(named)
    setError(null)
  }

  function toggleRequire(id: string, reqId: string) {
    if (id === BATTERY_RESEARCH.id) return
    const next = items.map((item) => {
      if (item.id !== id) return item
      const requires = item.requires.includes(reqId)
        ? item.requires.filter((req) => req !== reqId)
        : [...item.requires, reqId]
      return { ...item, requires }
    })
    const cycle = findResearchCycle(next)
    if (cycle) {
      setError(`${cycle} 연구가 선행 순환에 들어 있어 고를 수 없습니다.`)
      return
    }
    persist(next)
  }

  function remove(id: string) {
    if (id === BATTERY_RESEARCH.id) return
    const used = items.filter((item) => item.requires.includes(id))
    if (used.length > 0) {
      setError(`${used.map((item) => item.name).join(', ')}의 선행 연구라 지울 수 없습니다.`)
      return
    }
    persist(items.filter((item) => item.id !== id))
  }

  return (
    <main className="admin-page">
      <header className="admin-bar">
        <h1>연구 항목</h1>
        <button type="button" onClick={onClose}>
          게임으로
        </button>
      </header>
      <p className="admin-note">
        이름, 연구 포인트 비용, 선행 연구를 고칩니다. 배터리 연구는 코드에 고정되어 있고, 나머지 목록이 게임의 연구 메뉴에 함께 나타납니다.
      </p>
      <form
        className="admin-add"
        onSubmit={(event) => {
          event.preventDefault()
          addResearch()
        }}
      >
        <label>
          새 연구
          <input
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            placeholder="연구 이름"
          />
        </label>
        <label className="admin-cost">
          비용
          <input
            inputMode="numeric"
            value={draftCost}
            onChange={(event) => setDraftCost(event.target.value)}
            placeholder="0"
          />
        </label>
        <button type="submit">추가</button>
      </form>
      {error && <p className="admin-error">{error}</p>}
      <ul className="admin-list">
        {withBuiltInResearch(items).map((item) => {
          const fixed = item.id === BATTERY_RESEARCH.id
          const others = withBuiltInResearch(items).filter((other) => other.id !== item.id)
          return (
            <li key={item.id} className="admin-item">
              <div className="admin-item-head">
                <label>
                  이름
                  <input
                    value={item.name}
                    readOnly={fixed}
                    onChange={(event) => rename(item.id, event.target.value)}
                  />
                </label>
                <label className="admin-cost">
                  비용
                  <input
                    inputMode="numeric"
                    value={item.cost}
                    readOnly={fixed}
                    onChange={(event) => setCost(item.id, event.target.value)}
                  />
                </label>
              </div>
              <fieldset disabled={fixed}>
                <legend>선행 연구</legend>
                {others.length === 0 ? (
                  <p>다른 연구가 없습니다.</p>
                ) : (
                  others.map((other) => (
                    <label key={other.id} className="admin-check">
                      <input
                        type="checkbox"
                        checked={item.requires.includes(other.id)}
                        onChange={() => toggleRequire(item.id, other.id)}
                      />
                      {other.name || '이름 없음'}
                    </label>
                  ))
                )}
              </fieldset>
              {fixed ? (
                <p className="admin-note">코드에 고정된 연구입니다. 마치면 배터리를 건설할 수 있습니다.</p>
              ) : (
                <button type="button" className="admin-delete" onClick={() => remove(item.id)}>
                  삭제
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </main>
  )
}
