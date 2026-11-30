// Hình học và cây con thuần cho chế độ "Quạt" (sunburst). Chỉ dựa trên cha_id/me_id.

import type { FamilyGraph } from '../../utils/genealogy'

/** Số vòng tối đa hiện từ tâm; sâu hơn thì bấm lát để lấy làm tâm. */
export const MAX_RINGS = 5
/** Hệ tọa độ viewBox vuông 1000 x 1000, tâm (500, 500). */
export const VIEW = 1000
export const CENTER = VIEW / 2
export const R_CENTER = 80
export const RING_W = 80
export const TAU = Math.PI * 2

export interface FanSlice {
  id: number
  /** 1 = vòng đầu tiên quanh tâm. */
  depth: number
  /** Góc (radian), 0 ở 12 giờ, theo chiều kim đồng hồ. */
  start: number
  end: number
  parentId: number | null
  /** Còn hậu duệ ở các vòng ngoài vùng hiển thị. */
  hasMore: boolean
}

/** Cha ưu tiên, không có cha thì mẹ — khớp cách sơ đồ cây gắn con vào khối cha. */
export function fanParent(graph: FamilyGraph, id: number): number | null {
  const m = graph.byId.get(id)
  if (!m) return null
  for (const p of [m.cha_id, m.me_id]) if (p !== null && graph.byId.has(p)) return p
  return null
}

/** Con tính một lần: chỉ con mà người này là "cha ưu tiên" (đã sắp theo thứ tự anh chị em). */
export function fanChildren(graph: FamilyGraph, id: number): number[] {
  return (graph.children.get(id) ?? []).filter((c) => fanParent(graph, c) === id)
}

/** Người gốc: không có cha/mẹ trong cây và có con trong quạt (dâu/rể không có cha mẹ không thành gốc). */
export function fanRoots(graph: FamilyGraph): number[] {
  return graph.ordered.filter((m) => fanParent(graph, m.id) === null && fanChildren(graph, m.id).length > 0).map((m) => m.id)
}

/** Chuỗi tổ tiên (từ gốc xuống cha/mẹ trực tiếp) theo đường cha ưu tiên. */
export function fanAncestors(graph: FamilyGraph, id: number): number[] {
  const chain: number[] = []
  let p = fanParent(graph, id)
  while (p !== null && !chain.includes(p)) {
    chain.unshift(p)
    p = fanParent(graph, p)
  }
  return chain
}

/** Các lát quanh tâm (null = tâm ảo "Dòng họ" chứa mọi người gốc). Góc lát tỉ lệ số hậu duệ + 1. */
export function buildFan(graph: FamilyGraph, centerId: number | null, maxDepth = MAX_RINGS): FanSlice[] {
  const sizes = new Map<number, number>()
  const size = (id: number): number => {
    let s = sizes.get(id)
    if (s === undefined) {
      s = 1 + fanChildren(graph, id).reduce((sum, c) => sum + size(c), 0)
      sizes.set(id, s)
    }
    return s
  }
  const out: FanSlice[] = []
  const place = (ids: number[], depth: number, a0: number, a1: number, parentId: number | null) => {
    const total = ids.reduce((sum, id) => sum + size(id), 0)
    let a = a0
    for (const id of ids) {
      const span = ((a1 - a0) * size(id)) / total
      const kids = fanChildren(graph, id)
      out.push({ id, depth, start: a, end: a + span, parentId, hasMore: depth === maxDepth && kids.length > 0 })
      if (depth < maxDepth) place(kids, depth + 1, a, a + span, id)
      a += span
    }
  }
  place(centerId === null ? fanRoots(graph) : fanChildren(graph, centerId), 1, 0, TAU, null)
  return out
}

/** Khi chọn người ngoài vùng đang xem (vd. từ tìm kiếm): tâm mới, hoặc undefined nếu giữ nguyên/không thuộc quạt. */
export function centerForSelection(
  graph: FamilyGraph,
  slices: readonly FanSlice[],
  centerId: number | null,
  selectedId: number,
): number | undefined {
  if (selectedId === centerId || slices.some((s) => s.id === selectedId)) return undefined
  if (fanChildren(graph, selectedId).length > 0) return selectedId
  const parent = fanParent(graph, selectedId)
  return parent ?? undefined
}

// --- Hình học SVG ---

export function polar(r: number, a: number): [number, number] {
  return [CENTER + r * Math.sin(a), CENTER - r * Math.cos(a)]
}

const fmt = (n: number) => n.toFixed(2)

/** Cung tròn bán kính r từ góc a0 tới a1 (sweep 1 = theo chiều kim đồng hồ). */
export function arcPath(r: number, a0: number, a1: number, sweep: 0 | 1): string {
  const [x0, y0] = polar(r, a0)
  const [x1, y1] = polar(r, a1)
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0
  return `M${fmt(x0)} ${fmt(y0)}A${r} ${r} 0 ${large} ${sweep} ${fmt(x1)} ${fmt(y1)}`
}

/** Lát hình quạt vành khăn giữa hai bán kính. */
export function sectorPath(r0: number, r1: number, a0: number, a1: number): string {
  const end = Math.min(a1, a0 + TAU - 1e-4)
  const large = end - a0 > Math.PI ? 1 : 0
  const [ox0, oy0] = polar(r1, a0)
  const [ox1, oy1] = polar(r1, end)
  const [ix1, iy1] = polar(r0, end)
  const [ix0, iy0] = polar(r0, a0)
  return `M${fmt(ox0)} ${fmt(oy0)}A${r1} ${r1} 0 ${large} 1 ${fmt(ox1)} ${fmt(oy1)}L${fmt(ix1)} ${fmt(iy1)}A${r0} ${r0} 0 ${large} 0 ${fmt(ix0)} ${fmt(iy0)}Z`
}

/** Bề dày vòng: dàn vừa khung theo số vòng thật sự có (tối đa MAX_RINGS), không quá dày khi chỉ có 1–2 vòng. */
export function ringWidthFor(slices: readonly FanSlice[]): number {
  const rings = Math.max(1, ...slices.map((s) => s.depth))
  return Math.min(RING_W * 1.5, (RING_W * MAX_RINGS) / rings)
}

export const ringInner = (depth: number, w = RING_W) => R_CENTER + (depth - 1) * w
export const ringOuter = (depth: number, w = RING_W) => R_CENTER + depth * w

export type LabelMode = 'arc' | 'radial'
export interface SliceLabel {
  mode: LabelMode
  text: string
}

// Be Vietnam Pro rộng khoảng 0.58 em mỗi ký tự.
const textWidth = (text: string, font: number) => text.length * font * 0.58

/** Chọn cách đặt tên trong lát: dọc cung hoặc dọc bán kính; thử họ tên đầy đủ → 2 từ cuối → từ cuối; không vừa thì null. */
export function labelFor(slice: FanSlice, name: string, font: number, ringW = RING_W): SliceLabel | null {
  const words = name.trim().split(/\s+/)
  const candidates = [...new Set([name, words.slice(-2).join(' '), words.at(-1) ?? ''])].filter(Boolean)
  const rMid = (ringInner(slice.depth, ringW) + ringOuter(slice.depth, ringW)) / 2
  const arcLen = (slice.end - slice.start) * rMid
  const pad = 10
  for (const text of candidates) {
    const w = textWidth(text, font)
    if (ringW >= font * 1.5 && arcLen >= w + pad) return { mode: 'arc', text }
    if (arcLen >= font * 1.35 && ringW >= w + pad) return { mode: 'radial', text }
  }
  return null
}
