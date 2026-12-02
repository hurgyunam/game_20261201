/** 한 화면에 보이는 맵 칸 수. 실제 월드는 더 크고, 이 격자만 보여 준다. */
export const VIEWPORT_TILES = 7

/** 지도 메뉴를 가장 확대했을 때 현재 시점 주변에 보여 주는 칸 수. */
export const MAP_OVERVIEW_TILES = 21

/** 지도 메뉴 확대 단계. 앞이 가장 가깝고, 마지막 64는 월드 전체다. */
export const MAP_ZOOM_SPANS = [MAP_OVERVIEW_TILES, 42, 64] as const

/** 데스크톱에서도 모바일 세로 화면 폭을 넘지 않게 하는 폰 프레임. */
export const PHONE_MAX_WIDTH_PX = 430
