import { CRAFT_ENTRIES } from '../game/menus'
import { MenuIcon } from './MenuIcon'

export function CraftMenu() {
  return (
    <ul className="menu-grid" aria-label="조합 목록">
      {CRAFT_ENTRIES.map((entry) => (
        <li key={entry.id}>
          <button type="button" className="menu-card">
            <MenuIcon name={entry.icon} />
            <span>{entry.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
