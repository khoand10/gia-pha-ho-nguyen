import { useViewportStore } from '@xyflow/react'
import { NODE_HEIGHT, ROW_GAP, ROW_HEIGHT, type TreeLayout } from '../../utils/treeLayout'

type Generations = TreeLayout['generations']

/** Dải nền đời xen kẽ, nằm dưới canvas và đi theo pan/zoom. */
export function GenerationBands({ generations }: { generations: Generations }) {
  const ty = useViewportStore((s) => s.transform[1])
  const zoom = useViewportStore((s) => s.transform[2])
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {generations.map((g, i) =>
        i % 2 === 1 ? (
          <div
            key={g.doi}
            className="absolute inset-x-0 bg-surface-muted/50"
            style={{ top: ty + (g.y - ROW_GAP / 2) * zoom, height: ROW_HEIGHT * zoom }}
          />
        ) : null,
      )}
    </div>
  )
}

/** Nhãn "Đời n" dính mép trái canvas, căn theo hàng node. */
export function GenerationLabels({ generations }: { generations: Generations }) {
  const ty = useViewportStore((s) => s.transform[1])
  const zoom = useViewportStore((s) => s.transform[2])
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 overflow-hidden border-r border-border bg-surface/95">
      {generations.map((g) => (
        <span
          key={g.doi}
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border border-border bg-surface-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap text-fg-muted shadow-xs"
          style={{ top: ty + (g.y + NODE_HEIGHT / 2) * zoom }}
        >
          Đời {g.doi}
        </span>
      ))}
    </div>
  )
}
