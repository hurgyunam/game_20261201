export const MENU_TABS = [
  { id: 'build', label: '건설' },
  { id: 'craft', label: '조합' },
  { id: 'map', label: '지도' },
] as const

export type MenuTab = (typeof MENU_TABS)[number]['id']

export type MenuIconName =
  | 'miner'
  | 'furnace'
  | 'conveyor'
  | 'chest'
  | 'iron-plate'
  | 'copper-plate'

export interface MenuEntry {
  id: string
  name: string
  icon: MenuIconName
}

export const BUILD_ENTRIES: MenuEntry[] = [
  { id: 'miner', name: '채굴기', icon: 'miner' },
  { id: 'furnace', name: '화로', icon: 'furnace' },
  { id: 'conveyor', name: '컨베이어', icon: 'conveyor' },
  { id: 'chest', name: '나무상자', icon: 'chest' },
]

export const CRAFT_ENTRIES: MenuEntry[] = [
  { id: 'iron-plate', name: '철판', icon: 'iron-plate' },
  { id: 'copper-plate', name: '구리판', icon: 'copper-plate' },
  { id: 'furnace', name: '화로', icon: 'furnace' },
  { id: 'miner', name: '채굴기', icon: 'miner' },
  { id: 'conveyor', name: '컨베이어', icon: 'conveyor' },
  { id: 'chest', name: '나무상자', icon: 'chest' },
]
