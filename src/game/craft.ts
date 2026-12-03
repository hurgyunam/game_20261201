import type { ItemId } from './items'
import { spend, stacksFrom, type Storage } from './storage'

export interface RecipeAmount {
  id: ItemId
  count: number
}

export interface Recipe {
  id: ItemId
  /** 조합기 기준 재료. 메뉴 조합은 이 수량의 2배를 쓴다. */
  cost: RecipeAmount[]
  /** 한 번 조합해 지급하는 양. 메뉴 패널티는 이 양을 줄이지 않는다. */
  output: RecipeAmount[]
}

/** 메뉴에서 직접 조합할 때 재료에 곱하는 수. 결과는 그대로다. */
export const MENU_CRAFT_MULTIPLIER = 2

/**
 * 조합기 기준 레시피.
 * 철판·구리판은 석탄 1과 광석 8로 판 8개를 만든다.
 */
export const RECIPES: Recipe[] = [
  {
    id: 'iron-plate',
    cost: [
      { id: 'coal', count: 1 },
      { id: 'iron-ore', count: 8 },
    ],
    output: [{ id: 'iron-plate', count: 8 }],
  },
  {
    id: 'copper-plate',
    cost: [
      { id: 'coal', count: 1 },
      { id: 'copper-ore', count: 8 },
    ],
    output: [{ id: 'copper-plate', count: 8 }],
  },
  {
    id: 'gear',
    cost: [{ id: 'iron-plate', count: 1 }],
    output: [{ id: 'gear', count: 1 }],
  },
  {
    id: 'iron-rod',
    cost: [{ id: 'iron-plate', count: 1 }],
    output: [{ id: 'iron-rod', count: 1 }],
  },
  {
    id: 'steel',
    cost: [
      { id: 'iron-plate', count: 8 },
      { id: 'coal', count: 1 },
    ],
    output: [{ id: 'steel', count: 8 }],
  },
  {
    id: 'science-pack',
    cost: [
      { id: 'iron-plate', count: 1 },
      { id: 'copper-plate', count: 1 },
    ],
    output: [{ id: 'science-pack', count: 1 }],
  },
  {
    id: 'furnace',
    cost: [{ id: 'stone', count: 8 }],
    output: [{ id: 'furnace', count: 1 }],
  },
  {
    id: 'miner',
    cost: [
      { id: 'iron-plate', count: 5 },
      { id: 'copper-plate', count: 2 },
    ],
    output: [{ id: 'miner', count: 1 }],
  },
  {
    id: 'powered-miner',
    cost: [
      { id: 'iron-plate', count: 8 },
      { id: 'gear', count: 4 },
      { id: 'copper-plate', count: 4 },
    ],
    output: [{ id: 'powered-miner', count: 1 }],
  },
  {
    id: 'conveyor',
    cost: [{ id: 'wood', count: 1 }],
    output: [{ id: 'conveyor', count: 1 }],
  },
  {
    id: 'pipe',
    cost: [{ id: 'iron-plate', count: 1 }],
    output: [{ id: 'pipe', count: 1 }],
  },
  {
    id: 'power-line',
    cost: [{ id: 'gear', count: 1 }],
    output: [{ id: 'power-line', count: 1 }],
  },
  {
    id: 'chest',
    cost: [{ id: 'wood', count: 4 }],
    output: [{ id: 'chest', count: 1 }],
  },
]

export function menuCost(recipe: Recipe): RecipeAmount[] {
  return recipe.cost.map((item) => ({
    id: item.id,
    count: item.count * MENU_CRAFT_MULTIPLIER,
  }))
}

/** 선택한 보관함에서 메뉴 재료를 빼고 결과를 같은 곳에 넣는다. 부족하면 null. */
export function craft(storage: Storage, recipe: Recipe): Storage | null {
  const spent = spend(storage, menuCost(recipe))
  if (!spent) return null

  const counts: Partial<Record<ItemId, number>> = {}
  for (const stack of spent.stacks) counts[stack.id] = stack.count
  for (const item of recipe.output) counts[item.id] = (counts[item.id] ?? 0) + item.count
  return { ...spent, stacks: stacksFrom(counts) }
}
