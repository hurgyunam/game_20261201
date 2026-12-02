import { RECIPES, type Recipe, type RecipeAmount } from './craft'
import { ITEM_ORDER, type ItemId } from './items'
import { addItem, canConstructNear, type Storage } from './storage'
import type { Structure, World } from './world'

/** 재료가 모인 뒤 조합에 걸리는 시간. */
export const ASSEMBLE_MS = 3000

export interface AssemblerState {
  id: string
  /** 지금 기다리는 조합. 없으면 재료를 받지 않는다. */
  recipeId: ItemId | null
  /** 이번 조합분에 들어온 재료. 조합이 시작되면 빠진다. */
  incoming: Partial<Record<ItemId, number>>
  /** 조합이 끝나기까지 남은 시간. null이면 만드는 중이 아니다. */
  craftMs: number | null
  /** 밖으로 향하는 컨베이어가 아직 받지 않은 결과. */
  outgoing: Partial<Record<ItemId, number>>
}

export function emptyAssembler(id: string): AssemblerState {
  return { id, recipeId: null, incoming: {}, craftMs: null, outgoing: {} }
}

export function recipeById(id: ItemId | null): Recipe | null {
  if (!id) return null
  return RECIPES.find((recipe) => recipe.id === id) ?? null
}

/** 레시피에 모자란 만큼만 받는다. 만드는 중에도 다음 조합분은 받을 수 있다. */
export function insertIncoming(
  state: AssemblerState,
  itemId: ItemId,
  count: number,
): { state: AssemblerState; accepted: number } {
  const accepted = Math.min(count, incomingRoom(state, itemId))
  if (accepted <= 0) return { state, accepted: 0 }
  return {
    accepted,
    state: { ...state, incoming: addCounts(state.incoming, [{ id: itemId, count: accepted }]) },
  }
}

export function takeOutgoing(
  state: AssemblerState,
  itemId: ItemId,
  count: number,
): { state: AssemblerState; taken: number } {
  const taken = Math.min(count, state.outgoing[itemId] ?? 0)
  if (taken <= 0) return { state, taken: 0 }
  return { state: { ...state, outgoing: subtractCounts(state.outgoing, [{ id: itemId, count: taken }]) }, taken }
}

/** 남은 시간이 0이 되면 결과를 내보낼 칸으로 옮긴다. */
export function advanceAssembler(state: AssemblerState, elapsedMs: number): AssemblerState {
  if (state.craftMs === null) return state
  const left = state.craftMs - elapsedMs
  if (left > 0) return { ...state, craftMs: left }
  const recipe = recipeById(state.recipeId)
  if (!recipe) return { ...state, craftMs: null }
  return {
    ...state,
    craftMs: null,
    outgoing: addCounts(state.outgoing, recipe.output),
  }
}

/** 이전 결과가 모두 나간 뒤에만 다음 조합을 시작한다. */
export function tryStartCraft(state: AssemblerState): AssemblerState {
  if (!state.recipeId || state.craftMs !== null || hasCounts(state.outgoing)) return state
  const recipe = recipeById(state.recipeId)
  if (!recipe || !incomingCovers(state.incoming, recipe.cost)) return state
  return {
    ...state,
    incoming: subtractCounts(state.incoming, recipe.cost),
    craftMs: ASSEMBLE_MS,
  }
}

export interface RecipeSelection {
  storages: Record<string, Storage>
  assemblers: Record<string, AssemblerState>
  /** 들어온 재료를 둘 상자가 반경 안에 없어 선택을 바꾸지 못했다. */
  blocked: boolean
}

/**
 * 다른 아이템을 고르면 이미 들어온 재료와, 만들던 조합의 재료를
 * 조합기 중심에서 반경 5칸 안의 가장 가까운 나무상자로 옮긴다.
 * 내보내는 중인 결과는 그대로 둔다.
 */
