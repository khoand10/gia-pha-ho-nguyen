import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions } from '@headlessui/react'
import { Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { ThanhVien } from '../../types/family'
import { chiColor, describeMember, formatYears } from './treeModel'

interface TreeSearchProps {
  query: string
  onQueryChange: (q: string) => void
  results: ThanhVien[]
  chiColors: ReadonlyMap<string, string>
  onPick: (id: number) => void
  /** true: danh sách kết quả là dropdown nổi dưới ô tìm (mobile); false: danh sách nằm liền mạch (sidebar). */
  dropdown?: boolean
  /** Chèn giữa ô tìm và danh sách kết quả (bộ lọc ở sidebar). */
  children?: ReactNode
  hint?: string
}

/** Ô tìm tên + danh sách gợi ý điều hướng bằng mũi tên, Enter để chọn. */
export function TreeSearch({ query, onQueryChange, results, chiColors, onPick, dropdown = false, children, hint }: TreeSearchProps) {
  const [open, setOpen] = useState(true)
  const showList = dropdown ? open && query.trim() !== '' : true

  return (
    <Combobox<number | null>
      value={null}
      onChange={(id) => {
        if (id === null) return
        setOpen(false)
        onPick(id)
      }}
    >
      <div className={dropdown ? 'relative min-w-0 flex-1' : ''}>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-fg-muted" aria-hidden="true" />
          <ComboboxInput
            aria-label="Tìm thành viên theo tên"
            placeholder="Tìm theo tên…"
            autoComplete="off"
            displayValue={() => query}
            onChange={(e) => {
              setOpen(true)
              onQueryChange(e.target.value)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false)
            }}
            className="h-11 w-full rounded-md border border-border-strong bg-surface pr-3 pl-10 text-base text-fg placeholder:text-fg-muted lg:h-10"
          />
        </div>

        {!dropdown && children}

        {showList && !dropdown && results.length > 0 && (
          <p className="mt-4 px-1 text-sm font-medium text-fg-muted">Kết quả ({results.length})</p>
        )}
        {showList &&
          (results.length > 0 ? (
            <ComboboxOptions
              static
              aria-label="Kết quả tìm kiếm"
              className={
                dropdown
                  ? 'absolute inset-x-0 top-full z-20 mt-1 max-h-[50dvh] overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface py-1 shadow-md'
                  : 'mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain'
              }
            >
              {results.map((m) => (
                <ComboboxOption
                  key={m.id}
                  value={m.id}
                  className="flex min-h-11 cursor-pointer flex-col justify-center px-3 py-1.5 data-focus:bg-primary-soft"
                >
                  <span className="text-[15px] font-medium">{m.ho_ten}</span>
                  <span className="flex items-center gap-1.5 text-sm text-fg-muted tabular-nums">
                    <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: chiColor(chiColors, m.chi) }} />
                    {describeMember(m)}
                    {formatYears(m) && ` · ${formatYears(m)}`}
                  </span>
                </ComboboxOption>
              ))}
            </ComboboxOptions>
          ) : (
            hint && (
              <p
                role={query.trim() !== '' ? 'status' : undefined}
                className={dropdown ? 'absolute inset-x-0 top-full z-20 mt-1 rounded-lg border border-border bg-surface p-3 text-fg-muted shadow-md' : 'mt-3 px-1 text-fg-muted'}
              >
                {hint}
              </p>
            )
          ))}
      </div>
    </Combobox>
  )
}
