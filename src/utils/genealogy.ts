// Quan hệ gia đình từ dữ liệu đã kiểm tra. Cha/mẹ–con chỉ lấy từ cha_id/me_id; vợ chồng chỉ từ Marriages.

import type { FamilyData, ThanhVien } from '../types/family'

export interface FamilyGraph {
  byId: Map<number, ThanhVien>
  /** Con của mỗi người (theo cha_id hoặc me_id), đã sắp xếp theo thứ tự anh chị em. */
  children: Map<number, number[]>
  /** Vợ/chồng của mỗi người, theo thứ tự dòng trong Marriages. */
  spouses: Map<number, number[]>
  /** Thành viên đã sắp xếp theo đời rồi thứ tự anh chị em. */
  ordered: ThanhVien[]
}

const orNull = (v: number | null) => v ?? Number.POSITIVE_INFINITY

/** Thứ tự anh chị em: thu_tu_sinh → thu_tu_hien_thi → id. */
export function compareSiblings(a: ThanhVien, b: ThanhVien): number {
  return (
    orNull(a.thu_tu_sinh) - orNull(b.thu_tu_sinh) ||
    orNull(a.thu_tu_hien_thi) - orNull(b.thu_tu_hien_thi) ||
    a.id - b.id
  )
}

export function buildFamilyGraph(data: FamilyData): FamilyGraph {
  const byId = new Map(data.members.map((m) => [m.id, m]))
  const children = new Map<number, number[]>()
  const spouses = new Map<number, number[]>()

  for (const m of data.members) {
    for (const p of new Set([m.cha_id, m.me_id])) {
      if (p === null || !byId.has(p)) continue
      children.set(p, [...(children.get(p) ?? []), m.id])
    }
  }
  for (const list of children.values()) list.sort((a, b) => compareSiblings(byId.get(a)!, byId.get(b)!))

  for (const { chong_id, vo_id } of data.marriages) {
    spouses.set(chong_id, [...(spouses.get(chong_id) ?? []), vo_id])
    spouses.set(vo_id, [...(spouses.get(vo_id) ?? []), chong_id])
  }

  const ordered = [...data.members].sort((a, b) => a.doi - b.doi || compareSiblings(a, b))
  return { byId, children, spouses, ordered }
}

export function parentIds(graph: FamilyGraph, id: number): number[] {
  const m = graph.byId.get(id)
  if (!m) return []
  return [m.cha_id, m.me_id].filter((p): p is number => p !== null && graph.byId.has(p))
}

/** Tất cả tổ tiên (không gồm chính người đó). */
export function ancestorIds(graph: FamilyGraph, id: number): Set<number> {
  const result = new Set<number>()
  const stack = parentIds(graph, id)
  while (stack.length) {
    const p = stack.pop()!
    if (result.has(p)) continue
    result.add(p)
    stack.push(...parentIds(graph, p))
  }
  return result
}

/** Tất cả hậu duệ (không gồm chính người đó). */
export function descendantIds(graph: FamilyGraph, id: number): Set<number> {
  const result = new Set<number>()
  const stack = [...(graph.children.get(id) ?? [])]
  while (stack.length) {
    const c = stack.pop()!
    if (result.has(c)) continue
    result.add(c)
    stack.push(...(graph.children.get(c) ?? []))
  }
  return result
}
