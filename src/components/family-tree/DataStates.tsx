import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react'
import { AlertTriangle, ChevronDown, Network, XCircle } from 'lucide-react'
import type { DataIssue } from '../../types/family'
import { DrumPattern } from '../layout/DrumPattern'
import { formatIssue } from './treeModel'

const retryClass =
  'mt-3 inline-flex h-11 cursor-pointer items-center rounded-md bg-danger px-4 text-[15px] font-medium text-on-primary transition-opacity duration-150 hover:opacity-90 disabled:cursor-wait disabled:opacity-60 lg:h-10'

interface ErrorProps {
  loadError: string | null
  issues: DataIssue[]
  refreshing?: boolean
  onRetry: () => void
  /** Có dữ liệu cũ vẫn đang hiển thị (làm mới thất bại): hiện dạng banner gọn. */
  banner?: boolean
}

export function DataErrorAlert({ loadError, issues, refreshing = false, onRetry, banner = false }: ErrorProps) {
  const title = issues.length > 0 ? 'Dữ liệu trên Google Sheets có lỗi' : 'Không tải được dữ liệu'
  const alert = (
    <div role="alert" className="rounded-lg border border-danger/40 bg-surface p-4 text-fg">
      <div className="flex items-start gap-3">
        <XCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="font-sans text-base font-semibold text-danger">{title}</h2>
          {banner && <p className="mt-1 text-fg-muted">Đang hiển thị dữ liệu đã tải trước đó.</p>}
          {loadError && <p className="mt-1">{loadError}</p>}
          {issues.length > 0 && (
            <>
              <p className="mt-1 text-fg-muted">Cây gia phả chưa được vẽ để tránh hiển thị sai. Hãy sửa các lỗi sau rồi thử lại:</p>
              <ul className="mt-2 max-h-72 list-disc space-y-1 overflow-y-auto pl-5">
                {issues.map((i, idx) => (
                  <li key={idx} className="wrap-break-word">
                    {formatIssue(i)}
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" onClick={onRetry} disabled={refreshing} className={retryClass}>
            {refreshing ? 'Đang thử lại…' : 'Thử lại'}
          </button>
        </div>
      </div>
    </div>
  )
  return banner ? <div className="px-4 pt-3 lg:px-6">{alert}</div> : <div className="mx-auto w-full max-w-2xl px-4 py-10">{alert}</div>
}

export function WarningBanner({ warnings }: { warnings: DataIssue[] }) {
  if (warnings.length === 0) return null
  return (
    <Disclosure as="div" className="border-b border-warning/30 bg-surface">
      <DisclosureButton className="group flex min-h-11 w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-[15px] font-medium text-warning lg:px-6">
        <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
        <span className="flex-1">Có {warnings.length} cảnh báo dữ liệu</span>
        <span className="text-sm font-normal">Xem chi tiết</span>
        <ChevronDown className="size-4 transition-transform duration-150 group-data-open:rotate-180" aria-hidden="true" />
      </DisclosureButton>
      <DisclosurePanel as="ul" className="max-h-48 list-disc space-y-1 overflow-y-auto px-4 pb-3 pl-9 text-sm text-fg lg:px-6 lg:pl-11">
        {warnings.map((w, idx) => (
          <li key={idx} className="wrap-break-word">
            {formatIssue(w)}
          </li>
        ))}
      </DisclosurePanel>
    </Disclosure>
  )
}

export function TreeSkeleton() {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-10 px-4 py-16">
      <div aria-hidden="true" className="flex w-full max-w-3xl flex-col items-center gap-12">
        {[1, 2, 3].map((row) => (
          <div key={row} className="flex w-full justify-center gap-6">
            {Array.from({ length: row === 1 ? 1 : row === 2 ? 2 : 3 }, (_, i) => (
              <div key={i} className="h-19 w-55 max-w-[30%] min-w-24 animate-pulse rounded-lg bg-surface-muted motion-reduce:animate-none" />
            ))}
          </div>
        ))}
      </div>
      <p className="text-fg-muted">Đang tải dữ liệu gia phả…</p>
    </div>
  )
}

export function EmptyState() {
  return (
    <div className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-24 text-center">
      <DrumPattern className="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[420px] -translate-x-1/2 -translate-y-1/2 text-accent-line opacity-[0.07]" />
      <Network className="size-10 text-fg-muted" strokeWidth={1.5} aria-hidden="true" />
      <p className="mt-3 text-lg font-medium">Chưa có dữ liệu thành viên</p>
    </div>
  )
}
