import type { DepositKind, StructureKind, WorldTile } from '../game/world'

interface TileFaceProps {
  tile: WorldTile
  structureKind: StructureKind | null
}

const ORE: Record<DepositKind, { light: string; dark: string }> = {
  stone: { light: '#f4f7f8', dark: '#c5ced6' },
  coal: { light: '#3a4148', dark: '#16191c' },
  iron: { light: '#e07055', dark: '#a33b2c' },
  copper: { light: '#f0b15a', dark: '#c47a32' },
  limestone: { light: '#f3e7a2', dark: '#b7a35a' },
}

export function TileFace({ tile, structureKind }: TileFaceProps) {
  if (!tile.deposit && !tile.tree && !structureKind) return null

  return (
    <>
      {tile.deposit && <Ore kind={tile.deposit.kind} />}
      {tile.tree && <TreeMark />}
      {structureKind === 'command-center' && <CommandCenterMark />}
    </>
  )
}

function Ore({ kind }: { kind: DepositKind }) {
  const { light, dark } = ORE[kind]
  return (
    <svg className="mark mark-ore" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="12" cy="14" r="5.2" fill={dark} />
      <circle cx="20.5" cy="15.5" r="4.4" fill={light} />
      <circle cx="15.5" cy="21" r="4" fill={dark} />
      <circle cx="11.2" cy="12.4" r="1.6" fill="rgba(255,255,255,0.45)" />
    </svg>
  )
}

function TreeMark() {
  return (
    <svg className="mark mark-tree" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="14" r="9" fill="#14562a" />
      <circle cx="12" cy="12" r="5.2" fill="#2f8a46" />
      <circle cx="19" cy="15" r="3.6" fill="#0e3f1e" />
      <rect x="14.4" y="20" width="3.2" height="6" rx="1" fill="#6b4428" />
    </svg>
  )
}

function CommandCenterMark() {
  return (
    <svg className="mark mark-command" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="6" width="24" height="20" rx="2" fill="#5c4318" />
      <rect x="6.5" y="8.5" width="19" height="15" rx="1" fill="#c9a15a" />
      <rect x="13" y="12" width="6" height="8" fill="#f2b544" />
      <rect x="6.5" y="8.5" width="19" height="2.4" fill="#f3d48a" />
    </svg>
  )
}
