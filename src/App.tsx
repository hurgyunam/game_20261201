import { useEffect, useState } from 'react'
import { BottomNavigator } from './components/BottomNavigator'
import { GameScreen } from './components/GameScreen'
import { Hud } from './components/Hud'
import { StoragePopup } from './components/StoragePopup'
import {
  CHEST_PLAN,
  MINER_PLAN,
  clampPlacement,
  commitConveyorLine,
  commitPlacement,
  suggestPlacement,
  type BuildTool,
  type BuildingPlan,
  type Placement,
} from './game/build'
import { craft, type Recipe } from './game/craft'
import { MINING_MS, stepLogistics } from './game/logistics'
import type { MenuTab } from './game/menus'
import { startGame } from './game/start'
import { initialCamera, type Direction } from './game/world'

const STRUCTURE_PLANS = {
  miner: MINER_PLAN,
  chest: CHEST_PLAN,
} satisfies Record<Exclude<BuildTool, 'conveyor'>, BuildingPlan>

export default function App() {
  const [game, setGame] = useState(startGame)
  const [camera, setCamera] = useState(() => initialCamera(game.world))
  const [menu, setMenu] = useState<MenuTab>('build')
  const [openStorageId, setOpenStorageId] = useState<string | null>(null)
  const [selectedStorageId, setSelectedStorageId] = useState<string | null>(null)
  const [buildTool, setBuildTool] = useState<BuildTool | null>(null)
  const [placement, setPlacement] = useState<Placement | null>(null)
  const openStorage = openStorageId ? game.storages[openStorageId] : undefined
  const craftStorage = selectedStorageId ? (game.storages[selectedStorageId] ?? null) : null
  const plan = buildTool && buildTool !== 'conveyor' ? STRUCTURE_PLANS[buildTool] : null

  useEffect(() => {
    const timer = window.setInterval(() => {
      setGame((current) => stepLogistics(current))
    }, MINING_MS)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!buildTool) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setBuildTool(null)
      setPlacement(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [buildTool])

  function openStorageBox(storageId: string) {
    setSelectedStorageId(storageId)
    setOpenStorageId(storageId)
  }

  function craftRecipe(recipe: Recipe) {
    setGame((current) => {
      if (!selectedStorageId) return current
      const storage = current.storages[selectedStorageId]
      if (!storage) return current
      const next = craft(storage, recipe)
      if (!next) return current
      return { ...current, storages: { ...current.storages, [selectedStorageId]: next } }
    })
  }

  function selectBuild(tool: BuildTool) {
    setOpenStorageId(null)
    if (buildTool === tool) {
      setBuildTool(null)
      setPlacement(null)
      return
    }
    setBuildTool(tool)
    if (tool === 'conveyor') {
      setPlacement(null)
      return
    }
    const nextPlan = STRUCTURE_PLANS[tool]
    setPlacement(suggestPlacement(game.world, camera, nextPlan, game.storages))
  }

  function movePlacement(x: number, y: number) {
    if (!plan) return
    setPlacement((current) =>
      current ? clampPlacement(x, y, game.world.size, plan.w, plan.h) : current,
    )
  }

  function confirmPlacement() {
    if (!plan || !placement) return
    const currentPlan = plan
    const currentPlacement = placement
    setGame((current) => commitPlacement(current.world, current.storages, currentPlan, currentPlacement) ?? current)
    setBuildTool(null)
    setPlacement(null)
  }

  function placeConveyors(tiles: Placement[], dir: Direction) {
    setGame((current) => commitConveyorLine(current.world, current.storages, tiles, dir) ?? current)
  }

  return (
    <div className="stage">
      <div className="phone">
        <Hud />
        <GameScreen
          world={game.world}
          storages={game.storages}
          camera={camera}
          plan={plan}
          placement={placement}
          conveyor={buildTool === 'conveyor'}
          onCameraChange={setCamera}
          onOpenStorage={openStorageBox}
          onMovePlacement={movePlacement}
          onConfirmPlacement={confirmPlacement}
          onCancelPlacement={() => {
            setBuildTool(null)
            setPlacement(null)
          }}
          onPlaceConveyors={placeConveyors}
        />
        <BottomNavigator
          tab={menu}
          onTabChange={setMenu}
          world={game.world}
          camera={camera}
          buildTool={buildTool}
          onSelectBuild={selectBuild}
          craftStorage={craftStorage}
          onCraft={craftRecipe}
        />
        {openStorage && <StoragePopup storage={openStorage} onClose={() => setOpenStorageId(null)} />}
      </div>
    </div>
  )
}
