import { describe, expect, it } from 'vitest'
import { buildSyntheticFamily, membersCsv } from '../test-fixtures/family'
import type { ValidationResult } from '../types/family'
import { validateFamilyData } from './validate'

const NO_MARRIAGES = 'chong_id,vo_id'

function errorsOf(r: ValidationResult) {
  return r.ok ? [] : r.errors
}
function warningsOf(r: ValidationResult) {
  return r.ok ? r.data.warnings : r.warnings
}

describe('validateFamilyData', () => {
  it('chấp nhận bộ dữ liệu giả 8 đời, 3 chi', () => {
    const { membersCsv: m, marriagesCsv: w, rows } = buildSyntheticFamily()
    const r = validateFamilyData(m, w)
    expect(errorsOf(r)).toEqual([])
    expect(r.ok && r.data.members).toHaveLength(rows.length)
    expect(r.ok && new Set(r.data.members.map((x) => x.doi)).size).toBe(8)
  })

  it('chuẩn hoá: trim, ô trống thành null, giữ tên có dấu, bỏ BOM', () => {
    const r = validateFamilyData('﻿' + membersCsv(' 1 , Nguyễn Văn Đồng ,MALE,1,,,,,,,,,,'), NO_MARRIAGES)
    expect(r.ok).toBe(true)
    const m = r.ok ? r.data.members[0] : null
    expect(m).toMatchObject({ id: 1, ho_ten: 'Nguyễn Văn Đồng', cha_id: null, chi: null, nam_mat: null })
  })

  it('báo thiếu cột ở dòng tiêu đề', () => {
    const r = validateFamilyData('id,ho_ten\n1,A', NO_MARRIAGES)
    expect(errorsOf(r).map((e) => e.column)).toContain('gioi_tinh')
    expect(errorsOf(r)[0]).toMatchObject({ tab: 'Members', row: 1 })
  })

  it('báo ID trùng kèm số dòng trong Sheet (bỏ qua dòng trống)', () => {
    const r = validateFamilyData(membersCsv('1,A,MALE,1,,,,,,,,,,', '', '1,B,MALE,1,,,,,,,,,,'), NO_MARRIAGES)
    expect(errorsOf(r)).toEqual([expect.objectContaining({ tab: 'Members', row: 4, column: 'id' })])
  })

  it('báo trường bắt buộc sai: id, ho_ten, gioi_tinh, doi', () => {
    const r = validateFamilyData(membersCsv('0,A,MALE,1,,,,,,,,,,', '2,,NAM,0,,,,,,,,,,'), NO_MARRIAGES)
    expect(errorsOf(r).map((e) => `${e.row}:${e.column}`)).toEqual(['2:id', '3:ho_ten', '3:gioi_tinh', '3:doi'])
  })

  it('báo tham chiếu cha/mẹ không tồn tại, tự tham chiếu, cha trùng mẹ', () => {
    const r = validateFamilyData(
      membersCsv('1,A,MALE,1,,,,,,,,,,', '2,B,MALE,2,99,,,,,,,,,', '3,C,MALE,2,3,,,,,,,,,', '4,D,MALE,2,1,1,,,,,,,,'),
      NO_MARRIAGES,
    )
    expect(errorsOf(r).map((e) => `${e.row}:${e.column}`)).toEqual(
      expect.arrayContaining(['3:cha_id', '4:cha_id', '5:me_id']),
    )
  })

  it('phát hiện vòng lặp tổ tiên', () => {
    const r = validateFamilyData(membersCsv('1,A,MALE,1,3,,,,,,,,,', '2,B,MALE,2,1,,,,,,,,,', '3,C,MALE,3,2,,,,,,,,,'), NO_MARRIAGES)
    expect(errorsOf(r).some((e) => e.message.startsWith('Vòng lặp tổ tiên'))).toBe(true)
  })

  it('kiểm tra Marriages: ID không tồn tại, tự kết hôn; trùng (kể cả đảo thứ tự) chỉ cảnh báo và bỏ qua', () => {
    const members = membersCsv('1,A,MALE,1,,,,,,,,,,', '2,B,FEMALE,1,,,,,,,,,,')
    const bad = validateFamilyData(members, 'chong_id,vo_id\n1,9\n1,1')
    expect(errorsOf(bad).map((e) => `${e.tab}:${e.row}:${e.column}`)).toEqual(['Marriages:2:vo_id', 'Marriages:3:vo_id'])

    const dup = validateFamilyData(members, 'chong_id,vo_id\n1,2\n2,1')
    expect(dup.ok && dup.data.marriages).toEqual([{ chong_id: 1, vo_id: 2 }])
    expect(warningsOf(dup)).toEqual([expect.objectContaining({ tab: 'Marriages', row: 3 })])
  })

  it('cảnh báo mềm nhưng vẫn hợp lệ: đời lệch, năm mất trước năm sinh, chi lạ, số không hợp lệ ở trường tuỳ chọn, giới tính cha/mẹ', () => {
    const r = validateFamilyData(
      membersCsv('1,A,FEMALE,1,,,,,,,,,,', '2,B,MALE,3,1,,Nhánh X,abc,,1900,1850,,,'),
      NO_MARRIAGES,
    )
    expect(r.ok).toBe(true)
    expect(warningsOf(r).map((w) => w.column).sort()).toEqual(['cha_id', 'chi', 'doi', 'nam_mat', 'thu_tu_sinh'])
    expect(r.ok && r.data.members[1].thu_tu_sinh).toBeNull()
  })

  it('không tự đoán: thiếu năm mất vẫn là null, không suy ra quan hệ từ hôn nhân', () => {
    const r = validateFamilyData(
      membersCsv('1,A,MALE,1,,,,,,,,,,', '2,B,FEMALE,1,,,,,,,,,,', '3,C,MALE,2,1,,,,,,,,,'),
      'chong_id,vo_id\n1,2',
    )
    expect(r.ok && r.data.members[2]).toMatchObject({ cha_id: 1, me_id: null, nam_mat: null })
  })
  it('cảnh báo dòng lệch số ô, thứ tự sinh không dương, ảnh không an toàn, vợ chồng khác đời', () => {
    const r = validateFamilyData(
      membersCsv('1,A,MALE,1,,,,0,,,,javascript:alert(1),,', '2,B,FEMALE,2,,,,,,,,https://x.test/a.jpg,,', '3,C,MALE,1,,,'),
      'chong_id,vo_id\n1,2',
    )
    expect(r.ok).toBe(true)
    expect(warningsOf(r).map((w) => `${w.tab}:${w.row}:${w.column ?? ''}`).sort()).toEqual(
      ['Marriages:2:', 'Members:2:anh', 'Members:2:thu_tu_sinh', 'Members:4:'].sort(),
    )
    expect(r.ok && r.data.members[0]).toMatchObject({ anh: null, thu_tu_sinh: null })
    expect(r.ok && r.data.members[1].anh).toBe('https://x.test/a.jpg')
  })

  it('báo thiếu cột ở tab Marriages và giữ đúng số dòng khi ô có xuống dòng', () => {
    expect(errorsOf(validateFamilyData(membersCsv('1,A,MALE,1,,,,,,,,,,'), 'chong_id\n1'))).toEqual([
      expect.objectContaining({ tab: 'Marriages', column: 'vo_id' }),
    ])
    const r = validateFamilyData(membersCsv('1,A,MALE,1,,,,,,,,,"dòng 1\ndòng 2",', '1,B,MALE,1,,,,,,,,,,'), NO_MARRIAGES)
    expect(errorsOf(r)).toEqual([expect.objectContaining({ row: 3, column: 'id' })])
  })
  it('cảnh báo hôn nhân có giới tính không khớp vai trò chồng/vợ', () => {
    const r = validateFamilyData(membersCsv('1,A,FEMALE,1,,,,,,,,,,', '2,B,FEMALE,1,,,,,,,,,,'), 'chong_id,vo_id\n1,2')
    expect(r.ok).toBe(true)
    expect(warningsOf(r)).toEqual([expect.objectContaining({ tab: 'Marriages', row: 2, column: 'chong_id', memberIds: [1, 2] })])
  })
})
