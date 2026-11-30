import { AlertTriangle, ChevronRight, Network } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { ThanhVien } from '../../types/family'
import { compareSiblings, parentIds, type FamilyGraph } from '../../utils/genealogy'
import { ancestorChain, chiColor, describeMember, formatYears, isFilterActive, matchesFilter, type TreeFilter } from './treeModel'
import { useReducedMotion } from './useMediaQuery'

interface BranchViewProps {
  graph: FamilyGraph
  collapsed: ReadonlySet<number>
  chiColors: ReadonlyMap<string, string>
  filter: TreeFilter
  selectedId: number | null
  warnings: ReadonlyMap<number, string[]>
  onOpen: (id: number) => void
  onToggle: (id: number) => void
}

/** Số cấp thụt lề nhìn thấy; sâu hơn thì chuyển sang "Xem nhánh này". */
const MAX_VISIBLE_DEPTH = 4

/** Vợ/chồng của người này nhãn theo giới tính của người vợ/chồng, không đoán khi không rõ. */
function spouseLine(graph: FamilyGraph, id: number): string | null {
  const spouses = (graph.spouses.get(id) ?? []).map((s) => graph.byId.get(s)).filter((s): s is ThanhVien => !!s)
  if (spouses.length === 0) return null
  const label = spouses.every((s) => s.gioi_tinh === 'FEMALE') ? 'Vợ' : spouses.every((s) => s.gioi_tinh === 'MALE') ? 'Chồng' : 'Vợ/chồng'
  return `${label}: ${spouses.map((s) => s.ho_ten).join('; ')}`
}

