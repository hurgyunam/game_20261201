/** 한 화면에 보이는 맵 칸 수. 실제 월드는 더 크고, 이 격자만 보여 준다. */
export const VIEWPORT_TILES = 7

/** 지도 메뉴에 한 번에 보여 주는 주변 칸 수. */
export const MAP_OVERVIEW_TILES = 21

/** 미리보기 월드에서 7×7 화면이 시작하는 칸. */
export const VIEWPORT_ORIGIN = (MAP_OVERVIEW_TILES - VIEWPORT_TILES) / 2

/** 데스크톱에서도 모바일 세로 화면 폭을 넘지 않게 하는 폰 프레임. */
export const PHONE_MAX_WIDTH_PX = 430
