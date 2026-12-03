import { BATTERY_CAPACITY } from '../game/power'

export function BatteryMark({ stored = 0 }: { stored?: number }) {
  const level = Math.max(0, Math.min(1, stored / BATTERY_CAPACITY))
  const fillHeight = 28 * level

  return (
    <svg className="mark mark-battery" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="18" y="6" width="28" height="8" rx="2" fill="#9bb0c2" />
      <rect x="10" y="12" width="44" height="46" rx="6" fill="#243044" />
      <rect x="16" y="18" width="32" height="34" rx="3" fill="#121820" />
      {fillHeight > 0 && (
        <rect x="18" y={50 - fillHeight} width="28" height={fillHeight} rx="1.5" fill="#7ec8e3" />
      )}
      <path d="M34 26h6l-8 14h6l-12 16 4-12h-6l10-18z" fill="#f2b544" />
    </svg>
  )
}
