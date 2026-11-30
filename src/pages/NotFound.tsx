import { Link } from 'react-router-dom'
import { pageTitle } from '../content/clan'

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-24 text-center lg:px-8">
      <title>{pageTitle('Không tìm thấy trang')}</title>
      <p className="text-xs font-semibold tracking-[0.08em] text-accent-text uppercase">Lỗi 404</p>
      <h1 className="mt-3 text-[28px] leading-tight font-semibold md:text-[32px]">Không tìm thấy trang</h1>
      <p className="mt-4 text-fg-muted">Đường dẫn không tồn tại hoặc đã thay đổi.</p>
      <Link
        to="/"
        className="mt-8 inline-flex h-11 items-center rounded-md bg-primary px-5 text-[15px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover md:h-10"
      >
        Về trang chủ
      </Link>
    </div>
  )
}
