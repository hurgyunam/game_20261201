import { useCallback, useState } from 'react'
import { BottomNavigator } from './components/BottomNavigator'
import { GameScreen } from './components/GameScreen'
import { Hud } from './components/Hud'
import { StoragePopup } from './components/StoragePopup'
import type { MenuTab } from './game/menus'
import { COMMAND_CENTER_STORAGE } from './game/storage'
import { createWorld, initialCamera } from './game/world'

export default function App() {
  const [world] = useState(createWorld)
  const [camera, setCamera] = useState(() => initialCamera(world))
  const [menu, setMenu] = useState<MenuTab>('build')
  const [storageOpen, setStorageOpen] = useState(false)
  const closeStorage = useCallback(() => setStorageOpen(false), [])

  return (
    <div className="stage">
      <div className="phone">
        <Hud />
        <GameScreen
          world={world}
          camera={camera}
          onCameraChange={setCamera}
          onOpenCommandCenter={() => setStorageOpen(true)}
        />
        <BottomNavigator tab={menu} onTabChange={setMenu} world={world} camera={camera} />
        {storageOpen && (
          <StoragePopup storage={COMMAND_CENTER_STORAGE} onClose={closeStorage} />
        )}
      </div>
    </div>
  )
}
