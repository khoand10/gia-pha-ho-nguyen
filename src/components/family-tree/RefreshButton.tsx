import { RefreshCw } from 'lucide-react'

interface RefreshButtonProps {
  refreshing: boolean
  loadedAt: Date | null
  onRefresh: () => void
}

const formatTime = (d: Date) => d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })

/** Nút "Làm mới dữ liệu" (F17) kèm giờ tải gần nhất. */
export function RefreshButton({ refreshing, loadedAt, onRefresh }: RefreshButtonProps) {
  return (
    <div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border-strong bg-surface px-4 text-[15px] font-medium text-fg transition-colors duration-150 hover:bg-surface-muted disabled:cursor-wait disabled:opacity-70 lg:h-10"
      >
        <RefreshCw className={`size-4 ${refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
        {refreshing ? 'Đang làm mới…' : 'Làm mới dữ liệu'}
      </button>
      <p aria-live="polite" className="mt-1.5 text-center text-sm text-fg-muted">
        {loadedAt && !refreshing ? `Cập nhật lúc ${formatTime(loadedAt)}` : ''}
      </p>
    </div>
  )
}
