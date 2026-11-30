// Bố trí cây gia phả (tidy tree tự viết, xem ARCHITECTURE.md §6):
// - Người và vợ/chồng gộp thành một "khối"; khối con thuộc khối của cha (hoặc mẹ nếu không có cha trong cây).
// - Mỗi đời một hàng ngang (y theo `doi`); anh chị em xếp trái → phải theo thu_tu_sinh, cha mẹ nằm giữa các con.
// - Mỗi nhánh chiếm một dải ngang riêng nên không có node chồng lấn.

import { compareSiblings, descendantIds, parentIds, type FamilyGraph } from './genealogy'

export const NODE_WIDTH = 220
export const NODE_HEIGHT = 76
export const SPOUSE_GAP = 24
export const NODE_GAP = 32
export const ROW_GAP = 96
/** Khoảng cách tối thiểu giữa hai nhánh khác nhau ở cùng một hàng. */
export const SUBTREE_GAP = 64
export const ROW_HEIGHT = NODE_HEIGHT + ROW_GAP

export interface PersonLayout {
  id: number
  /** Toạ độ góc trên trái. */
  x: number
  y: number
}

/** Điểm nối giữa hai vợ chồng; cạnh xuống con xuất phát từ đây. */
export interface UnionLayout {
  key: string
  partners: [number, number]
  x: number
  y: number
}

export type LayoutEdge =
  | { id: string; kind: 'spouse'; source: number; target: number; unionKey: string }
  | { id: string; kind: 'parent'; fromPerson: number; to: number }
  | { id: string; kind: 'union'; fromUnion: string; to: number }

export interface TreeLayout {
  persons: PersonLayout[]
  unions: UnionLayout[]
  edges: LayoutEdge[]
  generations: { doi: number; y: number }[]
  /** ID những người đang bị ẩn do thu gọn nhánh. */
  hidden: Set<number>
}

