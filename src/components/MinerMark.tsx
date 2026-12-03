export function MinerMark({ powered = false }: { powered?: boolean }) {
  return (
    <svg className={powered ? 'mark mark-miner is-powered' : 'mark mark-miner'} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="8" fill="#4e5963" />
      <rect x="10" y="10" width="44" height="44" rx="4" fill="#8d98a3" />
      <rect x="10" y="10" width="44" height="8" rx="2" fill="#d7dee6" />
      <circle cx="32" cy="36" r="12" fill="#2c3338" />
      <circle cx="32" cy="36" r="5" fill={powered ? '#7ec8e3' : '#f2b544'} />
      <circle cx="16" cy="28" r="3" fill="#e7eef3" />
      <circle cx="48" cy="28" r="3" fill="#e7eef3" />
      <circle cx="16" cy="48" r="3" fill="#e7eef3" />
      <circle cx="48" cy="48" r="3" fill="#e7eef3" />
    </svg>
  )
}
