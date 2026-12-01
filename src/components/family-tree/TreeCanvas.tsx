import {
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useViewportStore,
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from 'react'
import { descendantIds, type FamilyGraph } from '../../utils/genealogy'
import { matchesName } from '../../utils/search'
import { NODE_HEIGHT, NODE_WIDTH, type TreeLayout } from '../../utils/treeLayout'
import { GenerationBands, GenerationLabels } from './GenerationBands'
import { PersonNode, UnionNode, type PersonFlowNode, type PersonNodeData } from './PersonNode'
import { SpouseEdge, type EdgeState } from './TreeEdges'
import {
  arrowTarget,
  chiColor,
  isFilterActive,
  filterView,
  LABEL_GUTTER,
  matchesFilter,
  topView,
  type ArrowKey,
  type TreeFilter,
} from './treeModel'
import { useMediaQuery, useReducedMotion } from './useMediaQuery'
import { useTheme } from '../../theme/theme'

const sizeOf = (el: HTMLElement | null) => ({ width: el?.clientWidth ?? 1024, height: el?.clientHeight ?? 768 })

const nodeTypes: NodeTypes = { person: PersonNode, union: UnionNode }
const edgeTypes: EdgeTypes = { spouse: SpouseEdge }
// React Flow v13 đổi màu minimap/attribution qua `color-scheme` + light-dark(): ép theo chế độ màu của site (F24),
// không để nó tự theo máy khi người dùng đã chọn Sáng/Tối.
const canvasStyle = (theme: 'light' | 'dark') => ({ '--xy-background-color': 'transparent', colorScheme: theme }) as CSSProperties

export interface FocusRequest {
  id: number
  /** Tăng mỗi lần yêu cầu để cùng một người vẫn có thể được focus lại. */
  n: number
}

interface TreeCanvasProps {
  graph: FamilyGraph
  layout: TreeLayout
  collapsed: ReadonlySet<number>
  chiColors: ReadonlyMap<string, string>
  filter: TreeFilter
  query: string
  selectedId: number | null
  /** Người nằm trên đường dẫn đang làm nổi; null khi chưa chọn ai. */
  highlight: ReadonlySet<number> | null
  focusRequest: FocusRequest | null
  generationCount: number
  /** Cảnh báo dữ liệu theo id thành viên. */
  warnings: ReadonlyMap<number, string[]>
  onOpen: (id: number) => void
  onToggle: (id: number) => void
}

export function TreeCanvas(props: TreeCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  )
}

const buttonClass =
  'inline-flex size-11 cursor-pointer items-center justify-center bg-surface text-fg transition-colors duration-150 hover:bg-surface-muted lg:size-10'
const dividerClass = 'border-t border-border lg:border-t-0 lg:border-l'

// Chừa chỗ quanh cây khi fit view: cột nhãn đời bên trái, cụm nút điều khiển (dọc ở mép phải dưới lg, ngang ở góc dưới trái từ lg).
// Cây hàng trăm người rộng hàng chục nghìn px: cần zoom rất nhỏ thì "xem toàn bộ" mới thấy hết các node.
const MIN_ZOOM = 0.05
const FIT_PAD = 24
const FIT_VERTICAL = 72
const FIT_RIGHT_MOBILE = 68

