/** 건설이 가능한 거리(칸). 필요한 자원이 있는 저장소 중심에서 이 원 밖이면 건설 자체가 되지 않는다. */
export const CONSTRUCTION_RADIUS = 5

export interface StorageStack {
  id: string
  name: string
  count: number
}

export interface Storage {
  id: string
  name: string
  stacks: StorageStack[]
}

export const COMMAND_CENTER_STORAGE: Storage = {
  id: 'command-center',
  name: '커맨드 센터',
  stacks: [],
}

export function canConstructNear(
  dx: number,
  dy: number,
  radius = CONSTRUCTION_RADIUS,
): boolean {
  return dx * dx + dy * dy <= radius * radius
}
