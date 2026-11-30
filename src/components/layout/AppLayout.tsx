import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useMatch } from 'react-router-dom'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

export function AppLayout() {
  const { pathname } = useLocation()
  // Trang Cây gia phả dùng canvas toàn màn hình: không có footer.
  const isFullBleed = useMatch('/gia-pha') !== null
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  // Khi đổi trang: cuộn lên đầu và chuyển focus vào nội dung chính (cho trình đọc màn hình).
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Dùng onClick thay vì href="#main" vì HashRouter coi "#main" là một route. */}
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
        className="sr-only z-50 rounded-md bg-surface font-medium text-primary shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        Bỏ qua đến nội dung chính
      </a>
      <SiteHeader />
      <main id="main" ref={mainRef} tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
        <Outlet />
      </main>
      {!isFullBleed && <SiteFooter />}
    </div>
  )
}
