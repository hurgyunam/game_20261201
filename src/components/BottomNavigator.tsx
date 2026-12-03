import { useRef, type KeyboardEvent } from 'react'
import type { BuildTool } from '../game/build'
import { MENU_TABS, type MenuTab } from '../game/menus'
import type { BatteryState } from '../game/power'
import type { Camera, World } from '../game/world'
import type { Recipe } from '../game/craft'
import type { ResearchDef } from '../game/research'
import type { GroundNote } from '../game/inspect'
import type { Storage } from '../game/storage'
import { BuildMenu } from './BuildMenu'
import { CraftMenu } from './CraftMenu'
import { MapMenu } from './MapMenu'
import { ResearchMenu } from './ResearchMenu'

interface BottomNavigatorProps {
  tab: MenuTab
  onTabChange: (tab: MenuTab) => void
  world: World
  camera: Camera
  buildTool: BuildTool | null
  onSelectBuild: (tool: BuildTool) => void
  craftStorage: Storage | null
  onCraft: (recipe: Recipe) => void
  researchPoints: number
  catalog: ResearchDef[]
  completedResearch: string[]
  onCompleteResearch: (id: string) => void
  onOpenAdmin: () => void
  batteries: Record<string, BatteryState>
  groundNote: GroundNote | null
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
  researchPoints,
  catalog,
  completedResearch,
  onCompleteResearch,
  onOpenAdmin,
  batteries,
  groundNote,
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
        aria-labelledby={groundNote ? undefined : `menu-tab-${tab}`}
        aria-label={groundNote ? groundNote.title : undefined}
      >
        {groundNote ? (
          <div className="inspect-panel">
            <h2>{groundNote.title}</h2>
            <p>{groundNote.body}</p>
          </div>
        ) : (
          <>
            {tab === 'build' && (
              <BuildMenu selected={buildTool} completedResearch={completedResearch} onSelect={onSelectBuild} />
            )}
            {tab === 'craft' && <CraftMenu storage={craftStorage} onCraft={onCraft} />}
            {tab === 'map' && <MapMenu world={world} camera={camera} batteries={batteries} />}
            {tab === 'research' && (
              <ResearchMenu
                points={researchPoints}
                catalog={catalog}
                completed={completedResearch}
                onComplete={onCompleteResearch}
                onOpenAdmin={onOpenAdmin}
              />
            )}
          </>
        )}
      </div>
      <div className="tab-bar" role="tablist" onKeyDown={moveTab} style={{ gridTemplateColumns: `repeat(${MENU_TABS.length}, minmax(0, 1fr))` }}>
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
