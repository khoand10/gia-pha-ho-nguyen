/** Chuẩn hóa để tìm kiếm: bỏ dấu tiếng Việt (kể cả đ → d), chữ thường, gộp khoảng trắng. */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Khớp khi mọi từ trong truy vấn đều xuất hiện trong tên (không phân biệt dấu, hoa/thường). */
export function matchesName(name: string, query: string): boolean {
  const q = normalizeForSearch(query)
  if (!q) return false
  const n = normalizeForSearch(name)
  return q.split(' ').every((word) => n.includes(word))
}
