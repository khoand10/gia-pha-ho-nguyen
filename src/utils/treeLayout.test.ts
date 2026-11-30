import { describe, expect, it } from 'vitest'
import { buildSyntheticFamily, membersCsv } from '../test-fixtures/family'
import type { FamilyData } from '../types/family'
import { ancestorIds, buildFamilyGraph, descendantIds } from './genealogy'
import { NODE_GAP, NODE_WIDTH, ROW_HEIGHT, computeTreeLayout } from './treeLayout'
import { validateFamilyData } from './validate'

const NO_MARRIAGES = 'chong_id,vo_id'

function syntheticData(): FamilyData {
  const { membersCsv, marriagesCsv } = buildSyntheticFamily()
  const r = validateFamilyData(membersCsv, marriagesCsv)
  if (!r.ok) throw new Error(JSON.stringify(r.errors))
  return r.data
}

describe('genealogy', () => {
  it('tổ tiên và hậu duệ theo cha_id/me_id', () => {
    const graph = buildFamilyGraph(syntheticData())
    const deepest = graph.ordered.at(-1)!.doi === 8 ? graph.ordered.filter((m) => m.doi === 8)[0] : null
    expect(deepest).not.toBeNull()
    const anc = ancestorIds(graph, deepest!.id)
    expect(anc.has(1)).toBe(true)
    expect(descendantIds(graph, 1).has(deepest!.id)).toBe(true)
  })
})

