import type { DepositKind } from './world'

/** 보관함·건설·조합이 같은 항목 id를 쓴다. */
export type ItemId =
  | 'stone'
  | 'coal'
  | 'iron-ore'
  | 'copper-ore'
  | 'limestone'
  | 'wood'
  | 'iron-plate'
  | 'copper-plate'
  | 'gear'
  | 'iron-rod'
  | 'steel'
  | 'science-pack'
  | 'furnace'
  | 'miner'
  | 'powered-miner'
  | 'conveyor'
  | 'pipe'
  | 'power-line'
  | 'chest'

export const ITEM_LABEL: Record<ItemId, string> = {
  stone: '돌',
  coal: '석탄',
  'iron-ore': '철광석',
  'copper-ore': '구리광석',
  limestone: '석회석',
  wood: '나무',
  'iron-plate': '철판',
  'copper-plate': '구리판',
  gear: '톱니바퀴',
  'iron-rod': '철봉',
  steel: '강철',
  'science-pack': '기초 연구 표본',
  furnace: '화로',
  miner: '재래식 채굴기',
  'powered-miner': '채굴기',
  conveyor: '나무 컨베이어',
  pipe: '수도관',
  'power-line': '동력선',
  chest: '나무상자',
}

/** 보관함 팝업에 쌓는 순서. 캔 자원 다음 지급 물자. */
export const ITEM_ORDER: ItemId[] = [
  'stone',
  'coal',
  'iron-ore',
  'copper-ore',
  'limestone',
  'wood',
  'iron-plate',
  'copper-plate',
  'gear',
  'iron-rod',
  'steel',
  'science-pack',
  'furnace',
  'miner',
  'powered-miner',
  'conveyor',
  'pipe',
  'power-line',
  'chest',
]

/** 바닥 매장이 아이템으로 나올 때의 id. */
export const DEPOSIT_ITEM: Record<DepositKind, ItemId> = {
  stone: 'stone',
  coal: 'coal',
  iron: 'iron-ore',
  copper: 'copper-ore',
  limestone: 'limestone',
}

/** 시작 시 거점 주변 매장·나무에서 거두는 양. */
export const STARTER_HARVEST = 10

/** 나무 한 그루를 베었을 때의 나무. 시작 채취는 이 단위로 그루를 없앤다. */
export const WOOD_PER_TREE = 5

/** 커맨드 센터에 처음부터 들어 있는 물자. 캔 자원과 더해지며, 다른 저장소에는 넣지 않는다. */
export const STARTER_SUPPLIES: Array<{ id: ItemId; count: number }> = [
  { id: 'iron-plate', count: 20 },
  { id: 'copper-plate', count: 10 },
  { id: 'furnace', count: 6 },
  { id: 'miner', count: 4 },
  { id: 'conveyor', count: 200 },
  { id: 'chest', count: 10 },
]
