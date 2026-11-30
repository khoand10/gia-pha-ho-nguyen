import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useState } from 'react'
import type { ThanhVien } from '../../types/family'
import { RefreshButton } from './RefreshButton'
import { TreeFilters } from './TreeFilters'
import { TreeSearch } from './TreeSearch'
import type { TreeFilter } from './treeModel'
import { ViewSwitch, type TreeView } from './ViewSwitch'

export interface TreeControlsProps {
  chiColors: ReadonlyMap<string, string>
  doiOptions: number[]
  chiOptions: string[]
  filter: TreeFilter
  onFilterChange: (f: TreeFilter) => void
  query: string
  onQueryChange: (q: string) => void
  results: ThanhVien[]
  onPick: (id: number) => void
}

interface TreeSidebarProps extends TreeControlsProps {
  view: TreeView
  onViewChange: (v: TreeView) => void
  refreshing: boolean
  loadedAt: Date | null
  onRefresh: () => void
}

/** Sidebar trái (≥ lg): tìm kiếm, lọc đời/chi, kết quả, làm mới dữ liệu. Thu gọn được về 56px. */
export function TreeSidebar({ view, onViewChange, refreshing, loadedAt, onRefresh, ...c }: TreeSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)

  if (collapsed) {
    return (
      <aside aria-label="Tìm kiếm và bộ lọc" className="hidden w-14 shrink-0 border-r border-border bg-surface p-2 lg:block">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Mở rộng thanh bên"
          aria-expanded={false}
          title="Mở rộng thanh bên"
          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md hover:bg-surface-muted"
        >
          <PanelLeftOpen className="size-5" aria-hidden="true" />
        </button>
      </aside>
    )
  }

  const noResultsHint =
    c.query.trim() !== '' ? `Không tìm thấy thành viên nào khớp “${c.query.trim()}”. Thử gõ không dấu hoặc bỏ bớt bộ lọc.` : undefined

  return (
    <aside aria-label="Tìm kiếm và bộ lọc" className="hidden w-80 shrink-0 flex-col border-r border-border bg-surface lg:flex">
      <div className="flex items-center justify-between px-4 pt-3">
        <h2 className="font-sans text-sm font-semibold text-fg-muted">Tìm kiếm và bộ lọc</h2>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Thu gọn thanh bên"
          aria-expanded
          title="Thu gọn thanh bên"
          className="-mr-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-md hover:bg-surface-muted"
        >
          <PanelLeftClose className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className="px-4 pt-2 pb-3">
        <ViewSwitch view={view} onViewChange={onViewChange} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">
        <TreeSearch
          query={c.query}
          onQueryChange={c.onQueryChange}
          results={c.results}
          chiColors={c.chiColors}
          onPick={c.onPick}
          hint={noResultsHint}
        >
          <div className="mt-4 border-t border-border pt-4">
            <TreeFilters
              doiOptions={c.doiOptions}
              chiOptions={c.chiOptions}
              chiColors={c.chiColors}
              filter={c.filter}
              onChange={c.onFilterChange}
            />
          </div>
        </TreeSearch>
      </div>
      <div className="border-t border-border p-4">
        <RefreshButton refreshing={refreshing} loadedAt={loadedAt} onRefresh={onRefresh} />
      </div>
    </aside>
  )
}
