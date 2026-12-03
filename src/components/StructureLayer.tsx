import type { World } from '../game/world'
import { AssemblerMark } from './AssemblerMark'
import { LabMark } from './LabMark'
import { MinerMark } from './MinerMark'

interface StructureLayerProps {
  world: World
  originX: number
  originY: number
  columns: number
  rows: number
}

export function StructureLayer({ world, originX, originY, columns, rows }: StructureLayerProps) {
  if (columns <= 0 || rows <= 0) return null

  const visible = world.structures.filter((structure) => {
    if (structure.kind !== 'miner' && structure.kind !== 'assembler' && structure.kind !== 'lab') return false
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
      ) : (
        <MinerMark />
      )}
    </div>
  ))
}
