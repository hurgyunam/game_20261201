import { useRef, type KeyboardEvent } from 'react'
import type { BuildTool } from '../game/build'
import { MENU_TABS, type MenuTab } from '../game/menus'
import type { Camera, World } from '../game/world'
import type { Recipe } from '../game/craft'
import type { Storage } from '../game/storage'
import { BuildMenu } from './BuildMenu'
import { CraftMenu } from './CraftMenu'
import { MapMenu } from './MapMenu'

interface BottomNavigatorProps {
  tab: MenuTab
  onTabChange: (tab: MenuTab) => void
  world: World
  camera: Camera
  buildTool: BuildTool | null
  onSelectBuild: (tool: BuildTool) => void
  craftStorage: Storage | null
  onCraft: (recipe: Recipe) => void
}

export function BottomNavigator({
  tab,
  onTabChange,
  world,
  camera,
  buildTool,
  onSelectBuild,
  craftStorage,
  onCraft,
}: BottomNavigatorProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return

    event.preventDefault()
    const current = MENU_TABS.findIndex((item) => item.id === tab)
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const next = (current + direction + MENU_TABS.length) % MENU_TABS.length
    onTabChange(MENU_TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <nav className="bottom-nav" aria-label="하단 메뉴">
      <div
        id="menu-panel"
        className="menu-panel"
        role="tabpanel"
        aria-labelledby={`menu-tab-${tab}`}
      >
        {tab === 'build' && <BuildMenu selected={buildTool} onSelect={onSelectBuild} />}
        {tab === 'craft' && <CraftMenu storage={craftStorage} onCraft={onCraft} />}
        {tab === 'map' && <MapMenu world={world} camera={camera} />}
      </div>
      <div className="tab-bar" role="tablist" onKeyDown={moveTab}>
        {MENU_TABS.map((item, index) => {
          const selected = item.id === tab
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              type="button"
              role="tab"
              id={`menu-tab-${item.id}`}
              className="tab"
              aria-selected={selected}
              aria-controls="menu-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => onTabChange(item.id)}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
