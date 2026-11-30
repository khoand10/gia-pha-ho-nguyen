import { Link } from 'react-router-dom'
import { pageTitle } from '../../content/clan'

// Trang tạm cho các mục chưa triển khai.
export function UnderConstruction({ title }: { title: string }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-24 text-center lg:px-8">
      <title>{pageTitle(title)}</title>
      <h1 className="text-[28px] leading-tight font-semibold md:text-[32px]">{title}</h1>
      <div aria-hidden="true" className="mt-4 h-px w-12 bg-accent-line" />
      <p className="mt-4 text-fg-muted">Trang này đang được xây dựng.</p>
      <Link
        to="/"
        className="mt-8 inline-flex h-11 items-center rounded-md border border-border-strong bg-surface px-4 text-[15px] font-medium text-fg transition-colors duration-150 hover:bg-surface-muted md:h-10"
      >
        Về trang chủ
      </Link>
    </div>
  )
}