/** Cụm nút zoom + % hiện tại (bấm để về 100%). Tách riêng để chỉ phần này render lại khi pan/zoom. */
function ZoomControls({ duration, onFit }: { duration: number; onFit: () => void }) {
  const { zoomIn, zoomOut, zoomTo } = useReactFlow()
  const percent = useViewportStore((s) => Math.round(s.transform[2] * 100))
  return (
    <div className="absolute right-3 bottom-8 z-10 flex flex-col overflow-hidden rounded-lg border border-border shadow-sm lg:right-auto lg:bottom-4 lg:left-20 lg:flex-row">
      <button type="button" onClick={() => void zoomIn({ duration })} aria-label="Phóng to" title="Phóng to (+)" className={buttonClass}>
        <Plus className="size-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={() => void zoomOut({ duration })} aria-label="Thu nhỏ" title="Thu nhỏ (−)" className={`${buttonClass} ${dividerClass}`}>
        <Minus className="size-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => void zoomTo(1, { duration })}
        aria-label={`Mức thu phóng ${percent}%. Bấm để về 100%`}
        title="Về 100%"
        className={`${buttonClass} ${dividerClass} text-xs font-medium tabular-nums lg:w-14 lg:text-sm`}
      >
        {percent}%
      </button>
      <button type="button" onClick={onFit} aria-label="Xem toàn bộ cây" title="Xem toàn bộ (0)" className={`${buttonClass} ${dividerClass}`}>
        <Maximize2 className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}

function CanvasInner({
  graph,
  layout,
  collapsed,
  chiColors,
  filter,
  query,
  selectedId,
  highlight,
  focusRequest,
  generationCount,
  warnings,
  onOpen,
  onToggle,
}: TreeCanvasProps) {
  const { setCenter, getZoom, getViewport, setViewport, zoomIn, zoomOut, fitView } = useReactFlow()
  const isDesktop = useMediaQuery('(min-width: 64rem)')
  const { theme } = useTheme()
  const reducedMotion = useReducedMotion()
  const duration = reducedMotion ? 0 : 450
  const [ready, setReady] = useState(false)
  const [activeId, setActiveId] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const handledFocus = useRef(0)
  const lastFilterKey = useRef(`${filter.doi}|${filter.chi}`)
  // Node vừa bấm thu gọn/mở và vị trí cũ của nó trong layout, để giữ nó đứng yên trên màn hình sau khi layout tính lại.
  const pendingToggle = useRef<{ id: number; x: number; y: number; expanding: boolean } | null>(null)

  const positions = useMemo(() => new Map(layout.persons.map((p) => [p.id, p])), [layout])
  const filterActive = isFilterActive(filter)

  const toggle = useCallback(
    (id: number) => {
      const p = positions.get(id)
      if (p) pendingToggle.current = { id, x: p.x, y: p.y, expanding: collapsed.has(id) }
      onToggle(id)
    },
    [positions, collapsed, onToggle],
  )

  // Node duy nhất nằm trong thứ tự Tab (roving tabindex): node đang focus, rồi đang chọn, rồi node đầu tiên.
  const tabbableId =
    activeId !== null && positions.has(activeId) ? activeId : selectedId !== null && positions.has(selectedId) ? selectedId : (layout.persons[0]?.id ?? null)

  const nodes = useMemo(() => {
    const searching = query.trim() !== ''
    const personNodes: Node[] = layout.persons.map((p) => {
      const m = graph.byId.get(p.id)!
      const childCount = graph.children.get(p.id)?.length ?? 0
      const isCollapsed = childCount > 0 && collapsed.has(p.id)
      const data: PersonNodeData = {
        member: m,
        chiColor: chiColor(chiColors, m.chi),
        childCount,
        hiddenCount: isCollapsed ? descendantIds(graph, p.id).size : 0,
        collapsed: isCollapsed,
        selected: p.id === selectedId,
        dimmed: (highlight !== null && !highlight.has(p.id)) || (filterActive && !matchesFilter(m, filter)),
        matched: searching && matchesName(m.ho_ten, query),
        tabbable: p.id === tabbableId,
        warnings: warnings.get(p.id) ?? [],
        onOpen,
        onToggle: toggle,
      }
      return { id: String(p.id), type: 'person', position: { x: p.x, y: p.y }, data } satisfies PersonFlowNode
    })
    const unionNodes: Node[] = layout.unions.map((u) => ({
      id: `u:${u.key}`,
      type: 'union',
      position: { x: u.x - 4, y: u.y - 4 },
      data: {},
      style: { width: 8, height: 8 },
      selectable: false,
      draggable: false,
      focusable: false,
    }))
    return [...unionNodes, ...personNodes]
  }, [layout, graph, collapsed, warnings, chiColors, filter, filterActive, query, selectedId, highlight, tabbableId, onOpen, toggle])

  const edges = useMemo(() => {
    const partners = new Map(layout.unions.map((u) => [u.key, u.partners as number[]]))
    const dimmedPerson = (id: number) => filterActive && !matchesFilter(graph.byId.get(id)!, filter)
    return layout.edges.map((e): Edge => {
      const people = e.kind === 'spouse' ? [e.source, e.target] : e.kind === 'union' ? [...(partners.get(e.fromUnion) ?? []), e.to] : [e.fromPerson, e.to]
      const onPath =
        highlight !== null &&
        (e.kind === 'union' ? highlight.has(e.to) && (partners.get(e.fromUnion) ?? []).some((p) => highlight.has(p)) : people.every((p) => highlight.has(p)))
      const state: EdgeState = onPath
        ? 'highlight'
        : (highlight !== null && !onPath) || people.some(dimmedPerson)
          ? 'dim'
          : 'normal'
      const common = { id: e.id, zIndex: state === 'highlight' ? 1 : 0, selectable: false, focusable: false }
      if (e.kind === 'spouse') {
        return { ...common, type: 'spouse', source: String(e.source), sourceHandle: 'r', target: String(e.target), targetHandle: 'l', data: { state } }
      }
      const style = {
        stroke: state === 'highlight' ? 'var(--color-primary)' : 'var(--color-border-strong)',
        strokeWidth: state === 'highlight' ? 2.5 : 1.5,
        opacity: state === 'highlight' ? 1 : state === 'dim' ? 0.2 : 0.6,
      }
      return {
        ...common,
        type: 'smoothstep',
        pathOptions: { borderRadius: 8 },
        style,
        source: e.kind === 'union' ? `u:${e.fromUnion}` : String(e.fromPerson),
        sourceHandle: 'b',
        target: String(e.to),
        targetHandle: 't',
      } as Edge
    })
  }, [layout, graph, filter, filterActive, highlight])

  // Camera bay tới người được chọn/yêu cầu; đợi tới khi người đó có trong layout (vd. sau khi mở nhánh).
  useEffect(() => {
    if (!ready || !focusRequest || handledFocus.current === focusRequest.n) return
    const p = positions.get(focusRequest.id)
    if (!p) return
    handledFocus.current = focusRequest.n
    void setCenter(p.x + NODE_WIDTH / 2, p.y + NODE_HEIGHT / 2, { zoom: Math.min(Math.max(getZoom(), 0.9), 1.2), duration })
  }, [ready, focusRequest, positions, setCenter, getZoom, duration])

  // Lọc đời/chi: đưa camera về các node khớp (không bao giờ xóa node).
  useEffect(() => {
    const key = `${filter.doi}|${filter.chi}`
    if (!ready || key === lastFilterKey.current) return
    lastFilterKey.current = key
    const matches = layout.persons.filter((p) => matchesFilter(graph.byId.get(p.id)!, filter))
    void setViewport(filterActive ? filterView(matches, sizeOf(containerRef.current)) : topView(layout.persons, sizeOf(containerRef.current)), { duration })
  }, [ready, filter, filterActive, layout, graph, setViewport, duration])

  // Fit view bằng API của React Flow, chỉ theo node đang hiện, chừa cột nhãn và cụm nút điều khiển.
  const fitAll = () => {
    if (layout.persons.length === 0) return
    void fitView({
      nodes: layout.persons.map((p) => ({ id: String(p.id) })),
      padding: { left: `${LABEL_GUTTER}px`, right: `${isDesktop ? FIT_PAD : FIT_RIGHT_MOBILE}px`, top: `${FIT_VERTICAL}px`, bottom: `${FIT_VERTICAL}px` },
      minZoom: MIN_ZOOM,
      maxZoom: 1,
      duration,
    })
  }

  // Sau khi layout đổi vì thu gọn/mở: bù viewport để node vừa bấm không nhảy chỗ; mở nhánh thì nhẹ nhàng đưa hàng con vào khung.
  useEffect(() => {
    const pending = pendingToggle.current
    if (!pending || !ready) return
    const p = positions.get(pending.id)
    if (!p || (p.x === pending.x && p.y === pending.y && !pending.expanding)) {
      if (p) pendingToggle.current = null
      return
    }
    pendingToggle.current = null
    const vp = getViewport()
    const next = { ...vp, x: vp.x - (p.x - pending.x) * vp.zoom, y: vp.y - (p.y - pending.y) * vp.zoom }
    void setViewport(next)
    if (!pending.expanding) return
    const rows = (graph.children.get(pending.id) ?? []).flatMap((c) => positions.get(c) ?? [])
    if (rows.length === 0) return
    const bottom = Math.max(...rows.map((c) => c.y + NODE_HEIGHT)) * next.zoom + next.y
    const overflow = bottom - ((containerRef.current?.clientHeight ?? 768) - FIT_VERTICAL)
    // Không đẩy node vừa mở ra khỏi khung phía trên.
    const room = p.y * next.zoom + next.y - FIT_PAD
    const shift = Math.min(overflow, room)
    if (shift > 0) void setViewport({ ...next, y: next.y - shift }, { duration })
  }, [positions, ready, graph, getViewport, setViewport, duration])

  const focusPerson = (id: number) =>
    containerRef.current?.querySelector<HTMLElement>(`[data-person-id="${id}"]`)?.focus({ preventScroll: true })

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === '+' || e.key === '=') void zoomIn({ duration })
    else if (e.key === '-') void zoomOut({ duration })
    else if (e.key === '0') fitAll()
    else if (e.key.startsWith('Arrow')) {
      const id = Number((e.target as HTMLElement).closest<HTMLElement>('[data-person-id]')?.dataset.personId)
      if (!Number.isFinite(id)) return
      e.preventDefault()
      const target = arrowTarget(graph, layout, id, e.key as ArrowKey)
      if (target !== null) focusPerson(target)
    }
  }

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement
    const id = el.dataset.personId
    if (!id) return
    setActiveId(Number(id))
    // Node focus (Tab/mũi tên) nằm ngoài khung nhìn thì đưa camera tới.
    const box = el.getBoundingClientRect()
    const view = e.currentTarget.getBoundingClientRect()
    const p = positions.get(Number(id))
    if (p && (box.left < view.left || box.right > view.right || box.top < view.top || box.bottom > view.bottom)) {
      void setCenter(p.x + NODE_WIDTH / 2, p.y + NODE_HEIGHT / 2, { zoom: getZoom(), duration })
    }
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={`Sơ đồ gia phả, ${graph.byId.size} thành viên, ${generationCount} đời. Dùng phím mũi tên để di chuyển giữa các thành viên, Enter để mở hồ sơ, Space để thu gọn hoặc mở rộng nhánh, phím cộng và trừ để phóng to thu nhỏ, phím 0 để xem toàn bộ.`}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      // Focus vào node ngoài khung có thể làm trình duyệt cuộn vùng overflow-hidden: luôn trả về 0.
      onScrollCapture={(e) => (e.target as HTMLElement).scrollTo?.(0, 0)}
      className="relative h-full min-h-0 overflow-hidden"
    >
      <GenerationBands generations={layout.generations} />
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onInit={() => {
          // Khung nhìn ban đầu: đọc được, neo ở đầu cây (hoặc theo bộ lọc có sẵn trên URL) — không fit cả cây.
          const matches = layout.persons.filter((p) => matchesFilter(graph.byId.get(p.id)!, filter))
          void setViewport(filterActive ? filterView(matches, sizeOf(containerRef.current)) : topView(layout.persons, sizeOf(containerRef.current)))
          setReady(true)
        }}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        disableKeyboardA11y
        zoomOnDoubleClick={false}
        deleteKeyCode={null}
        minZoom={MIN_ZOOM}
        maxZoom={1.5}
        attributionPosition="bottom-center"
        style={canvasStyle(theme)}
      >
        <MiniMap
          pannable
          zoomable
          ariaLabel="Bản đồ thu nhỏ của cây gia phả"
          nodeColor={(n) => (n.type === 'person' ? (n.data as PersonNodeData).chiColor : 'transparent')}
          bgColor="var(--color-surface)"
          maskColor="color-mix(in srgb, var(--color-surface-muted) 70%, transparent)"
          maskStrokeColor="var(--color-border-strong)"
          maskStrokeWidth={2}
          className="hidden! rounded-lg border border-border shadow-sm xl:block!"
        />
      </ReactFlow>
      <GenerationLabels generations={layout.generations} />

      <ZoomControls duration={duration} onFit={fitAll} />
    </div>
  )
}
