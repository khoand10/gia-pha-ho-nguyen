import { Handle, Position, useViewportStore, type Node, type NodeProps } from '@xyflow/react'
import { AlertTriangle, ChevronDown, CircleHelp, Mars, Venus } from 'lucide-react'
import type { ThanhVien } from '../../types/family'
import { NODE_HEIGHT, NODE_WIDTH } from '../../utils/treeLayout'
import { formatYears, genderLabel, initialOf } from './treeModel'

export interface PersonNodeData extends Record<string, unknown> {
  member: ThanhVien
  chiColor: string
  childCount: number
  /** Số người đang bị ẩn khi thu gọn (0 nếu đang mở). */
  hiddenCount: number
  collapsed: boolean
  selected: boolean
  dimmed: boolean
  matched: boolean
  tabbable: boolean
  /** Nội dung các cảnh báo dữ liệu liên quan tới người này. */
  warnings: string[]
  onOpen: (id: number) => void
  onToggle: (id: number) => void
}

export type PersonFlowNode = Node<PersonNodeData, 'person'>

const GenderIcon = ({ gender }: { gender: ThanhVien['gioi_tinh'] }) => {
  const Icon = gender === 'MALE' ? Mars : gender === 'FEMALE' ? Venus : CircleHelp
  return <Icon role="img" aria-label={genderLabel(gender)} className="size-3.5 shrink-0 text-fg-muted" strokeWidth={1.75} />
}

// Tay cầm chỉ để React Flow tính điểm nối cạnh; ẩn hoàn toàn.
const handleStyle = { opacity: 0, width: 1, height: 1, minWidth: 0, minHeight: 0, border: 0, pointerEvents: 'none' } as const

export function PersonNode({ data }: NodeProps<PersonFlowNode>) {
  const { member: m, chiColor, childCount, hiddenCount, collapsed, selected, dimmed, matched, tabbable } = data
  // Zoom nhỏ: ẩn avatar và dòng chi cho gọn.
  const compact = useViewportStore((s) => s.transform[2] < 0.6)
  const years = formatYears(m)

  const border = selected
    ? 'border-primary bg-primary-soft ring-1 ring-primary'
    : matched
      ? 'border-accent-line ring-1 ring-accent-line bg-surface'
      : 'border-border bg-surface hover:border-border-strong hover:shadow-sm'

  return (
    <div
      className={`pointer-events-auto relative transition-opacity duration-150 ${dimmed ? 'opacity-30' : ''}`}
      style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
    >
      {collapsed && (
        <>
          <div aria-hidden="true" className="absolute inset-0 translate-y-[3px] rounded-lg border border-border bg-surface" />
          <div aria-hidden="true" className="absolute inset-0 translate-y-[6px] rounded-lg border border-border bg-surface" />
        </>
      )}
      <button
        type="button"
        data-person-id={m.id}
        tabIndex={tabbable ? 0 : -1}
        aria-current={selected ? 'true' : undefined}
        onClick={() => data.onOpen(m.id)}
        onKeyDown={(e) => {
          // Space thu gọn/mở rộng nhánh (Enter vẫn mở hồ sơ).
          if (e.key === ' ') {
            e.preventDefault()
            if (childCount > 0) data.onToggle(m.id)
          }
        }}
        onKeyUp={(e) => e.key === ' ' && e.preventDefault()}
        title={m.ho_ten}
        className={`relative flex h-full w-full cursor-pointer items-center gap-2 overflow-hidden rounded-lg border py-2 pr-7 pl-4 text-left shadow-xs transition-[box-shadow,border-color] duration-150 ${border}`}
      >
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: chiColor }} />
        {!compact && (
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-muted font-semibold text-fg-muted"
          >
            {initialOf(m.ho_ten)}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className={`line-clamp-2 text-[15px] leading-tight font-semibold ${selected ? 'text-primary' : 'text-fg'}`}>
            {m.ho_ten}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-fg-muted tabular-nums">
            {years && <span className="shrink-0">{years}</span>}
            {m.chi && !compact && (
              <span className="flex min-w-0 items-center gap-1">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: chiColor }} />
                <span className="truncate">{m.chi}</span>
              </span>
            )}
          </span>
        </span>
        <span className="absolute top-2 right-2">
          <GenderIcon gender={m.gioi_tinh} />
        </span>
      </button>

      {data.warnings.length > 0 && (
        <span
          role="img"
          aria-label={`Có ${data.warnings.length} cảnh báo dữ liệu: ${data.warnings.join('; ')}`}
          title={data.warnings.join('\n')}
          className="absolute -top-2 -right-2 z-10 flex size-5 items-center justify-center rounded-full border border-warning bg-surface text-warning"
        >
          <AlertTriangle className="size-3" aria-hidden="true" />
        </span>
      )}

      {matched && !selected && (
        <span className="pointer-events-none absolute -top-2 left-3 rounded-sm border border-accent-line bg-surface px-1 text-[11px] leading-4 font-medium text-accent-text">
          Khớp
        </span>
      )}

      {childCount > 0 && (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => data.onToggle(m.id)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Mở rộng nhánh của ${m.ho_ten}, ${hiddenCount} người đang ẩn` : `Thu gọn nhánh của ${m.ho_ten}, ${childCount} con`}
          className="absolute -bottom-3 left-1/2 z-10 inline-flex h-6 min-w-9 -translate-x-1/2 cursor-pointer items-center justify-center gap-0.5 rounded-full border border-border-strong bg-surface px-2 text-xs font-medium text-fg tabular-nums shadow-xs transition-colors duration-150 before:absolute before:-inset-2 before:content-[''] hover:bg-surface-muted"
        >
          {collapsed ? (
            `+${hiddenCount}`
          ) : (
            <>
              <ChevronDown className="size-3" aria-hidden="true" />
              {childCount}
            </>
          )}
        </button>
      )}

      <Handle id="t" type="target" position={Position.Top} isConnectable={false} style={handleStyle} />
      <Handle id="b" type="source" position={Position.Bottom} isConnectable={false} style={handleStyle} />
      <Handle id="l" type="target" position={Position.Left} isConnectable={false} style={handleStyle} />
      <Handle id="r" type="source" position={Position.Right} isConnectable={false} style={handleStyle} />
    </div>
  )
}

/** Điểm nối giữa hai vợ chồng: cạnh xuống con xuất phát từ đây. */
export function UnionNode() {
  return (
    <div className="size-2 rounded-full bg-accent-line">
      <Handle id="b" type="source" position={Position.Bottom} isConnectable={false} style={handleStyle} />
    </div>
  )
}
