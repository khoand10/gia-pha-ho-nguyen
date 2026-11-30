import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { FamilyDataState } from '../../data/familyDataContext'
import type { FamilyData } from '../../types/family'
import { ancestorIds, buildFamilyGraph, descendantIds } from '../../utils/genealogy'
import { computeTreeLayout } from '../../utils/treeLayout'
import { MemberProfile } from '../members/MemberProfile'
import { BranchView } from './BranchView'
import { DataErrorAlert, WarningBanner } from './DataStates'
import { SelectionBar } from './SelectionBar'
import { TreeCanvas, type FocusRequest } from './TreeCanvas'
import { TreeSidebar } from './TreeSidebar'
import { TreeToolbar } from './TreeToolbar'
import { FanView } from './FanView'
import type { TreeView } from './ViewSwitch'
import { buildChiColors, distinctChi, distinctDoi, formatIssue, highlightSet, searchMembers, type TreeFilter } from './treeModel'
import { useMediaQuery } from './useMediaQuery'

interface FamilyTreeViewProps {
  data: FamilyData
  family: FamilyDataState
}

/** Trang Cây gia phả khi đã có dữ liệu: sidebar/toolbar + canvas hoặc danh sách theo nhánh + hồ sơ. */
export function FamilyTreeView({ data, family }: FamilyTreeViewProps) {
  const [params, setParams] = useSearchParams()
  const isDesktop = useMediaQuery('(min-width: 64rem)')
  // Mặc định theo kích thước màn hình (< 640px: Theo nhánh) cho tới khi người dùng tự chọn.
  const isNarrow = useMediaQuery('(max-width: 639px)')
  const [chosenView, setView] = useState<TreeView | null>(null)
  const view: TreeView = chosenView ?? (isNarrow ? 'branch' : 'diagram')
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(new Set())
  const [profileOpen, setProfileOpen] = useState(false)

  const graph = useMemo(() => buildFamilyGraph(data), [data])
  const layout = useMemo(() => computeTreeLayout(graph, collapsed), [graph, collapsed])
  const chiColors = useMemo(() => buildChiColors(data.members), [data.members])
  const doiOptions = useMemo(() => distinctDoi(data.members), [data.members])
  const chiOptions = useMemo(() => distinctChi(data.members), [data.members])

  // Trạng thái chọn và bộ lọc nằm trên URL (?id=&doi=&chi=); giá trị không hợp lệ bị bỏ qua.
  const idParam = Number(params.get('id'))
  const selectedId = Number.isInteger(idParam) && graph.byId.has(idParam) ? idParam : null
  const doiParam = params.get('doi') === null ? NaN : Number(params.get('doi'))
  const filter = useMemo<TreeFilter>(
    () => ({ doi: Number.isInteger(doiParam) ? doiParam : null, chi: params.get('chi') }),
    [doiParam, params],
  )
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(() => (selectedId !== null ? { id: selectedId, n: 1 } : null))

  const highlight = useMemo(() => (selectedId !== null ? highlightSet(graph, selectedId) : null), [graph, selectedId])
  const results = useMemo(() => searchMembers(graph, query, filter), [graph, query, filter])
  const selected = selectedId !== null ? graph.byId.get(selectedId) : undefined

  const select = useCallback(
    (id: number) => {
      // Mở các nhánh tổ tiên đang thu gọn để người được chọn hiện ra.
      const ancestors = ancestorIds(graph, id)
      setCollapsed((prev) => (prev.size > 0 && [...ancestors].some((a) => prev.has(a)) ? new Set([...prev].filter((c) => !ancestors.has(c))) : prev))
      setParams(
        (p) => {
          const next = new URLSearchParams(p)
          next.set('id', String(id))
          return next
        },
        { replace: true },
      )
      setFocusRequest((r) => ({ id, n: (r?.n ?? 0) + 1 }))
    },
    [graph, setParams],
  )

  const open = useCallback(
    (id: number) => {
      select(id)
      setProfileOpen(true)
    },
    [select],
  )

  const clear = useCallback(
    () =>
      setParams(
        (p) => {
          const next = new URLSearchParams(p)
          next.delete('id')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  const toggle = useCallback(
    (id: number) => {
      // Thu gọn nhánh đang chứa người được chọn thì bỏ chọn (người đó bị ẩn).
      if (!collapsed.has(id) && selectedId !== null && descendantIds(graph, id).has(selectedId)) clear()
      setCollapsed((prev) => {
        const next = new Set(prev)
        if (!next.delete(id)) next.add(id)
        return next
      })
    },
    [collapsed, graph, selectedId, clear],
  )

  // Cảnh báo dữ liệu theo từng thành viên (node hiện icon cảnh báo).
  const warnings = useMemo(() => {
    const map = new Map<number, string[]>()
    for (const w of data.warnings) for (const id of w.memberIds ?? []) map.set(id, [...(map.get(id) ?? []), formatIssue(w)])
    return map
  }, [data.warnings])

  const changeFilter = (f: TreeFilter) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        if (f.doi === null) next.delete('doi')
        else next.set('doi', String(f.doi))
        if (f.chi === null) next.delete('chi')
        else next.set('chi', f.chi)
        return next
      },
      { replace: true },
    )

  // Esc bỏ chọn (khi hồ sơ đã đóng và không đang gõ trong ô nhập).
  useEffect(() => {
    if (profileOpen || selectedId === null) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target as HTMLElement).closest('input, select, textarea')) clear()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [profileOpen, selectedId, clear])

  const controls = {
    chiColors,
    doiOptions,
    chiOptions,
    filter,
    onFilterChange: changeFilter,
    query,
    onQueryChange: setQuery,
    results,
    onPick: select,
  }
  const refresh = { refreshing: family.refreshing, loadedAt: family.loadedAt, onRefresh: family.refresh }
  const generationCount = doiOptions.length

  return (
    // Chiều cao = viewport trừ header dính (56px mobile / 64px từ md, cộng 1px viền).
    <div className="flex h-[calc(100dvh-3.5rem-1px)] min-h-0 flex-col md:h-[calc(100dvh-4rem-1px)] lg:flex-row">
      {isDesktop ? <TreeSidebar {...controls} {...refresh} view={view} onViewChange={setView} /> : <TreeToolbar {...controls} {...refresh} view={view} onViewChange={setView} />}

      <section aria-label="Cây gia phả" className="flex min-h-0 min-w-0 flex-1 flex-col">
        {(family.loadError || family.dataErrors.length > 0) && (
          <DataErrorAlert banner loadError={family.loadError} issues={family.dataErrors} refreshing={family.refreshing} onRetry={family.refresh} />
        )}
        <WarningBanner warnings={data.warnings} />
        <div className="relative min-h-0 flex-1">
          {view === 'diagram' ? (
            <TreeCanvas
              graph={graph}
              layout={layout}
              collapsed={collapsed}
              chiColors={chiColors}
              filter={filter}
              query={query}
              selectedId={selectedId}
              highlight={highlight}
              focusRequest={focusRequest}
              generationCount={generationCount}
              warnings={warnings}
              onOpen={open}
              onToggle={toggle}
            />
          ) : view === 'fan' ? (
            <FanView graph={graph} chiColors={chiColors} chiOptions={chiOptions} filter={filter} selectedId={selectedId} onOpen={open} />
          ) : (
            <BranchView
              graph={graph}
              collapsed={collapsed}
              chiColors={chiColors}
              filter={filter}
              selectedId={selectedId}
              warnings={warnings}
              onOpen={open}
              onToggle={toggle}
            />
          )}
          {selected && view === 'diagram' && (
            <SelectionBar member={selected} onOpenProfile={() => setProfileOpen(true)} onClear={clear} />
          )}
        </div>
      </section>

      <MemberProfile
        open={profileOpen}
        personId={selectedId}
        graph={graph}
        onClose={() => setProfileOpen(false)}
        onSelect={select}
        onViewOnTree={(id) => {
          setProfileOpen(false)
          setView('diagram')
          select(id)
        }}
      />
    </div>
  )
}
