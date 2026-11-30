// Logic thuần cho trang Thành viên: tên gọi, sắp xếp, nhóm A–Z, dòng "con ông/bà".

import type { ThanhVien } from '../../types/family'
import type { FamilyGraph } from '../../utils/genealogy'
import { normalizeForSearch } from '../../utils/search'

const collator = new Intl.Collator('vi', { numeric: true })

/** Tên gọi: từ cuối của họ tên (nguyên văn). */
export function givenName(fullName: string): string {
  return fullName.trim().split(/\s+/).at(-1) ?? ''
}

/** Chữ cái nhóm A–Z của tên gọi (không dấu); ký tự lạ vào nhóm "#". */
export function groupLetter(fullName: string): string {
  const c = normalizeForSearch(givenName(fullName)).charAt(0).toUpperCase()
  return /[A-Z]/.test(c) ? c : '#'
}

export type MemberSort = 'name' | 'doi'

export function sortMembers(members: readonly ThanhVien[], sort: MemberSort): ThanhVien[] {
  const key = (m: ThanhVien) => normalizeForSearch(m.ho_ten)
  const byName = (a: ThanhVien, b: ThanhVien) =>
    collator.compare(normalizeForSearch(givenName(a.ho_ten)), normalizeForSearch(givenName(b.ho_ten))) ||
    collator.compare(key(a), key(b)) ||
    a.doi - b.doi ||
    a.id - b.id
  const byDoi = (a: ThanhVien, b: ThanhVien) => a.doi - b.doi || byName(a, b)
  return [...members].sort(sort === 'name' ? byName : byDoi)
}

/** "con ông X" / "con bà X": ưu tiên cha, không có thì mẹ; không có cả hai thì null. */
export function parentLine(graph: FamilyGraph, m: ThanhVien): string | null {
  const father = m.cha_id !== null ? graph.byId.get(m.cha_id) : undefined
  if (father) return `con ông ${father.ho_ten}`
  const mother = m.me_id !== null ? graph.byId.get(m.me_id) : undefined
  return mother ? `con bà ${mother.ho_ten}` : null
}
