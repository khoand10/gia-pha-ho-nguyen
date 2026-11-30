// Chuẩn hóa và kiểm tra dữ liệu Members/Marriages — docs/DATA_SCHEMA.md §5.
// Không tự sửa hay đoán dữ liệu: lỗi chặn hiển thị, cảnh báo vẫn cho hiển thị.

import Papa from 'papaparse'
import type { DataIssue, GioiTinh, HonNhan, SheetTab, ThanhVien, ValidationResult } from '../types/family'

export const MEMBER_COLUMNS = [
  'id',
  'ho_ten',
  'gioi_tinh',
  'doi',
  'cha_id',
  'me_id',
  'chi',
  'thu_tu_sinh',
  'thu_tu_hien_thi',
  'nam_sinh',
  'nam_mat',
  'anh',
  'tieu_su',
  'ngay_gio',
] as const

export const MARRIAGE_COLUMNS = ['chong_id', 'vo_id'] as const

const GENDERS: readonly GioiTinh[] = ['MALE', 'FEMALE', 'UNKNOWN']

type RawRow = Record<string, string | undefined>

interface ParsedTable {
  /** Mỗi phần tử kèm số dòng thực trong Sheet. */
  rows: { row: number; values: RawRow }[]
  headerErrors: DataIssue[]
  /** Dòng có số ô khác dòng tiêu đề (thừa/thiếu dấu phẩy). */
  rowWarnings: DataIssue[]
}

/** Parse CSV, giữ đúng số dòng (bỏ qua dòng trống hoàn toàn). */
export function parseCsv(text: string, tab: SheetTab, requiredColumns: readonly string[]): ParsedTable {
  const result = Papa.parse<RawRow>(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: false,
    transformHeader: (h) => h.trim(),
  })
  const fields = result.meta.fields ?? []
  const headerErrors: DataIssue[] = requiredColumns
    .filter((c) => !fields.includes(c))
    .map((c) => ({ level: 'error', tab, row: 1, column: c, message: `Thiếu cột "${c}" ở dòng tiêu đề.` }))

  const rows = result.data
    .map((values, i) => ({ row: i + 2, values }))
    .filter(({ values }) => Object.values(values).some((v) => (v ?? '').trim() !== ''))
  const nonEmpty = new Set(rows.map((r) => r.row))
  const rowWarnings: DataIssue[] = result.errors
    .filter((e) => e.type === 'FieldMismatch' && e.row !== undefined && nonEmpty.has(e.row + 2))
    .map((e) => ({ level: 'warning', tab, row: e.row! + 2, message: 'Số ô của dòng không khớp dòng tiêu đề; kiểm tra dấu phẩy hoặc ô bị lệch.' }))
  return { rows, headerErrors, rowWarnings }
}

function text(values: RawRow, column: string): string | null {
  const v = (values[column] ?? '').trim()
  return v === '' ? null : v
}

type IntResult = { value: number | null; invalid: boolean }

function int(values: RawRow, column: string): IntResult {
  const v = text(values, column)
  if (v === null) return { value: null, invalid: false }
  if (!/^-?\d+$/.test(v)) return { value: null, invalid: true }
  return { value: Number(v), invalid: false }
}

