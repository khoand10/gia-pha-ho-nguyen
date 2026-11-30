// Nội dung tĩnh của dòng họ. Trường để trống ('') sẽ không được hiển thị.
export const clan = {
  name: 'Họ Nguyễn',
  siteTitle: 'Gia phả họ Nguyễn',
  /** Lời giới thiệu ngắn ở hero trang chủ. */
  intro: '',
}

/** Tác giả website, hiển thị ở footer (F23). */
export const AUTHOR = {
  name: 'Nguyễn Đăng Khoa',
  email: 'khoand1011@gmail.com',
}

export function pageTitle(title?: string) {
  return title ? `${title} · ${clan.siteTitle}` : clan.siteTitle
}
