import { AlertTriangle } from 'lucide-react'
import { useFamilyData } from '../../data/familyDataContext'
import type { ThanhVien } from '../../types/family'
import { distinctChi, distinctDoi } from '../family-tree/treeModel'
import { GenerationBranchMatrix } from './GenerationBranchMatrix'

function Stats({ members }: { members: readonly ThanhVien[] }) {
  const items = [
    { label: 'Thành viên', value: members.length },
    { label: 'Đời', value: distinctDoi(members).length },
    { label: 'Chi', value: distinctChi(members).length },
  ]
  return (
    <dl className="grid grid-cols-3 gap-3 md:gap-6">
      {items.map((i) => (
        <div key={i.label} className="rounded-lg border border-border bg-surface p-4 text-center shadow-xs md:p-6">
          <dd className="order-first font-serif text-3xl font-semibold text-primary tabular-nums md:text-4xl">{i.value}</dd>
          <dt className="mt-1 text-sm font-medium text-fg-muted">{i.label}</dt>
        </div>
      ))}
    </dl>
  )
}


/** Khối trang chủ: thống kê (F02) và bảng Đời × Chi (F21), sinh hoàn toàn từ dữ liệu. */
export function ClanOverview() {
  const { data, status, loadError, dataErrors, refresh, refreshing } = useFamilyData()

  return (
    <section aria-labelledby="overview-heading" className="mx-auto w-full max-w-6xl px-4 pb-12 lg:px-8">
      <h2 id="overview-heading" className="text-2xl font-semibold">
        Tổng quan dòng họ
      </h2>
      <div className="mt-4 space-y-6">
        {data ? (
          data.members.length === 0 ? (
            <p className="text-fg-muted">Chưa có thành viên nào trong dữ liệu.</p>
          ) : (
            <>
              <Stats members={data.members} />
              <GenerationBranchMatrix members={data.members} />
            </>
          )
        ) : status === 'error' ? (
          <div role="alert" className="flex items-start gap-3 rounded-lg border border-danger/40 bg-surface p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
            <div>
              <p className="font-semibold text-danger">Chưa hiển thị được số liệu</p>
              <p className="mt-1 text-fg-muted">{loadError ?? (dataErrors.length > 0 ? 'Dữ liệu trên Google Sheets có lỗi.' : 'Không tải được dữ liệu.')}</p>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="mt-3 inline-flex h-11 cursor-pointer items-center rounded-md border border-border-strong bg-surface px-4 text-[15px] font-medium hover:bg-surface-muted disabled:cursor-wait disabled:opacity-60"
              >
                {refreshing ? 'Đang thử lại…' : 'Thử lại'}
              </button>
            </div>
          </div>
        ) : (
          <div aria-busy="true" role="status">
            <span className="sr-only">Đang tải số liệu…</span>
            <div className="grid grid-cols-3 gap-3 md:gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-lg bg-surface-muted motion-reduce:animate-none" />
              ))}
            </div>
            <div className="mt-6 h-64 animate-pulse rounded-lg bg-surface-muted motion-reduce:animate-none" />
          </div>
        )}
      </div>
    </section>
  )
}
