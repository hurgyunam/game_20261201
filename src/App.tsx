import { useEffect, useState } from 'react'
import { BottomNavigator } from './components/BottomNavigator'
import { GameScreen } from './components/GameScreen'
import { Hud } from './components/Hud'
import { StoragePopup } from './components/StoragePopup'
import { MINER_PLAN, clampPlacement, commitPlacement, suggestPlacement, type Placement } from './game/build'
import type { MenuTab } from './game/menus'
import { startGame } from './game/start'
import { initialCamera } from './game/world'

export default function App() {
  const [game, setGame] = useState(startGame)
  const [camera, setCamera] = useState(() => initialCamera(game.world))
  const [menu, setMenu] = useState<MenuTab>('build')
  const [openStorageId, setOpenStorageId] = useState<string | null>(null)
  const [placement, setPlacement] = useState<Placement | null>(null)
  const openStorage = openStorageId ? game.storages[openStorageId] : undefined

  useEffect(() => {
    if (!placement) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setPlacement(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [placement])

  function selectMiner() {
    setOpenStorageId(null)
    setPlacement((current) => current ?? suggestPlacement(game.world, camera, MINER_PLAN, game.storages))
  }

  function movePlacement(x: number, y: number) {
    setPlacement((current) =>
      current ? clampPlacement(x, y, game.world.size, MINER_PLAN.w, MINER_PLAN.h) : current,
    )
  }

  function confirmPlacement() {
    if (!placement) return
    const next = commitPlacement(game.world, game.storages, MINER_PLAN, placement)
    if (!next) return
    setGame(next)
    setPlacement(null)
  }

  return (
    <div className="stage">
      <div className="phone">
        <Hud />
        <GameScreen
          world={game.world}
          storages={game.storages}
          camera={camera}
          placement={placement}
          onCameraChange={setCamera}
          onOpenStorage={setOpenStorageId}
          onMovePlacement={movePlacement}
          onConfirmPlacement={confirmPlacement}
          onCancelPlacement={() => setPlacement(null)}
        />
        <BottomNavigator
          tab={menu}
          onTabChange={setMenu}
          world={game.world}
          camera={camera}
          placingMiner={placement !== null}
          onSelectMiner={selectMiner}
        />
        {openStorage && <StoragePopup storage={openStorage} onClose={() => setOpenStorageId(null)} />}
      </div>
    </div>
  )
}
