import { useCallback, useState } from 'react'
import { BottomNavigator } from './components/BottomNavigator'
import { GameScreen } from './components/GameScreen'
import { Hud } from './components/Hud'
import { StoragePopup } from './components/StoragePopup'
import type { MenuTab } from './game/menus'
import { startGame } from './game/start'
import { initialCamera } from './game/world'

export default function App() {
  const [started] = useState(startGame)
  const [camera, setCamera] = useState(() => initialCamera(started.world))
  const [menu, setMenu] = useState<MenuTab>('build')
  const [openStorageId, setOpenStorageId] = useState<string | null>(null)
  const closeStorage = useCallback(() => setOpenStorageId(null), [])
  const openStorage = openStorageId ? started.storages[openStorageId] : undefined

  return (
    <div className="stage">
      <div className="phone">
        <Hud />
        <GameScreen
          world={started.world}
          camera={camera}
          onCameraChange={setCamera}
          onOpenStorage={setOpenStorageId}
        />
        <BottomNavigator tab={menu} onTabChange={setMenu} world={started.world} camera={camera} />
        {openStorage && <StoragePopup storage={openStorage} onClose={closeStorage} />}
      </div>
    </div>
  )
}
