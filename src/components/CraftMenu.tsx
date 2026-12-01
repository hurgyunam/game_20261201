import { menuCost, RECIPES, type Recipe } from '../game/craft'
import { CRAFT_ENTRIES, type MenuIconName } from '../game/menus'
import { canAfford, type Storage } from '../game/storage'
import { MenuIcon } from './MenuIcon'

interface CraftMenuProps {
  storage: Storage | null
  onCraft: (recipe: Recipe) => void
}

export function CraftMenu({ storage, onCraft }: CraftMenuProps) {
  return (
    <div className="craft-menu">
      <p className="craft-source">
        {storage ? `${storage.name}에서 조합` : '보관함을 선택한 뒤 조합할 수 있습니다.'}
      </p>
      <ul className="menu-grid" aria-label="조합 목록">
        {RECIPES.map((recipe) => {
          const entry = craftEntry(recipe.id)
          const ready = Boolean(storage && canAfford(storage, menuCost(recipe)))
          const yieldCount = recipe.output.reduce((sum, item) => sum + item.count, 0)
          const title = yieldCount > 1 ? `${entry.name} ${yieldCount}` : entry.name
          return (
            <li key={recipe.id}>
              <button
                type="button"
                className="menu-card"
                disabled={!ready}
                aria-label={ready ? `${title} 조합` : `${title}, ${storage ? '재료 부족' : '보관함 미선택'}`}
                onClick={() => onCraft(recipe)}
              >
                <MenuIcon name={entry.icon} />
                <span>{title}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function craftEntry(id: string): { name: string; icon: MenuIconName } {
  const entry = CRAFT_ENTRIES.find((item) => item.id === id)
  if (!entry) throw new Error(`조합 표시가 없습니다: ${id}`)
  return entry
}
