import { useCallback, useState } from 'react'
import { BottomNavigator } from './components/BottomNavigator'
import { GameScreen } from './components/GameScreen'
import { Hud } from './components/Hud'
import { StoragePopup } from './components/StoragePopup'
import type { MenuTab } from './game/menus'
import { COMMAND_CENTER_STORAGE } from './game/storage'

export default function App() {
  const [menu, setMenu] = useState<MenuTab>('build')
  const [storageOpen, setStorageOpen] = useState(false)
  const closeStorage = useCallback(() => setStorageOpen(false), [])

  return (
    <div className="stage">
      <div className="phone">
        <Hud />
        <GameScreen onOpenCommandCenter={() => setStorageOpen(true)} />
        <BottomNavigator tab={menu} onTabChange={setMenu} />
        {storageOpen && (
          <StoragePopup storage={COMMAND_CENTER_STORAGE} onClose={closeStorage} />
        )}
      </div>
    </div>
  )
}
