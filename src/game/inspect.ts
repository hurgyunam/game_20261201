import { DEPOSIT_ITEM, ITEM_LABEL, WOOD_PER_TREE } from './items'
import { CONSTRUCTION_RADIUS } from './storage'
import type { DepositKind, World } from './world'

export interface GroundNote {
  title: string
  body: string
}

const DEPOSIT_DETAIL: Record<DepositKind, string> = {
  stone: '돌 바닥에 깔린 돌. 채굴기로 캔다.',
  coal: '돌 바닥에 깔린 석탄. 채굴기로 캔다.',
  iron: '돌 바닥에 깔린 철광석. 채굴기로 캔다.',
  copper: '돌 바닥에 깔린 구리광석. 채굴기로 캔다.',
  limestone: '돌 바닥에 깔린 석회석. 채굴기로 캔다.',
}

export function treeNote(): GroundNote {
  return {
    title: ITEM_LABEL.wood,
    body: `한 번에 그루가 사라지고 ${ITEM_LABEL.wood} ${WOOD_PER_TREE}를 얻는다. 반경 ${CONSTRUCTION_RADIUS}칸 안의 가장 가까운 보관함으로 들어가고, 없으면 그 자리에 임시 보관함이 생긴다.`,
  }
}

/** 나무나 바닥 매장이 있는 칸의 설명. 빈 칸이면 null. */
export function describeGround(world: World, x: number, y: number): GroundNote | null {
  if (x < 0 || y < 0 || x >= world.size || y >= world.size) return null
  const tile = world.tiles[y * world.size + x]
  if (!tile) return null
  if (tile.tree) return treeNote()
  const deposit = tile.deposit
  if (!deposit || deposit.amount <= 0) return null
  return {
    title: ITEM_LABEL[DEPOSIT_ITEM[deposit.kind]],
    body: `${DEPOSIT_DETAIL[deposit.kind]} 이 칸에 ${deposit.amount} 남았다.`,
  }
}
