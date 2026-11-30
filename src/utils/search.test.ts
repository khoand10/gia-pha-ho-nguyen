import { describe, expect, it } from 'vitest'
import { matchesName, normalizeForSearch } from './search'

describe('search', () => {
  it('bỏ dấu, kể cả đ/Đ, và chữ thường', () => {
    expect(normalizeForSearch('  Nguyễn  Văn ĐỒNG ')).toBe('nguyen van dong')
  })

  it('tìm không dấu, không phân biệt hoa thường, theo từng từ', () => {
    expect(matchesName('Nguyễn Văn Đồng', 'Nguyen Van')).toBe(true)
    expect(matchesName('Nguyễn Văn Đồng', 'dong')).toBe(true)
    expect(matchesName('Nguyễn Văn Đồng', 'văn đồng')).toBe(true)
    expect(matchesName('Nguyễn Thị Giá', 'nguyen van')).toBe(false)
    expect(matchesName('Nguyễn Thị Giá', '   ')).toBe(false)
    expect(matchesName('ĐẶNG THỊ ĐÀO', 'dang dao')).toBe(true)
    expect(matchesName('Nguyễn Văn Đồng', 'dong nguyen')).toBe(true)
  })
})
