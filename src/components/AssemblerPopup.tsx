import { useEffect, useRef } from 'react'
import { countList, recipeById, type AssemblerState } from '../game/assembler'
import { RECIPES, type Recipe } from '../game/craft'
import { ITEM_LABEL } from '../game/items'
import { CRAFT_ENTRIES, type MenuIconName } from '../game/menus'
import { MenuIcon } from './MenuIcon'

interface AssemblerPopupProps {
  machine: AssemblerState
  alert: string | null
  onSelect: (recipe: Recipe) => void
  onClose: () => void
}

export function AssemblerPopup({ machine, alert, onSelect, onClose }: AssemblerPopupProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const recipe = recipeById(machine.recipeId)
  const outgoing = countList(machine.outgoing)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="popup-layer">
      <button type="button" className="popup-backdrop" aria-label="조합기 닫기" onClick={onClose} />
      <div className="popup assembler-popup" role="dialog" aria-modal="true" aria-labelledby="assembler-popup-title">
        <div className="popup-header">
          <h2 id="assembler-popup-title">조합기</h2>
          <button ref={closeRef} type="button" className="popup-close" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="popup-body">
          <p className="popup-note">{statusText(machine)}</p>
          {recipe && (
            <ul className="storage-list" aria-label="필요한 재료">
              {recipe.cost.map((item) => (
                <li key={item.id} className="storage-row">
                  <span>{ITEM_LABEL[item.id]}</span>
                  <span className="storage-count">
                    {machine.incoming[item.id] ?? 0}/{item.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {outgoing.length > 0 && (
            <p className="popup-note">
              내보내는 중 · {outgoing.map((item) => `${ITEM_LABEL[item.id]} ${item.count}`).join(', ')}
            </p>
          )}
          {alert && <p className="assembler-alert">{alert}</p>}
          <ul className="menu-grid assembler-grid" aria-label="조합기 목록">
            {RECIPES.map((entry) => {
              const view = craftEntry(entry.id)
              const yieldCount = entry.output.reduce((sum, item) => sum + item.count, 0)
              const title = yieldCount > 1 ? `${view.name} ${yieldCount}` : view.name
              const selected = machine.recipeId === entry.id
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={selected ? 'menu-card is-selected' : 'menu-card'}
                    aria-pressed={selected}
                    aria-label={selected ? `${title} 선택됨` : `${title} 선택`}
                    onClick={() => onSelect(entry)}
                  >
                    <MenuIcon name={view.icon} />
                    <span>{title}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

function statusText(machine: AssemblerState) {
  if (!machine.recipeId) return '만들 아이템을 고르세요.'
  if (machine.craftMs !== null) return `조합 중 · ${Math.ceil(machine.craftMs / 1000)}초`
  if (countList(machine.outgoing).length > 0) return '결과를 컨베이어로 보내는 중'
  const recipe = recipeById(machine.recipeId)
  if (recipe && recipe.cost.every((item) => (machine.incoming[item.id] ?? 0) >= item.count)) return '재료가 모였습니다.'
  return '재료를 기다리는 중'
}

function craftEntry(id: string): { name: string; icon: MenuIconName } {
  const entry = CRAFT_ENTRIES.find((item) => item.id === id)
  if (!entry) throw new Error(`조합 표시가 없습니다: ${id}`)
  return entry
}
