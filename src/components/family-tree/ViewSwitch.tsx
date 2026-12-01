export type TreeView = 'diagram' | 'branch' | 'fan'

const VIEWS: { value: TreeView; label: string }[] = [
  { value: 'diagram', label: 'Sơ đồ' },
  { value: 'branch', label: 'Theo nhánh' },
  { value: 'fan', label: 'Quạt' },
]

interface ViewSwitchProps {
  view: TreeView
  onViewChange: (v: TreeView) => void
  className?: string
}

/** Segmented control chọn chế độ xem: Sơ đồ / Theo nhánh / Quạt (dùng ở toolbar mobile và sidebar desktop). */
export function ViewSwitch({ view, onViewChange, className = '' }: ViewSwitchProps) {
  return (
    <div role="group" aria-label="Chế độ xem" className={`flex rounded-lg bg-surface-muted p-1 ${className}`}>
      {VIEWS.map((v) => (
        <button
          key={v.value}
          type="button"
          aria-pressed={view === v.value}
          onClick={() => onViewChange(v.value)}
          className={`h-11 flex-1 cursor-pointer rounded-md px-3 text-[15px] font-medium transition-colors duration-150 sm:flex-none sm:px-4 lg:h-9 ${
            view === v.value ? 'bg-surface text-primary shadow-xs' : 'text-fg-muted hover:text-fg'
          }`}
        >
          {v.label}
        </button>
      ))}
    </div>
  )
}
