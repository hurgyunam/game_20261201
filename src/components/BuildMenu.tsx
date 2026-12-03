import type { BuildTool } from '../game/build'
import { BUILD_ENTRIES } from '../game/menus'
import { MenuIcon } from './MenuIcon'

interface BuildMenuProps {
  selected: BuildTool | null
  onSelect: (tool: BuildTool) => void
}

export function BuildMenu({ selected, onSelect }: BuildMenuProps) {
  return (
    <ul className="menu-grid" aria-label="건설 목록">
      {BUILD_ENTRIES.map((entry) => {
        const tool =
          entry.id === 'miner' ||
          entry.id === 'chest' ||
          entry.id === 'conveyor' ||
          entry.id === 'assembler' ||
          entry.id === 'lab' ||
          entry.id === 'input' ||
          entry.id === 'output'
            ? entry.id
            : null
        const active = tool !== null && selected === tool
        return (
          <li key={entry.id}>
            <button
              type="button"
              className={active ? 'menu-card is-selected' : 'menu-card'}
              aria-pressed={tool ? active : undefined}
              onClick={tool ? () => onSelect(tool) : undefined}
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
