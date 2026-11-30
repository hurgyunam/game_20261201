import { useState } from 'react'
import { BottomNavigator } from './components/BottomNavigator'
import { GameScreen } from './components/GameScreen'
import { Hud } from './components/Hud'
import type { MenuTab } from './game/menus'

export default function App() {
  const [menu, setMenu] = useState<MenuTab>('build')

  return (
    <div className="stage">
      <div className="phone">
        <Hud />
        <GameScreen />
        <BottomNavigator tab={menu} onTabChange={setMenu} />
      </div>
    </div>
  )
}
