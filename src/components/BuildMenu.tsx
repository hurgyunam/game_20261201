import { BUILD_ENTRIES } from '../game/menus'
import { MenuIcon } from './MenuIcon'

export function BuildMenu() {
  return (
    <ul className="menu-grid" aria-label="건설 목록">
      {BUILD_ENTRIES.map((entry) => (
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
