// Logic thuần cho trang Cây gia phả: màu chi, lọc, tìm kiếm, đường dẫn làm nổi, điều hướng bàn phím.

import type { DataIssue, GioiTinh, ThanhVien } from '../../types/family'
import { ancestorIds, parentIds, type FamilyGraph } from '../../utils/genealogy'
import { matchesName } from '../../utils/search'
import { NODE_HEIGHT, NODE_WIDTH, type PersonLayout, type TreeLayout } from '../../utils/treeLayout'

/** Giá trị bộ lọc chi dành cho người chưa có chi (đặt lên URL). */
export const CHI_NONE = '__none__'

const CHI_COLORS = [
  'var(--color-chi-1)',
  'var(--color-chi-2)',
  'var(--color-chi-3)',
  'var(--color-chi-4)',
  'var(--color-chi-5)',
  'var(--color-chi-6)',
]
const CHI_NONE_COLOR = 'var(--color-chi-none)'

const collator = new Intl.Collator('vi', { numeric: true })

/** Các giá trị chi khác nhau trong dữ liệu, đã sắp xếp. */
export function distinctChi(members: readonly ThanhVien[]): string[] {
  return [...new Set(members.flatMap((m) => (m.chi ? [m.chi] : [])))].sort(collator.compare)
}

export function distinctDoi(members: readonly ThanhVien[]): number[] {
  return [...new Set(members.map((m) => m.doi))].sort((a, b) => a - b)
}

/** Gán màu theo thứ tự các chi đã sắp xếp, lặp vòng. */
export function buildChiColors(members: readonly ThanhVien[]): Map<string, string> {
  return new Map(distinctChi(members).map((chi, i) => [chi, CHI_COLORS[i % CHI_COLORS.length]]))
}

export function chiColor(colors: ReadonlyMap<string, string>, chi: string | null): string {
  return (chi && colors.get(chi)) || CHI_NONE_COLOR
}

/** "Đời 3 · Chi 2" (bỏ phần chi khi không có). */
export function describeMember(m: ThanhVien): string {
  return m.chi ? `Đời ${m.doi} · ${m.chi}` : `Đời ${m.doi}`
}

/** Không suy đoán: chỉ ghi phần có dữ liệu. */
export function formatYears(m: ThanhVien): string | null {
  if (m.nam_sinh !== null && m.nam_mat !== null) return `${m.nam_sinh} – ${m.nam_mat}`
  if (m.nam_sinh !== null) return `Sinh ${m.nam_sinh}`
  if (m.nam_mat !== null) return `Mất ${m.nam_mat}`
  return null
}

export function genderLabel(g: GioiTinh): string {
  return g === 'MALE' ? 'Nam' : g === 'FEMALE' ? 'Nữ' : 'Không rõ giới tính'
}

/** Chữ cái đầu của tên gọi (từ cuối trong họ tên). */
export function initialOf(name: string): string {
  const last = name.trim().split(/\s+/).at(-1) ?? ''
  return last.charAt(0).toLocaleUpperCase('vi')
}

export interface TreeFilter {
  doi: number | null
  /** null = tất cả; CHI_NONE = chưa xác định chi; còn lại là giá trị chi nguyên văn. */
  chi: string | null
}

export const isFilterActive = (f: TreeFilter) => f.doi !== null || f.chi !== null

export function matchesFilter(m: ThanhVien, f: TreeFilter): boolean {
  if (f.doi !== null && m.doi !== f.doi) return false
  if (f.chi === null) return true
  return f.chi === CHI_NONE ? m.chi === null : m.chi === f.chi
}

/** Kết quả tìm: theo tên (nếu có) và bộ lọc; không có cả hai thì rỗng. */
export function searchMembers(graph: FamilyGraph, query: string, filter: TreeFilter): ThanhVien[] {
  const hasQuery = query.trim() !== ''
  if (!hasQuery && !isFilterActive(filter)) return []
  return graph.ordered.filter((m) => (!hasQuery || matchesName(m.ho_ten, query)) && matchesFilter(m, filter))
}

/** Người không bị làm mờ khi chọn: tổ tiên, chính người đó, con trực tiếp và vợ/chồng. */
export function highlightSet(graph: FamilyGraph, id: number): Set<number> {
  return new Set([id, ...ancestorIds(graph, id), ...(graph.children.get(id) ?? []), ...(graph.spouses.get(id) ?? [])])
}

export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'