/** Danh sách thụt lề theo quan hệ cha mẹ–con (role="tree") — phương án chính cho mobile và trình đọc màn hình. */
export function BranchView({ graph, collapsed, chiColors, filter, selectedId, warnings, onOpen, onToggle }: BranchViewProps) {
  const reducedMotion = useReducedMotion()
  const [rootId, setRootId] = useState<number | null>(null)
  const [activeId, setActiveId] = useState<number | null>(null)
  const treeRef = useRef<HTMLUListElement>(null)

  // Người có cha/mẹ trong cây là một dòng; người chỉ nối vào cây qua vợ/chồng nằm dưới tên vợ/chồng đó.
  const { rows, kidsOf } = useMemo(() => {
    const order = new Map(graph.ordered.map((m, i) => [m.id, i]))
    const hasParents = (id: number) => parentIds(graph, id).length > 0
    const isRow = (id: number): boolean =>
      hasParents(id) ||
      !(graph.spouses.get(id) ?? []).some((s) => hasParents(s) || (!hasParents(s) && order.get(s)! < order.get(id)!))
    const attached = (id: number) => (graph.spouses.get(id) ?? []).filter((s) => !isRow(s))
    const kidsOf = (id: number): number[] => {
      const all = new Set([id, ...attached(id)].flatMap((p) => graph.children.get(p) ?? []))
      return [...all].sort((a, b) => compareSiblings(graph.byId.get(a)!, graph.byId.get(b)!))
    }
    return { rows: graph.ordered.filter((m) => isRow(m.id)).map((m) => m.id), kidsOf }
  }, [graph])

  const roots = rootId === null ? rows.filter((id) => parentIds(graph, id).length === 0) : [rootId]
  const filterActive = isFilterActive(filter)

  // Cuộn tới người được chọn (vd. chọn từ kết quả tìm kiếm).
  useEffect(() => {
    if (selectedId === null) return
    treeRef.current
      ?.querySelector(`[data-person-id="${selectedId}"]`)
      ?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })
  }, [selectedId, reducedMotion])

  // Chọn người nằm ngoài nhánh đang xem sâu thì quay về toàn bộ cây.
  const [prevSelected, setPrevSelected] = useState(selectedId)
  if (selectedId !== prevSelected) {
    setPrevSelected(selectedId)
    if (rootId !== null && selectedId !== null && selectedId !== rootId && !ancestorChain(graph, selectedId).includes(rootId)) setRootId(null)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="treeitem"]')]
    const current = (e.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')
    if (!current) return
    const i = items.indexOf(current)
    const id = Number(current.dataset.personId)
    if (e.key === 'ArrowDown') items[i + 1]?.focus()
    else if (e.key === 'ArrowUp') items[i - 1]?.focus()
    else if (e.key === 'ArrowRight' && current.getAttribute('aria-expanded') === 'false') onToggle(id)
    else if (e.key === 'ArrowLeft' && current.getAttribute('aria-expanded') === 'true') onToggle(id)
    else if (e.key === 'Enter' && e.target === current) onOpen(id)
    else if (e.key === ' ' && e.target === current && kidsOf(id).length > 0) onToggle(id)
    else return
    e.preventDefault()
  }

  const tabbableId = activeId ?? selectedId ?? roots[0] ?? null

  const renderRow = (id: number, depth: number) => {
    const m = graph.byId.get(id)!
    const kids = kidsOf(id)
    const expanded = kids.length > 0 && !collapsed.has(id)
    const drill = kids.length > 0 && depth >= MAX_VISIBLE_DEPTH - 1
    const selected = id === selectedId
    const years = formatYears(m)
    const spouse = spouseLine(graph, id)
    return (
      <li
        key={id}
        role="treeitem"
        aria-level={depth + 1}
        aria-selected={selected}
        aria-expanded={kids.length > 0 && !drill ? expanded : undefined}
        data-person-id={id}
        tabIndex={id === tabbableId ? 0 : -1}
        onFocus={(e) => e.target === e.currentTarget && setActiveId(id)}
        className="outline-none"
      >
        <div
          className={`flex items-stretch rounded-lg [li:focus-visible>&]:ring-2 [li:focus-visible>&]:ring-ring ${selected ? 'bg-primary-soft' : ''} ${
            filterActive && !matchesFilter(m, filter) ? 'opacity-40' : ''
          }`}
        >
          {kids.length > 0 && !drill ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onToggle(id)}
              aria-label={`${expanded ? 'Thu gọn' : 'Mở rộng'} nhánh của ${m.ho_ten}`}
              className="inline-flex w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted"
            >
              <ChevronRight className={`size-5 transition-transform duration-150 ${expanded ? 'rotate-90' : ''}`} aria-hidden="true" />
            </button>
          ) : (
            <span aria-hidden="true" className="w-11 shrink-0" />
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onOpen(id)}
            className="relative min-h-12 min-w-0 flex-1 cursor-pointer rounded-lg py-2 pr-2 pl-3 text-left"
          >
            <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full" style={{ backgroundColor: chiColor(chiColors, m.chi) }} />
            <span className={`block text-base font-medium ${selected ? 'text-primary' : ''}`}>
              {m.ho_ten}
              {warnings.get(id) && (
                <AlertTriangle
                  role="img"
                  aria-label={`Cảnh báo dữ liệu: ${warnings.get(id)!.join('; ')}`}
                  className="ml-1.5 inline size-4 align-text-bottom text-warning"
                />
              )}
            </span>
            <span className="block text-sm text-fg-muted tabular-nums">
              {describeMember(m)}
              {years && ` · ${years}`}
            </span>
            {spouse && <span className="block text-sm text-fg-muted">{spouse}</span>}
          </button>
          {drill && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setRootId(id)}
              className="my-1 mr-1 inline-flex min-h-11 shrink-0 cursor-pointer items-center self-center rounded-md border border-border-strong px-3 text-sm font-medium hover:bg-surface-muted"
            >
              Xem nhánh này
            </button>
          )}
        </div>
        {expanded && !drill && (
          <ul role="group" className="ml-5 border-l border-border pl-1">
            {kids.map((k) => renderRow(k, depth + 1))}
          </ul>
        )}
      </li>
    )
  }

  const chain = rootId === null ? [] : ancestorChain(graph, rootId)

  return (
    <div className="h-full overflow-y-auto overscroll-contain px-2 py-3">
      {rootId !== null && (
        <nav aria-label="Đường dẫn tổ tiên" className="mb-2 px-2">
          <button
            type="button"
            onClick={() => setRootId(null)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[15px] font-medium text-primary hover:bg-primary-soft"
          >
            <Network className="size-4" aria-hidden="true" />
            Toàn bộ cây
          </button>
          <ol className="flex flex-wrap items-center gap-x-1 text-sm text-fg-muted">
            {chain.map((a) => (
              <li key={a} className="flex items-center gap-1">
                <button type="button" onClick={() => setRootId(a)} className="min-h-8 cursor-pointer underline-offset-2 hover:underline">
                  {graph.byId.get(a)!.ho_ten}
                </button>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </li>
            ))}
            <li className="font-medium text-fg">{graph.byId.get(rootId)!.ho_ten}</li>
          </ol>
        </nav>
      )}
      <ul ref={treeRef} role="tree" aria-label="Cây gia phả theo nhánh" onKeyDown={onKeyDown}>
        {roots.map((id) => renderRow(id, 0))}
      </ul>
    </div>
  )
}