export function selectAssemblerRecipe(
  world: World,
  storages: Record<string, Storage>,
  assemblers: Record<string, AssemblerState>,
  assemblerId: string,
  recipeId: ItemId,
): RecipeSelection {
  const structure = world.structures.find((item) => item.id === assemblerId && item.kind === 'assembler')
  const machine = assemblers[assemblerId] ?? (structure ? emptyAssembler(assemblerId) : null)
  if (!structure || !machine || machine.recipeId === recipeId) {
    return { storages, assemblers, blocked: false }
  }

  const refund = heldMaterials(machine)
  const nextMachine: AssemblerState = { ...machine, recipeId, incoming: {}, craftMs: null }
  if (!hasCounts(refund)) {
    return {
      storages,
      assemblers: { ...assemblers, [assemblerId]: nextMachine },
      blocked: false,
    }
  }

  const chest = nearestChest(world, storages, structure)
  const storage = chest ? storages[chest.id] : undefined
  if (!chest || !storage) return { storages, assemblers, blocked: true }

  let nextStorage = storage
  for (const item of countList(refund)) nextStorage = addItem(nextStorage, item.id, item.count)
  return {
    storages: { ...storages, [chest.id]: nextStorage },
    assemblers: { ...assemblers, [assemblerId]: nextMachine },
    blocked: false,
  }
}

export function countList(counts: Partial<Record<ItemId, number>>): RecipeAmount[] {
  const items: RecipeAmount[] = []
  for (const id of ITEM_ORDER) {
    const count = counts[id] ?? 0
    if (count > 0) items.push({ id, count })
  }
  return items
}

function incomingRoom(state: AssemblerState, itemId: ItemId) {
  const recipe = recipeById(state.recipeId)
  if (!recipe) return 0
  const need = recipe.cost.find((item) => item.id === itemId)?.count ?? 0
  return Math.max(0, need - (state.incoming[itemId] ?? 0))
}

function heldMaterials(state: AssemblerState): Partial<Record<ItemId, number>> {
  if (state.craftMs === null) return state.incoming
  const recipe = recipeById(state.recipeId)
  if (!recipe) return state.incoming
  return addCounts(state.incoming, recipe.cost)
}

function nearestChest(world: World, storages: Record<string, Storage>, assembler: Structure) {
  const ax = assembler.x + assembler.w / 2
  const ay = assembler.y + assembler.h / 2
  let best: { structure: Structure; dist: number } | null = null

  for (const structure of world.structures) {
    if (structure.kind !== 'chest' || !storages[structure.id]) continue
    const dx = ax - (structure.x + structure.w / 2)
    const dy = ay - (structure.y + structure.h / 2)
    if (!canConstructNear(dx, dy)) continue
    const dist = dx * dx + dy * dy
    const closer =
      !best ||
      dist < best.dist ||
      (dist === best.dist &&
        (structure.y < best.structure.y || (structure.y === best.structure.y && structure.x < best.structure.x)))
    if (closer) best = { structure, dist }
  }

  return best?.structure ?? null
}

function incomingCovers(counts: Partial<Record<ItemId, number>>, cost: RecipeAmount[]) {
  return cost.every((item) => (counts[item.id] ?? 0) >= item.count)
}

function hasCounts(counts: Partial<Record<ItemId, number>>) {
  return countList(counts).length > 0
}

function addCounts(counts: Partial<Record<ItemId, number>>, items: RecipeAmount[]) {
  const next = { ...counts }
  for (const item of items) {
    if (item.count <= 0) continue
    next[item.id] = (next[item.id] ?? 0) + item.count
  }
  return next
}

function subtractCounts(counts: Partial<Record<ItemId, number>>, items: RecipeAmount[]) {
  const next = { ...counts }
  for (const item of items) {
    const left = (next[item.id] ?? 0) - item.count
    if (left > 0) next[item.id] = left
    else delete next[item.id]
  }
  return next
}
