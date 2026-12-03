export const MENU_TABS = [
  { id: 'build', label: '건설' },
  { id: 'craft', label: '조합' },
  { id: 'map', label: '지도' },
  { id: 'research', label: '연구' },
] as const

export type MenuTab = (typeof MENU_TABS)[number]['id']

export type MenuIconName =
  | 'miner'
  | 'powered-miner'
  | 'furnace'
  | 'conveyor'
  | 'pipe'
  | 'power-line'
  | 'chest'
  | 'assembler'
  | 'lab'
  | 'water-wheel'
  | 'pump'
  | 'steam-generator'
  | 'battery'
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
  { id: 'miner', name: '재래식 채굴기', icon: 'miner' },
  { id: 'powered-miner', name: '채굴기', icon: 'powered-miner' },
  { id: 'furnace', name: '화로', icon: 'furnace' },
  { id: 'conveyor', name: '컨베이어', icon: 'conveyor' },
  { id: 'pipe', name: '수도관', icon: 'pipe' },
  { id: 'power-line', name: '동력선', icon: 'power-line' },
  { id: 'chest', name: '나무상자', icon: 'chest' },
  { id: 'assembler', name: '조합기', icon: 'assembler' },
  { id: 'lab', name: '연구소', icon: 'lab' },
  { id: 'water-wheel', name: '물레방아', icon: 'water-wheel' },
  { id: 'pump', name: '물 펌프', icon: 'pump' },
  { id: 'steam-generator', name: '증기 발전기', icon: 'steam-generator' },
  { id: 'battery', name: '배터리', icon: 'battery' },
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
  { id: 'miner', name: '재래식 채굴기', icon: 'miner' },
  { id: 'powered-miner', name: '채굴기', icon: 'powered-miner' },
  { id: 'conveyor', name: '컨베이어', icon: 'conveyor' },
  { id: 'pipe', name: '수도관', icon: 'pipe' },
  { id: 'power-line', name: '동력선', icon: 'power-line' },
  { id: 'chest', name: '나무상자', icon: 'chest' },
]
