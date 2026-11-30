import { Dialog, DialogPanel, DialogTitle, Transition } from '@headlessui/react'
import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { clan } from '../../content/clan'
import { BrandMark } from './BrandMark'
import { navItems } from './navItems'

export function MobileNav() {
  const [open, setOpen] = useState(false)

  // Đóng menu khi route đổi từ bên ngoài menu (vd. nút Back của trình duyệt).
  const { pathname } = useLocation()
  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setOpen(false)
  }

  // Dialog trả focus về nút menu khi đóng; nếu đóng do chọn trang thì sau đó chuyển focus vào nội dung chính.
  const focusMainAfterClose = useRef(false)

  const navigate = () => {
    focusMainAfterClose.current = true
    setOpen(false)
  }

  const afterLeave = () => {
    if (!focusMainAfterClose.current) return
    focusMainAfterClose.current = false
    // Đợi một frame: Headless UI khôi phục focus sau afterLeave.
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }))
  }

  // Đóng menu khi màn hình chuyển sang kích thước desktop (tránh khóa cuộn trang).
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 48rem)')
    const onChange = () => mq.matches && setOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="-mr-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-fg transition-colors duration-150 hover:bg-surface-muted md:hidden"
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>

      <Transition show={open} afterLeave={afterLeave}>
        <Dialog onClose={setOpen} className="relative z-40 md:hidden">
          <DialogPanel
            transition
            className="fixed inset-0 overflow-y-auto overscroll-contain bg-bg px-4 pb-8 transition duration-280 ease-panel data-closed:-translate-y-2 data-closed:opacity-0"
          >
            <DialogTitle className="sr-only">Menu điều hướng</DialogTitle>
            <div className="flex h-14 items-center justify-between">
              <Link to="/" onClick={navigate} className="flex items-center gap-2.5 rounded-md transition-opacity duration-150 hover:opacity-80">
                <BrandMark className="size-8" />
                <span translate="no" className="font-serif text-lg font-semibold">{clan.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng menu"
                className="-mr-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-fg transition-colors duration-150 hover:bg-surface-muted"
              >
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Điều hướng chính" className="mt-6">
              <ul className="divide-y divide-border border-y border-border">
                {navItems.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={navigate}
                      className={({ isActive }) =>
                        `flex min-h-14 items-center text-lg font-medium ${isActive ? 'text-primary' : 'text-fg'}`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </DialogPanel>
        </Dialog>
      </Transition>
    </>
  )
}
