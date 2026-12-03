import type { BatteryState } from '../game/power'
import type { StructureKind, World } from '../game/world'
import { AssemblerMark } from './AssemblerMark'
import { BatteryMark } from './BatteryMark'
import { LabMark } from './LabMark'
import { MinerMark } from './MinerMark'
import { SteamMark } from './TileFace'

function isLayerKind(kind: StructureKind) {
  return (
    kind === 'miner' ||
    kind === 'powered-miner' ||
    kind === 'assembler' ||
    kind === 'lab' ||
    kind === 'steam-generator' ||
    kind === 'battery'
  )
}

interface StructureLayerProps {
  world: World
  originX: number
  originY: number
  columns: number
  rows: number
  batteries?: Record<string, BatteryState>
}

export function StructureLayer({ world, originX, originY, columns, rows, batteries = {} }: StructureLayerProps) {
  if (columns <= 0 || rows <= 0) return null

  const visible = world.structures.filter((structure) => {
    if (!isLayerKind(structure.kind)) return false
    if (structure.x + structure.w <= originX || structure.y + structure.h <= originY) return false
    if (structure.x >= originX + columns || structure.y >= originY + rows) return false
    return true
  })

  return visible.map((structure) => (
    <div
      key={structure.id}
      className={`structure structure-${structure.kind}`}
      data-structure-id={structure.id}
      style={{
        left: `${((structure.x - originX) / columns) * 100}%`,
        top: `${((structure.y - originY) / rows) * 100}%`,
        width: `${(structure.w / columns) * 100}%`,
        height: `${(structure.h / rows) * 100}%`,
      }}
    >
      {structure.kind === 'assembler' ? (
        <AssemblerMark />
      ) : structure.kind === 'lab' ? (
        <LabMark />
      ) : structure.kind === 'steam-generator' ? (
        <SteamMark />
      ) : structure.kind === 'battery' ? (
        <BatteryMark stored={batteries[structure.id]?.stored ?? 0} />
      ) : (
        <MinerMark powered={structure.kind === 'powered-miner'} />
      )}
    </div>
  ))
}
