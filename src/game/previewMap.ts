export type Terrain = 'grass' | 'dirt' | 'rock'

/** 월드 모델이 생기기 전까지 게임 화면과 지도가 같이 쓰는 지형. */
export function previewTerrain(x: number, y: number): Terrain {
  const n = (x * 3 + y * 5) % 11
  if (n === 0) return 'rock'
  if (n < 3) return 'dirt'
  return 'grass'
}
