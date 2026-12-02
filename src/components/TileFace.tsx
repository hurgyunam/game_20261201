import type { DepositKind, Direction, PortKind, StructureKind, WorldTile } from '../game/world'

interface TileFaceProps {
  tile: WorldTile
  structureKind: StructureKind | null
  direction?: Direction
  port?: PortKind
  portDir?: Direction
  drawMark?: boolean
}

const ORE: Record<DepositKind, { light: string; dark: string }> = {
  stone: { light: '#f4f7f8', dark: '#c5ced6' },
  coal: { light: '#3a4148', dark: '#16191c' },
  iron: { light: '#e07055', dark: '#a33b2c' },
  copper: { light: '#f0b15a', dark: '#c47a32' },
  limestone: { light: '#f3e7a2', dark: '#b7a35a' },
}

export function TileFace({ tile, structureKind, direction, port, portDir, drawMark = true }: TileFaceProps) {
  const showTree = tile.tree && !structureKind
  if (!tile.deposit && !showTree && !(drawMark && structureKind)) return null

  return (
    <>
      {tile.deposit && <Ore kind={tile.deposit.kind} />}
      {showTree && <TreeMark />}
      {drawMark && structureKind === 'command-center' && <CommandCenterMark />}
      {drawMark && structureKind === 'chest' && <ChestMark />}
      {drawMark && structureKind === 'conveyor' && direction && <ConveyorMark direction={direction} />}
      {drawMark && port && portDir && <PortMark kind={port} direction={portDir} />}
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

export function ChestMark() {
  return (
    <svg className="mark mark-chest" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M5 13h22v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V13z" fill="#8a5424" />
      <path d="M5 13c0-4 4.5-7 11-7s11 3 11 7H5z" fill="#c48645" />
      <rect x="14" y="16" width="4" height="4" rx="0.6" fill="#f2b544" />
    </svg>
  )
}

export function ConveyorMark({ direction }: { direction: Direction }) {
  return (
    <svg className="mark mark-conveyor" data-direction={direction} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="9" width="30" height="14" rx="2" fill="#a78455" />
      <rect x="3" y="12" width="26" height="2.2" fill="#6d5332" />
      <rect x="3" y="17.8" width="26" height="2.2" fill="#6d5332" />
      <path d="M16 6.5 24 16 16 25.5" fill="none" stroke="#f2b544" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  )
}

export function PortMark({ kind, direction }: { kind: PortKind; direction: Direction }) {
  const color = kind === 'input' ? '#7ec8e3' : '#f27a3a'
  return (
    <svg className="mark mark-port" data-direction={direction} data-port={kind} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="8" fill="#10211e" />
      <path d="M11 16h9M16 12l5 4-5 4" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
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