describe('computeTreeLayout', () => {
  const data = syntheticData()
  const graph = buildFamilyGraph(data)
  const layout = computeTreeLayout(graph)
  const pos = new Map(layout.persons.map((p) => [p.id, p]))

  it('hiển thị mọi người, mỗi người đúng hàng đời của mình', () => {
    expect(layout.persons).toHaveLength(data.members.length)
    for (const m of data.members) expect(pos.get(m.id)!.y).toBe((m.doi - 1) * ROW_HEIGHT)
    expect(layout.generations.map((g) => g.doi)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('không có node chồng lấn trong cùng hàng', () => {
    const rows = new Map<number, number[]>()
    for (const p of layout.persons) rows.set(p.y, [...(rows.get(p.y) ?? []), p.x])
    for (const xs of rows.values()) {
      xs.sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(NODE_WIDTH)
    }
  })

  it('vợ chồng đứng cạnh nhau và con nối từ điểm giữa của cha mẹ', () => {
    for (const { chong_id, vo_id } of data.marriages) {
      const gap = Math.abs(pos.get(chong_id)!.x - pos.get(vo_id)!.x)
      // Người hai đời vợ: vợ ở hai bên nên mỗi vợ vẫn liền kề.
      expect(gap).toBeLessThanOrEqual(NODE_WIDTH + 24)
    }
    const child = data.members.find((m) => m.cha_id === 1)!
    expect(layout.edges).toContainEqual(expect.objectContaining({ kind: 'union', to: child.id }))
    const fatherOnly = data.members.find((m) => m.cha_id !== null && m.me_id === null)!
    expect(layout.edges).toContainEqual(expect.objectContaining({ kind: 'parent', fromPerson: fatherOnly.cha_id, to: fatherOnly.id }))
  })

  it('anh chị em xếp trái sang phải theo thứ tự sinh', () => {
    for (const [, kids] of graph.children) {
      const xs = kids.filter((k) => pos.has(k)).map((k) => pos.get(k)!.x)
      expect(xs).toEqual([...xs].sort((a, b) => a - b))
    }
  })

  it('thu gọn nhánh ẩn hậu duệ và người dâu/rể chỉ nối qua họ', () => {
    const chi1Founder = data.members.find((m) => m.doi === 2 && m.chi === 'Chi 1' && m.cha_id === 1)!
    const collapsed = computeTreeLayout(graph, new Set([chi1Founder.id]))
    const hidden = collapsed.hidden
    for (const d of descendantIds(graph, chi1Founder.id)) expect(hidden.has(d)).toBe(true)
    // Vợ của người bị thu gọn vẫn hiện; vợ của hậu duệ bị ẩn.
    const wife = graph.spouses.get(chi1Founder.id)![0]
    expect(hidden.has(wife)).toBe(false)
    expect(collapsed.persons.length).toBeLessThan(layout.persons.length)
    expect(collapsed.persons.every((p) => !hidden.has(p.id))).toBe(true)
  })

  it('dữ liệu rỗng không lỗi', () => {
    const empty = computeTreeLayout(buildFamilyGraph({ members: [], marriages: [], warnings: [] }))
    expect(empty.persons).toEqual([])
  })

  it('khi thu gọn: cạnh và điểm hôn nhân không trỏ tới người bị ẩn; mở lại cho bố cục như cũ', () => {
    const founder = data.members.find((m) => m.doi === 2 && m.chi === 'Chi 2')!
    const collapsed = computeTreeLayout(graph, new Set([founder.id]))
    const shown = new Set(collapsed.persons.map((p) => p.id))
    for (const e of collapsed.edges) {
      if (e.kind === 'spouse') expect(shown.has(e.source) && shown.has(e.target)).toBe(true)
      if (e.kind === 'parent') expect(shown.has(e.fromPerson) && shown.has(e.to)).toBe(true)
      if (e.kind === 'union') expect(shown.has(e.to)).toBe(true)
    }
    for (const u of collapsed.unions) expect(u.partners.every((id) => shown.has(id))).toBe(true)
    expect(computeTreeLayout(graph, new Set())).toEqual(layout)
  })

  it('dữ liệu không nhất quán vẫn không chồng lấn: con cùng đời với cha, vợ khác đời, con vợ hai sinh trước', () => {
    const r = validateFamilyData(
      membersCsv(
        '1,A,MALE,1,,,,,,,,,,',
        '2,B,FEMALE,2,,,,,,,,,,', // vợ khác đời
        '3,C,FEMALE,1,,,,,,,,,,', // vợ hai
        '4,D,MALE,1,1,2,,2,,,,,,', // cùng đời với cha
        '5,E,MALE,2,1,3,,1,,,,,,', // con vợ hai, sinh trước
      ),
      'chong_id,vo_id\n1,2\n1,3',
    )
    if (!r.ok) throw new Error('invalid')
    const l = computeTreeLayout(buildFamilyGraph(r.data))
    const p = new Map(l.persons.map((x) => [x.id, x]))
    expect(p.get(4)!.y).toBeGreaterThan(p.get(1)!.y)
    const rows = new Map<number, number[]>()
    for (const x of l.persons) rows.set(x.y, [...(rows.get(x.y) ?? []), x.x])
    for (const xs of rows.values()) {
      xs.sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(NODE_WIDTH)
    }
  })
  it('đóng gói theo đường viền: nhánh hẹp ở trên được đặt sát nhánh bên cạnh dù nhánh đó rộng ở dưới', () => {
    const r = validateFamilyData(
      membersCsv(
        '1,Gốc,MALE,1,,,,,,,,,,',
        '2,A,MALE,2,1,,,1,,,,,,',
        '3,B,MALE,2,1,,,2,,,,,,',
        '4,A1,MALE,3,2,,,1,,,,,,',
        '5,C1,MALE,4,4,,,1,,,,,,',
        '6,C2,MALE,4,4,,,2,,,,,,',
        '7,C3,MALE,4,4,,,3,,,,,,',
        '8,C4,MALE,4,4,,,4,,,,,,',
      ),
      NO_MARRIAGES,
    )
    if (!r.ok) throw new Error('invalid')
    const l = computeTreeLayout(buildFamilyGraph(r.data))
    const p = new Map(l.persons.map((x) => [x.id, x]))
    // B đứng ngay cạnh A ở đời 2, không bị đẩy ra sau phần rộng nhất (đời 4) của nhánh A.
    expect(p.get(3)!.x - (p.get(2)!.x + NODE_WIDTH)).toBe(NODE_GAP)
    expect(p.get(3)!.x).toBeLessThan(p.get(8)!.x + NODE_WIDTH)
  })
})
