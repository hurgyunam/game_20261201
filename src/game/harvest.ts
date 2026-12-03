import { nearestItemStorage, placeStash } from './demolish'
import { WOOD_PER_TREE } from './items'
import { addItem } from './storage'
import type { StartedGame } from './start'

export interface HarvestOutcome {
  state: StartedGame
  /** 이번에 넣은 나무. 그루가 아니면 0. */
  gained: number
}

/**
 * 나무 한 그루를 벤다. 그루는 사라지고 나무 5를 얻는다.
 * 칸 중심에서 반경 5칸 안의 가장 가까운 보관함에 넣고, 없으면 그 칸에 임시 보관함을 만든다.
 */
export function harvestTree(state: StartedGame, x: number, y: number): HarvestOutcome {
  const { world } = state
  if (x < 0 || y < 0 || x >= world.size || y >= world.size) return { state, gained: 0 }
  const index = y * world.size + x
  const tile = world.tiles[index]
  if (!tile?.tree || tile.structureId) return { state, gained: 0 }

  const tiles = world.tiles.slice()
  tiles[index] = { ...tile, tree: false }
  const cleared = { ...world, tiles }
  const receiver = nearestItemStorage(cleared, state.storages, x + 0.5, y + 0.5)
  const storage = receiver ? state.storages[receiver.id] : undefined

  if (receiver && storage) {
    return {
      state: {
        ...state,
        world: cleared,
        storages: {
          ...state.storages,
          [receiver.id]: addItem(storage, 'wood', WOOD_PER_TREE),
        },
      },
      gained: WOOD_PER_TREE,
    }
  }

  const placed = placeStash(cleared, x, y, [{ id: 'wood', count: WOOD_PER_TREE }])
  return {
    state: {
      ...state,
      world: placed.world,
      storages: { ...state.storages, [placed.storage.id]: placed.storage },
    },
    gained: WOOD_PER_TREE,
  }
}