/** Người kế tiếp khi bấm mũi tên: lên = cha/mẹ, xuống = con đầu, trái/phải = người cạnh trong cùng hàng. */
export function arrowTarget(graph: FamilyGraph, layout: TreeLayout, id: number, key: ArrowKey): number | null {
  const visible = new Set(layout.persons.map((p) => p.id))
  if (key === 'ArrowUp') return parentIds(graph, id).find((p) => visible.has(p)) ?? null
  if (key === 'ArrowDown') return (graph.children.get(id) ?? []).find((c) => visible.has(c)) ?? null
  const me = layout.persons.find((p) => p.id === id)
  if (!me) return null
  const row = layout.persons.filter((p) => p.y === me.y).sort((a, b) => a.x - b.x)
  const next = row[row.findIndex((p) => p.id === id) + (key === 'ArrowLeft' ? -1 : 1)]
  return next ? next.id : null
}

/** Chuỗi tổ tiên từ đời đầu tới cha/mẹ trực tiếp (theo một nhánh, ưu tiên cha). */
export function ancestorChain(graph: FamilyGraph, id: number): number[] {
  const chain: number[] = []
  let current = parentIds(graph, id)[0]
  while (current !== undefined && !chain.includes(current)) {
    chain.unshift(current)
    current = parentIds(graph, current)[0]
  }
  return chain
}

/** "Members, dòng 14, cột cha_id: nội dung" — đủ để người nhập sửa Google Sheet. */
export function formatIssue(i: DataIssue): string {
  const where = [i.tab, i.row !== undefined && `dòng ${i.row}`, i.column && `cột ${i.column}`].filter(Boolean).join(', ')
  return `${where}: ${i.message}`
}

// --- Khung nhìn (viewport) của canvas ---

export interface ViewSize {
  width: number
  height: number
}
export interface View {
  x: number
  y: number
  zoom: number
}

/** Chừa bên trái cho cột nhãn "Đời n" dính mép canvas. */
export const LABEL_GUTTER = 76
const PAD = 24
const TOP = 72
/** Dưới mức này chữ trong node khó đọc: không thu nhỏ tới đó khi lọc. */
const MIN_READABLE_ZOOM = 0.5

const readableZoom = (size: ViewSize) => (size.width < 640 ? 0.7 : 0.9)

function bounds(ps: readonly PersonLayout[]) {
  const minX = Math.min(...ps.map((p) => p.x))
  const maxX = Math.max(...ps.map((p) => p.x + NODE_WIDTH))
  const minY = Math.min(...ps.map((p) => p.y))
  const maxY = Math.max(...ps.map((p) => p.y + NODE_HEIGHT))
  return { minX, maxX, minY, maxY }
}

/** Zoom đọc được, neo ở đầu cây, căn giữa theo các node của hàng trên cùng (đời đầu tiên). */
export function topView(persons: readonly PersonLayout[], size: ViewSize): View {
  const zoom = readableZoom(size)
  if (persons.length === 0) return { x: LABEL_GUTTER, y: TOP, zoom }
  const top = Math.min(...persons.map((p) => p.y))
  const b = bounds(persons.filter((p) => p.y === top))
  const cx = (b.minX + b.maxX) / 2
  return { x: LABEL_GUTTER + (size.width - LABEL_GUTTER - PAD) / 2 - cx * zoom, y: TOP - top * zoom, zoom }
}

/** Vừa khung nhìn (cả cây hoặc các node khớp), luôn chừa cột nhãn bên trái. */
export function fitView(persons: readonly PersonLayout[], size: ViewSize, minZoom = 0.15): View {
  if (persons.length === 0) return topView(persons, size)
  const b = bounds(persons)
  const availW = size.width - LABEL_GUTTER - PAD
  const availH = size.height - 2 * TOP
  const zoom = Math.max(minZoom, Math.min(1, availW / (b.maxX - b.minX), availH / (b.maxY - b.minY)))
  return {
    x: LABEL_GUTTER + (availW - (b.maxX - b.minX) * zoom) / 2 - b.minX * zoom,
    y: TOP + (availH - (b.maxY - b.minY) * zoom) / 2 - b.minY * zoom,
    zoom,
  }
}

/** Khi lọc: vừa các node khớp nếu vẫn đọc được; không thì zoom đọc được và căn giữa hàng khớp đầu tiên. */
export function filterView(matches: readonly PersonLayout[], size: ViewSize): View {
  const fit = fitView(matches, size, MIN_READABLE_ZOOM)
  const b = matches.length ? bounds(matches) : null
  const fitsAtReadable = b && (b.maxX - b.minX) * fit.zoom <= size.width - LABEL_GUTTER - PAD
  return fitsAtReadable || matches.length === 0 ? fit : topView(matches, size)
}