export const unionKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`)

/** Những người bị ẩn khi thu gọn: hậu duệ của người bị thu gọn, và vợ/chồng chỉ nối vào cây qua người bị ẩn. */
export function hiddenIds(graph: FamilyGraph, collapsed: ReadonlySet<number>): Set<number> {
  const hidden = new Set<number>()
  for (const id of collapsed) for (const d of descendantIds(graph, id)) hidden.add(d)
  for (const m of graph.ordered) {
    if (hidden.has(m.id) || parentIds(graph, m.id).length > 0) continue
    const sp = graph.spouses.get(m.id) ?? []
    if (sp.length > 0 && sp.every((s) => hidden.has(s))) hidden.add(m.id)
  }
  return hidden
}

export function computeTreeLayout(graph: FamilyGraph, collapsed: ReadonlySet<number> = new Set()): TreeLayout {
  const hidden = hiddenIds(graph, collapsed)
  const visible = graph.ordered.filter((m) => !hidden.has(m.id))
  const isVisible = (id: number) => graph.byId.has(id) && !hidden.has(id)

  // --- Gộp khối: người có cha/mẹ trong cây làm "chính" trước, rồi tới người không có cha/mẹ ---
  const blockOf = new Map<number, number>() // personId -> blockIndex
  const blocks: number[][] = []
  const doiOfBlock: number[] = [] // đời của người "chính" tạo khối
  const creator: number[] = [] // người "chính" tạo khối
  const primaries = [
    ...visible.filter((m) => parentIds(graph, m.id).some(isVisible)),
    ...visible.filter((m) => !parentIds(graph, m.id).some(isVisible)),
  ]
  for (const m of primaries) {
    if (blockOf.has(m.id)) continue
    const spouses = (graph.spouses.get(m.id) ?? []).filter((s) => isVisible(s) && !blockOf.has(s))
    let members: number[]
    if (spouses.length === 0) members = [m.id]
    else if (spouses.length === 1) {
      // Chồng bên trái, vợ bên phải (theo giới tính; không rõ giới tính thì người "chính" bên trái).
      const spouseFirst = m.gioi_tinh === 'FEMALE' || graph.byId.get(spouses[0])!.gioi_tinh === 'MALE'
      members = spouseFirst ? [spouses[0], m.id] : [m.id, spouses[0]]
    } else members = [spouses[0], m.id, ...spouses.slice(1)]
    const index = blocks.length
    blocks.push(members)
    doiOfBlock.push(m.doi)
    creator.push(m.id)
    for (const id of members) blockOf.set(id, index)
  }

  if (visible.length === 0) return { persons: [], unions: [], edges: [], generations: [], hidden }
  const minDoi = Math.min(...visible.map((m) => m.doi))
  const maxDoi = Math.max(...visible.map((m) => m.doi))
  const blockWidth = (b: number) => blocks[b].length * NODE_WIDTH + (blocks[b].length - 1) * SPOUSE_GAP

  // --- Cây khối: khối cha = khối chứa cha (ưu tiên) hoặc mẹ của người "chính" ---
  const parentBlockOf = blocks.map((_, b) => {
    const m = graph.byId.get(creator[b])!
    const p = [m.cha_id, m.me_id].find((x) => x !== null && isVisible(x))
    return p == null ? null : blockOf.get(p)!
  })
  const childBlocks = blocks.map(() => [] as number[])
  const roots: number[] = []
  blocks.forEach((_, b) => (parentBlockOf[b] === null ? roots.push(b) : childBlocks[parentBlockOf[b]!].push(b)))

  // Con xếp theo thứ tự anh chị em. Riêng khi cha/mẹ có từ 2 vợ/chồng: nhóm con theo vị trí cặp cha mẹ
  // trong khối (con của vợ/chồng bên trái đứng trước) để các đường nối không cắt nhau.
  const otherParentSlot = (b: number) => {
    const m = graph.byId.get(creator[b])!
    const parentBlock = blocks[parentBlockOf[b]!]
    if (parentBlock.length <= 2) return 0
    const slots = [m.cha_id, m.me_id].map((p) => (p === null ? -1 : parentBlock.indexOf(p))).filter((i) => i >= 0)
    return slots.reduce((sum, i) => sum + i, 0) / slots.length
  }
  const byPerson = (a: number, b: number) => compareSiblings(graph.byId.get(creator[a])!, graph.byId.get(creator[b])!)
  childBlocks.forEach((kids) => kids.sort((a, b) => otherParentSlot(a) - otherParentSlot(b) || byPerson(a, b)))
  roots.sort((a, b) => doiOfBlock[a] - doiOfBlock[b] || byPerson(a, b))

  // Hàng của khối: theo đời; nếu dữ liệu đời không hợp lý (đã có cảnh báo) thì đẩy xuống dưới khối cha để không chồng lấn.
  const rowOf: number[] = []
  const assignRow = (b: number, minRow: number) => {
    rowOf[b] = Math.max(doiOfBlock[b] - minDoi, minRow)
    for (const c of childBlocks[b]) assignRow(c, rowOf[b] + 1)
  }
  for (const r of roots) assignRow(r, 0)

  // --- Đặt vị trí ngang: đóng gói theo đường viền từng hàng (kiểu Reingold–Tilford) ---
  // Mỗi cây con có "đường viền": với mỗi hàng, mép trái/phải của các khối trong cây con.
  // Cây con kế tiếp được đẩy sát vào bên phải chỉ vừa đủ để không chạm ở bất kỳ hàng chung nào,
  // nên các nhánh hẹp ở trên nhưng rộng ở dưới có thể lồng vào nhau thay vì chiếm nguyên một dải.
  type Contour = Map<number, [number, number]>
  const blockLeft: number[] = []

  const shiftSubtree = (b: number, dx: number) => {
    blockLeft[b] += dx
    for (const c of childBlocks[b]) shiftSubtree(c, dx)
  }
  const merge = (into: Contour, from: Contour, dx: number) => {
    for (const [row, [l, r]] of from) {
      const cur = into.get(row)
      into.set(row, cur ? [Math.min(cur[0], l + dx), Math.max(cur[1], r + dx)] : [l + dx, r + dx])
    }
  }
  /** Khoảng dịch tối thiểu để `next` nằm bên phải `acc` ở mọi hàng chung. */
  const minShift = (acc: Contour, next: Contour, siblingRow: number) => {
    let shift = Number.NEGATIVE_INFINITY
    for (const [row, [l]] of next) {
      const cur = acc.get(row)
      if (!cur) continue
      // Anh chị em cùng hàng cách nhau NODE_GAP; các hàng sâu hơn (họ hàng khác nhánh) cách rộng hơn để dễ phân biệt nhánh.
      const gap = row === siblingRow ? NODE_GAP : SUBTREE_GAP
      shift = Math.max(shift, cur[1] + gap - l)
    }
    return shift
  }
  /** Xếp các cây con từ trái sang phải; trả về đường viền chung. Toạ độ của từng khối nằm trong blockLeft. */
  const packSiblings = (subtrees: number[], contours: Contour[], siblingRow: number): Contour => {
    const acc: Contour = new Map()
    subtrees.forEach((c, i) => {
      if (i > 0) {
        const shift = minShift(acc, contours[i], siblingRow)
        if (Number.isFinite(shift)) {
          shiftSubtree(c, shift)
          merge(acc, contours[i], shift)
          return
        }
        // Không có hàng chung (dữ liệu đời lệch): đặt ngay sau mép phải xa nhất.
        const right = Math.max(...[...acc.values()].map(([, r]) => r))
        const left = Math.min(...[...contours[i].values()].map(([l]) => l))
        const dx = right + SUBTREE_GAP - left
        shiftSubtree(c, dx)
        merge(acc, contours[i], dx)
        return
      }
      merge(acc, contours[i], 0)
    })
    return acc
  }
  const layoutSubtree = (b: number): Contour => {
    const kids = childBlocks[b]
    if (kids.length === 0) {
      blockLeft[b] = 0
      return new Map([[rowOf[b], [0, blockWidth(b)]]])
    }
    const contour = packSiblings(kids, kids.map(layoutSubtree), rowOf[b] + 1)
    // Căn giữa khối cha trên các khối con trực tiếp.
    const first = blockLeft[kids[0]]
    const last = blockLeft[kids.at(-1)!] + blockWidth(kids.at(-1)!)
    blockLeft[b] = (first + last) / 2 - blockWidth(b) / 2
    merge(contour, new Map([[rowOf[b], [blockLeft[b], blockLeft[b] + blockWidth(b)]]]), 0)
    return contour
  }
  packSiblings(roots, roots.map(layoutSubtree), -1)

  // Dời toàn bộ để x nhỏ nhất = 0.
  const minLeft = Math.min(...blockLeft)
  for (let b = 0; b < blockLeft.length; b++) blockLeft[b] -= minLeft

  // --- Toạ độ ---
  const persons: PersonLayout[] = []
  blocks.forEach((members, b) => {
    let x = blockLeft[b]
    for (const id of members) {
      persons.push({ id, x, y: rowOf[b] * ROW_HEIGHT })
      x += NODE_WIDTH + SPOUSE_GAP
    }
  })
  const posOf = new Map(persons.map((p) => [p.id, p]))

  // --- Hôn nhân và cạnh ---
  const unions: UnionLayout[] = []
  const edges: LayoutEdge[] = []
  for (const members of blocks) {
    for (const a of members) {
      for (const s of graph.spouses.get(a) ?? []) {
        if (!posOf.has(s) || a > s) continue
        const key = unionKey(a, s)
        const [left, right] = posOf.get(a)!.x <= posOf.get(s)!.x ? [a, s] : [s, a]
        const lp = posOf.get(left)!
        const rp = posOf.get(right)!
        unions.push({ key, partners: [left, right], x: (lp.x + NODE_WIDTH + rp.x) / 2, y: lp.y + NODE_HEIGHT / 2 })
        edges.push({ id: `s:${key}`, kind: 'spouse', source: left, target: right, unionKey: key })
      }
    }
  }
  const unionKeys = new Set(unions.map((u) => u.key))
  for (const m of visible) {
    const parents = parentIds(graph, m.id).filter((p) => posOf.has(p))
    if (parents.length === 2 && unionKeys.has(unionKey(parents[0], parents[1]))) {
      const key = unionKey(parents[0], parents[1])
      edges.push({ id: `u:${key}>${m.id}`, kind: 'union', fromUnion: key, to: m.id })
    } else {
      for (const p of parents) edges.push({ id: `p:${p}>${m.id}`, kind: 'parent', fromPerson: p, to: m.id })
    }
  }

  const generations = []
  for (let d = minDoi; d <= maxDoi; d++) generations.push({ doi: d, y: (d - minDoi) * ROW_HEIGHT })

  // Giữ thứ tự ổn định cho render.
  persons.sort((a, b) => a.y - b.y || a.x - b.x)
  return { persons, unions, edges, generations, hidden }
}
