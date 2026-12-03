import { isBuildTool, type BuildTool } from '../game/build'
import { BUILD_ENTRIES } from '../game/menus'
import { BATTERY_RESEARCH } from '../game/research'
import { MenuIcon } from './MenuIcon'

interface BuildMenuProps {
  selected: BuildTool | null
  completedResearch: string[]
  onSelect: (tool: BuildTool) => void
}

export function BuildMenu({ selected, completedResearch, onSelect }: BuildMenuProps) {
  const batteryUnlocked = completedResearch.includes(BATTERY_RESEARCH.id)
  const entries = BUILD_ENTRIES.filter((entry) => entry.id !== 'battery' || batteryUnlocked)

  return (
    <ul className="menu-grid" aria-label="건설 목록">
      {entries.map((entry) => {
        const tool = isBuildTool(entry.id) ? entry.id : null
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
