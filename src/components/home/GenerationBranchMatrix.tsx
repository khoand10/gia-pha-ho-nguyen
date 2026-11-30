import { Link } from 'react-router-dom'
import { useMemo, type ReactNode } from 'react'
import type { ThanhVien } from '../../types/family'
import { CHI_NONE, buildChiColors, chiColor, distinctChi, distinctDoi } from '../family-tree/treeModel'

/** Màu nền ô theo mật độ (so với ô lớn nhất), từ primary-soft tới đậm dần; không dùng màu chi. */
function shade(count: number, max: number): string {
  const r = count / max
  return r > 0.75 ? 'bg-primary/35' : r > 0.5 ? 'bg-primary/25' : r > 0.25 ? 'bg-primary/15' : 'bg-primary-soft'
}

const numberCell = 'tabular-nums'

const href = (doi: number | null, chi: string | null) => {
  const p = new URLSearchParams()
  if (doi !== null) p.set('doi', String(doi))
  if (chi !== null) p.set('chi', chi)
  return `/gia-pha?${p.toString()}`
}

const cellLabel = (doi: number | null, chi: string | null, n: number) =>
  `${n} người, ${doi !== null ? `đời ${doi}` : 'mọi đời'}, ${chi === null ? 'mọi chi' : chi === CHI_NONE ? 'chưa xác định chi' : chi}. Mở cây gia phả đã lọc`

function CellLink({ to, label, children }: { to: string; label: string; children: ReactNode }) {
  return (
    <Link to={to} aria-label={label} className="flex min-h-11 min-w-12 items-center justify-center px-3 transition-colors duration-150 hover:bg-primary/20">
      {children}
    </Link>
  )
}

/** Ô số người; 0 hiện "—" và không bấm được. null = mọi đời / mọi chi (ô tổng). */
function Cell({ doi, chi, n, tone }: { doi: number | null; chi: string | null; n: number; tone: string }) {
  if (n === 0)
    return (
      <td className={`${numberCell} border-t border-border px-3 py-2 text-center text-fg-muted`}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">0</span>
      </td>
    )
  return (
    <td className={`${tone} border-t border-border p-0 text-center ${numberCell}`}>
      <CellLink to={href(doi, chi)} label={cellLabel(doi, chi, n)}>
        {n}
      </CellLink>
    </td>
  )
}

/** Bảng Đời × Chi (F21): hàng/cột sinh từ dữ liệu; bấm ô mở `/gia-pha` đã lọc. */
export function GenerationBranchMatrix({ members }: { members: readonly ThanhVien[] }) {
  const { dois, chis, hasNone, cells, rowTotal, colTotal, max } = useMemo(() => {
    const dois = distinctDoi(members)
    const chis = distinctChi(members)
    const cells = new Map<string, number>()
    const rowTotal = new Map<number, number>()
    const colTotal = new Map<string, number>()
    const bump = <K,>(map: Map<K, number>, key: K) => map.set(key, (map.get(key) ?? 0) + 1)
    for (const m of members) {
      const col = m.chi ?? CHI_NONE
      bump(cells, `${m.doi}|${col}`)
      bump(rowTotal, m.doi)
      bump(colTotal, col)
    }
    return { dois, chis, hasNone: colTotal.has(CHI_NONE), cells, rowTotal, colTotal, max: Math.max(...cells.values(), 1) }
  }, [members])
  const chiColors = useMemo(() => buildChiColors(members), [members])
  const columns = [...chis, ...(hasNone ? [CHI_NONE] : [])]

  return (
    <div>
      <p className="mb-2 text-sm text-fg-muted">Số người theo đời và chi. Bấm một ô để mở cây gia phả đã lọc theo đời và chi đó.</p>
      <div className="relative overflow-x-auto rounded-lg border border-border bg-surface shadow-xs">
      <table className="w-full border-collapse text-[15px]">
        <caption className="sr-only">
          Số người theo đời và chi. Bấm một ô để mở cây gia phả đã lọc theo đời và chi đó.
        </caption>
        <thead>
          <tr className="text-sm text-fg-muted">
            <th scope="col" className="sticky left-0 z-10 bg-surface px-3 py-2 text-left font-medium">
              Đời
            </th>
            {columns.map((c) => (
              <th key={c} scope="col" className="px-3 py-2 text-center font-medium whitespace-nowrap">
                <span className="inline-flex items-center justify-center gap-1.5">
                  <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: chiColor(chiColors, c === CHI_NONE ? null : c) }} />
                  {c === CHI_NONE ? 'Chưa xác định chi' : c}
                </span>
              </th>
            ))}
            <th scope="col" className="px-3 py-2 text-center font-semibold text-fg">
              Tổng
            </th>
          </tr>
        </thead>
        <tbody>
          {dois.map((d) => (
            <tr key={d}>
              <th scope="row" className="sticky left-0 z-10 border-t border-border bg-surface px-3 py-2 text-left font-medium whitespace-nowrap">
                Đời {d}
              </th>
              {columns.map((c) => {
                const n = cells.get(`${d}|${c}`) ?? 0
                return <Cell key={c} doi={d} chi={c} n={n} tone={shade(n, max)} />
              })}
              <Cell doi={d} chi={null} n={rowTotal.get(d) ?? 0} tone="bg-surface-muted font-semibold" />
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="sticky left-0 z-10 border-t border-border-strong bg-surface px-3 py-2 text-left font-semibold">
              Tổng
            </th>
            {columns.map((c) => (
              <Cell key={c} doi={null} chi={c} n={colTotal.get(c) ?? 0} tone="bg-surface-muted font-semibold" />
            ))}
            <td className={`${numberCell} border-t border-border-strong px-3 py-2 text-center font-semibold`}>{members.length}</td>
          </tr>
        </tfoot>
      </table>
      </div>
    </div>
  )
}

