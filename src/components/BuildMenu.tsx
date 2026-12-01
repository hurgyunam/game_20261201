import { BUILD_ENTRIES } from '../game/menus'
import { MenuIcon } from './MenuIcon'

interface BuildMenuProps {
  placingMiner: boolean
  onSelectMiner: () => void
}

export function BuildMenu({ placingMiner, onSelectMiner }: BuildMenuProps) {
  return (
    <ul className="menu-grid" aria-label="건설 목록">
      {BUILD_ENTRIES.map((entry) => {
        const miner = entry.id === 'miner'
        return (
          <li key={entry.id}>
            <button
              type="button"
              className={miner && placingMiner ? 'menu-card is-selected' : 'menu-card'}
              aria-pressed={miner ? placingMiner : undefined}
              onClick={miner ? onSelectMiner : undefined}
            >
              <MenuIcon name={entry.icon} />
              <span>{entry.name}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
