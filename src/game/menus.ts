export const MENU_TABS = [
  { id: 'build', label: '건설' },
  { id: 'craft', label: '조합' },
  { id: 'map', label: '지도' },
  { id: 'research', label: '연구' },
] as const

export type MenuTab = (typeof MENU_TABS)[number]['id']

export type MenuIconName =
  | 'miner'
  | 'furnace'
  | 'conveyor'
  | 'chest'
  | 'assembler'
  | 'lab'
  | 'input'
  | 'output'
  | 'iron-plate'
  | 'copper-plate'
  | 'gear'
  | 'iron-rod'
  | 'steel'
  | 'science-pack'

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
  { id: 'assembler', name: '조합기', icon: 'assembler' },
  { id: 'lab', name: '연구소', icon: 'lab' },
  { id: 'input', name: '입력기', icon: 'input' },
  { id: 'output', name: '출력기', icon: 'output' },
]

export const CRAFT_ENTRIES: MenuEntry[] = [
  { id: 'iron-plate', name: '철판', icon: 'iron-plate' },
  { id: 'copper-plate', name: '구리판', icon: 'copper-plate' },
  { id: 'gear', name: '톱니바퀴', icon: 'gear' },
  { id: 'iron-rod', name: '철봉', icon: 'iron-rod' },
  { id: 'steel', name: '강철', icon: 'steel' },
  { id: 'science-pack', name: '기초 연구 표본', icon: 'science-pack' },
  { id: 'furnace', name: '화로', icon: 'furnace' },
  { id: 'miner', name: '채굴기', icon: 'miner' },
  { id: 'conveyor', name: '컨베이어', icon: 'conveyor' },
  { id: 'chest', name: '나무상자', icon: 'chest' },
]
