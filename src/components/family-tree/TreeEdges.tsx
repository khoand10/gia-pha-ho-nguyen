import type { Edge, EdgeProps } from '@xyflow/react'

export type EdgeState = 'normal' | 'highlight' | 'dim'
export type SpouseFlowEdge = Edge<{ state: EdgeState }, 'spouse'>

/** Vợ chồng: hai đường ngang song song (nét đôi) màu đồng. */
export function SpouseEdge({ sourceX, sourceY, targetX, targetY, data }: EdgeProps<SpouseFlowEdge>) {
  const state = data?.state ?? 'normal'
  return (
    <path
      d={`M${sourceX},${sourceY - 2}L${targetX},${targetY - 2}M${sourceX},${sourceY + 2}L${targetX},${targetY + 2}`}
      fill="none"
      strokeLinecap="round"
      strokeWidth={state === 'highlight' ? 2 : 1.5}
      stroke={state === 'highlight' ? 'var(--color-primary)' : 'var(--color-accent-line)'}
      opacity={state === 'dim' ? 0.2 : 1}
    />
  )
}