export function validateFamilyData(membersCsv: string, marriagesCsv: string): ValidationResult {
  const errors: DataIssue[] = []
  const warnings: DataIssue[] = []
  const err = (tab: SheetTab, row: number | undefined, column: string | undefined, message: string) =>
    errors.push({ level: 'error', tab, row, column, message })
  const warn = (
    tab: SheetTab,
    row: number | undefined,
    column: string | undefined,
    message: string,
    memberIds?: number[],
  ) => warnings.push({ level: 'warning', tab, row, column, message, memberIds })

  const membersTable = parseCsv(membersCsv, 'Members', MEMBER_COLUMNS)
  const marriagesTable = parseCsv(marriagesCsv, 'Marriages', MARRIAGE_COLUMNS)
  errors.push(...membersTable.headerErrors, ...marriagesTable.headerErrors)
  warnings.push(...membersTable.rowWarnings, ...marriagesTable.rowWarnings)
  if (errors.length > 0) return { ok: false, errors, warnings }

  // --- Members: kiểu dữ liệu và trường bắt buộc ---
  const members: ThanhVien[] = []
  const rowOf = new Map<number, number>()

  for (const { row, values } of membersTable.rows) {
    const id = int(values, 'id')
    if (id.value === null || id.value <= 0) {
      err('Members', row, 'id', 'ID phải là số nguyên dương.')
      continue
    }
    if (rowOf.has(id.value)) {
      err('Members', row, 'id', `ID ${id.value} bị trùng với dòng ${rowOf.get(id.value)}.`)
      continue
    }
    rowOf.set(id.value, row)
    const memberId = id.value

    const hoTen = text(values, 'ho_ten')
    if (!hoTen) err('Members', row, 'ho_ten', 'Họ tên không được để trống.')

    const gioiTinh = text(values, 'gioi_tinh') ?? ''
    if (!GENDERS.includes(gioiTinh as GioiTinh))
      err('Members', row, 'gioi_tinh', `Giới tính "${gioiTinh}" không hợp lệ (MALE, FEMALE hoặc UNKNOWN).`)

    const doi = int(values, 'doi')
    if (doi.value === null || doi.value <= 0) err('Members', row, 'doi', 'Đời phải là số nguyên dương.')

    const cha = int(values, 'cha_id')
    if (cha.invalid) err('Members', row, 'cha_id', 'cha_id phải là số nguyên (ID của cha).')
    const me = int(values, 'me_id')
    if (me.invalid) err('Members', row, 'me_id', 'me_id phải là số nguyên (ID của mẹ).')

    const positiveOrNull = (v: number | null, r: number, column: string) => {
      if (v === null || v > 0) return v
      warn('Members', r, column, 'Giá trị phải là số nguyên dương, được coi là chưa có thông tin.', [memberId])
      return null
    }
    // Chỉ nhận URL https hoặc đường dẫn tương đối tới ảnh tĩnh; chặn các scheme nguy hiểm như javascript:.
    const safeImageUrl = (v: string | null, r: number) => {
      if (v === null || /^https:\/\//i.test(v) || /^[\w./-]+$/.test(v)) return v
      warn('Members', r, 'anh', 'Ảnh phải là URL https hoặc đường dẫn ảnh trong website; đã bỏ qua giá trị này.', [memberId])
      return null
    }
    const optionalInt = (column: string) => {
      const r = int(values, column)
      if (r.invalid) warn('Members', row, column, `Giá trị không phải số nguyên, được coi là chưa có thông tin.`)
      return r.value
    }

    members.push({
      id: id.value,
      ho_ten: hoTen ?? '',
      gioi_tinh: gioiTinh as GioiTinh,
      doi: doi.value ?? 0,
      cha_id: cha.value,
      me_id: me.value,
      chi: text(values, 'chi'),
      thu_tu_sinh: positiveOrNull(optionalInt('thu_tu_sinh'), row, 'thu_tu_sinh'),
      thu_tu_hien_thi: optionalInt('thu_tu_hien_thi'),
      nam_sinh: optionalInt('nam_sinh'),
      nam_mat: optionalInt('nam_mat'),
      anh: safeImageUrl(text(values, 'anh'), row),
      tieu_su: text(values, 'tieu_su'),
      ngay_gio: text(values, 'ngay_gio'),
    })
  }

  const byId = new Map(members.map((m) => [m.id, m]))

  // --- Members: tham chiếu và kiểm tra mềm ---
  for (const m of members) {
    const row = rowOf.get(m.id)
    for (const [column, parentId, expected] of [
      ['cha_id', m.cha_id, 'MALE'],
      ['me_id', m.me_id, 'FEMALE'],
    ] as const) {
      if (parentId === null) continue
      const parent = byId.get(parentId)
      if (parentId === m.id) err('Members', row, column, 'Một người không thể là cha/mẹ của chính mình.')
      else if (!parent) err('Members', row, column, `Không tồn tại thành viên có ID ${parentId}.`)
      else {
        if (parent.gioi_tinh !== 'UNKNOWN' && parent.gioi_tinh !== expected)
          warn('Members', row, column, `ID ${parentId} (${parent.ho_ten}) có giới tính không khớp vai trò ${column === 'cha_id' ? 'cha' : 'mẹ'}.`, [m.id])
        if (m.doi > 0 && parent.doi > 0 && m.doi !== parent.doi + 1)
          warn('Members', row, 'doi', `Đời ${m.doi} không liền sau đời ${parent.doi} của ${column === 'cha_id' ? 'cha' : 'mẹ'} (ID ${parentId}).`, [m.id])
      }
    }
    if (m.cha_id !== null && m.cha_id === m.me_id) err('Members', row, 'me_id', 'Cha và mẹ không thể là cùng một người.')
    if (m.nam_sinh !== null && m.nam_mat !== null && m.nam_mat < m.nam_sinh)
      warn('Members', row, 'nam_mat', `Năm mất (${m.nam_mat}) trước năm sinh (${m.nam_sinh}).`)
    if (m.chi !== null && !/^Chi \d+$/.test(m.chi))
      warn('Members', row, 'chi', `Giá trị chi "${m.chi}" không theo dạng "Chi <số>".`)
  }

  // --- Vòng lặp tổ tiên ---
  const cycle = findAncestorCycle(members)
  if (cycle) err('Members', rowOf.get(cycle[0]), 'cha_id/me_id', `Vòng lặp tổ tiên (theo cha_id/me_id): ${cycle.join(' → ')}.`)

  // --- Marriages ---
  const marriages: HonNhan[] = []
  const seen = new Map<string, number>()
  for (const { row, values } of marriagesTable.rows) {
    const chong = int(values, 'chong_id')
    const vo = int(values, 'vo_id')
    let ok = true
    for (const [column, r] of [
      ['chong_id', chong],
      ['vo_id', vo],
    ] as const) {
      if (r.value === null) {
        err('Marriages', row, column, `${column} phải là số nguyên (ID thành viên).`)
        ok = false
      } else if (!byId.has(r.value)) {
        err('Marriages', row, column, `Không tồn tại thành viên có ID ${r.value}.`)
        ok = false
      }
    }
    if (!ok || chong.value === null || vo.value === null) continue
    if (chong.value === vo.value) {
      err('Marriages', row, 'vo_id', 'Một người không thể kết hôn với chính mình.')
      continue
    }
    const key = [chong.value, vo.value].sort((a, b) => a - b).join('-')
    if (seen.has(key)) {
      warn('Marriages', row, undefined, `Quan hệ vợ chồng trùng với dòng ${seen.get(key)}; bỏ qua dòng này.`, [chong.value, vo.value])
      continue
    }
    seen.set(key, row)
    marriages.push({ chong_id: chong.value, vo_id: vo.value })
    const [h, w] = [byId.get(chong.value)!, byId.get(vo.value)!]
    for (const [column, person, expected, role] of [
      ['chong_id', h, 'MALE', 'chồng'],
      ['vo_id', w, 'FEMALE', 'vợ'],
    ] as const) {
      if (person.gioi_tinh !== 'UNKNOWN' && person.gioi_tinh !== expected)
        warn('Marriages', row, column, `ID ${person.id} (${person.ho_ten}) có giới tính không khớp vai trò ${role}.`, [h.id, w.id])
    }
    if (h.doi > 0 && w.doi > 0 && h.doi !== w.doi)
      warn('Marriages', row, undefined, `Vợ chồng khác đời (ID ${h.id}: đời ${h.doi}, ID ${w.id}: đời ${w.doi}); cây hiển thị cả hai ở hàng của người thuộc dòng họ.`, [h.id, w.id])
  }

  if (errors.length > 0) return { ok: false, errors, warnings }
  return { ok: true, data: { members, marriages, warnings } }
}

/** Trả về một vòng lặp tổ tiên (danh sách ID) nếu có. Bỏ qua tham chiếu không tồn tại. */
export function findAncestorCycle(members: ThanhVien[]): number[] | null {
  const byId = new Map(members.map((m) => [m.id, m]))
  const state = new Map<number, 'visiting' | 'done'>()
  const stack: number[] = []

  const visit = (id: number): number[] | null => {
    const s = state.get(id)
    if (s === 'done') return null
    if (s === 'visiting') return [...stack.slice(stack.indexOf(id)), id]
    state.set(id, 'visiting')
    stack.push(id)
    const m = byId.get(id)
    for (const p of [m?.cha_id, m?.me_id]) {
      if (p == null || p === id || !byId.has(p)) continue
      const found = visit(p)
      if (found) return found
    }
    stack.pop()
    state.set(id, 'done')
    return null
  }

  for (const m of members) {
    const found = visit(m.id)
    if (found) return found
  }
  return null
}
