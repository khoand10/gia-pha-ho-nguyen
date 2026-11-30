import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, Transition } from '@headlessui/react'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** Từ `lg` trở lên hiển thị dạng slide-over bên phải thay vì bottom sheet. */
  slideOver?: boolean
  children: ReactNode
}

/** Bottom sheet (mobile) / slide-over (desktop) dựa trên Headless UI Dialog. */
export function Sheet({ open, onClose, title, slideOver = false, children }: SheetProps) {
  const panelClass = slideOver
    ? 'lg:inset-y-0 lg:right-0 lg:left-auto lg:max-h-none lg:w-104 lg:rounded-none lg:data-closed:translate-x-full lg:data-closed:translate-y-0'
    : ''
  return (
    <Transition show={open}>
      <Dialog onClose={onClose} className="relative z-40">
        <DialogBackdrop transition className="fixed inset-0 bg-fg/40 transition-opacity duration-280 data-closed:opacity-0" />
        <DialogPanel
          transition
          className={`fixed inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-xl bg-surface shadow-lg transition duration-280 ease-panel data-closed:translate-y-full ${panelClass}`}
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-3 lg:px-6">
            <DialogTitle as="h2" className="min-w-0 pt-1.5 text-xl/snug font-semibold wrap-break-word">
              {title}
            </DialogTitle>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="-mr-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg transition-colors duration-150 hover:bg-surface-muted"
            >
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-6">
            {children}
          </div>
        </DialogPanel>
      </Dialog>
    </Transition>
  )
}
