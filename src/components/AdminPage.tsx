import { useState } from 'react'
import {
  findResearchCycle,
  loadResearch,
  researchCost,
  saveResearch,
  type ResearchDef,
} from '../game/research'

interface AdminPageProps {
  onClose: () => void
}

export function AdminPage({ onClose }: AdminPageProps) {
  const [items, setItems] = useState(loadResearch)
  const [draftName, setDraftName] = useState('')
  const [draftCost, setDraftCost] = useState('')
  const [error, setError] = useState<string | null>(null)

  function persist(next: ResearchDef[]) {
    const named = next.map((item) => ({ ...item, name: item.name.trim() }))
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
    const cost = researchCost(raw)
    if (cost === null) {
      setError('비용은 0 이상의 정수로 적으세요.')
      return
    }
    persist(items.map((item) => (item.id === id ? { ...item, cost } : item)))
  }

  function rename(id: string, name: string) {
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
      <p className="admin-note">이름, 연구 포인트 비용, 선행 연구를 고칩니다. 이 목록이 게임의 연구 메뉴에 나타납니다.</p>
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
      {items.length === 0 ? (
        <p className="admin-note">등록된 연구가 없습니다.</p>
      ) : (
        <ul className="admin-list">
          {items.map((item) => (
            <li key={item.id} className="admin-item">
              <div className="admin-item-head">
                <label>
                  이름
                  <input value={item.name} onChange={(event) => rename(item.id, event.target.value)} />
                </label>
                <label className="admin-cost">
                  비용
                  <input
                    inputMode="numeric"
                    value={item.cost}
                    onChange={(event) => setCost(item.id, event.target.value)}
                  />
                </label>
              </div>
              <fieldset>
                <legend>선행 연구</legend>
                {items.filter((other) => other.id !== item.id).length === 0 ? (
                  <p>다른 연구가 없습니다.</p>
                ) : (
                  items
                    .filter((other) => other.id !== item.id)
                    .map((other) => (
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
              <button type="button" className="admin-delete" onClick={() => remove(item.id)}>
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
