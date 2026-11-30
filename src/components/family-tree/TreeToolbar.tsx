import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Sheet } from '../layout/Sheet'
import { RefreshButton } from './RefreshButton'
import { TreeFilters } from './TreeFilters'
import { TreeSearch } from './TreeSearch'
import type { TreeControlsProps } from './TreeSidebar'
import { ViewSwitch, type TreeView } from './ViewSwitch'

interface TreeToolbarProps extends TreeControlsProps {
  view: TreeView
  onViewChange: (v: TreeView) => void
  refreshing: boolean
  loadedAt: Date | null
  onRefresh: () => void
}

/** Thanh trên (< lg): tìm kiếm, nút Bộ lọc mở bottom sheet, chuyển chế độ xem. */
export function TreeToolbar({ view, onViewChange, refreshing, loadedAt, onRefresh, ...c }: TreeToolbarProps) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const activeCount = (c.filter.doi !== null ? 1 : 0) + (c.filter.chi !== null ? 1 : 0)

  return (
    <div className="relative z-20 flex flex-wrap items-center gap-2 border-b border-border bg-surface px-3 py-2 lg:hidden">
      <div className="flex min-w-60 flex-1 gap-2">
        <TreeSearch
          dropdown
          query={c.query}
          onQueryChange={c.onQueryChange}
          results={c.results}
          chiColors={c.chiColors}
          onPick={c.onPick}
          hint={`Không tìm thấy thành viên nào khớp “${c.query.trim()}”. Thử gõ không dấu hoặc bỏ bớt bộ lọc.`}
        />
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-[15px] font-medium transition-colors duration-150 hover:bg-surface-muted"
        >
          <SlidersHorizontal className="size-5" aria-hidden="true" />
          Bộ lọc
          {activeCount > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-on-primary">
              <span className="sr-only">đang áp dụng </span>
              {activeCount}
            </span>
          )}
        </button>
      </div>

      <ViewSwitch view={view} onViewChange={onViewChange} className="w-full sm:w-auto" />

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Bộ lọc">
        <TreeFilters
          doiOptions={c.doiOptions}
          chiOptions={c.chiOptions}
          chiColors={c.chiColors}
          filter={c.filter}
          onChange={c.onFilterChange}
        />
        <div className="mt-6 space-y-4 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => setSheetOpen(false)}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-md bg-primary px-4 text-[15px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover"
          >
            Xong
          </button>
          <RefreshButton refreshing={refreshing} loadedAt={loadedAt} onRefresh={onRefresh} />
        </div>
      </Sheet>
    </div>
  )
}
