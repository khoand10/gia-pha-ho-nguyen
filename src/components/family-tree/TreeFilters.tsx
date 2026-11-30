import { Label, Radio, RadioGroup } from '@headlessui/react'
import { useId } from 'react'
import { chiColor, type TreeFilter } from './treeModel'

interface TreeFiltersProps {
  doiOptions: number[]
  chiOptions: string[]
  chiColors: ReadonlyMap<string, string>
  filter: TreeFilter
  onChange: (filter: TreeFilter) => void
}

const ALL = '__all__'

function ChiOption({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <Radio
      value={value}
      className="group flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 transition-colors duration-150 hover:bg-surface-muted data-checked:bg-primary-soft lg:min-h-9"
    >
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface group-data-checked:border-primary"
      >
        <span className="size-2 rounded-full bg-primary opacity-0 group-data-checked:opacity-100" />
      </span>
      {color && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />}
      <Label className="cursor-pointer text-[15px]">{label}</Label>
    </Radio>
  )
}

/** Lọc đời (select) và chi (radio) — tùy chọn sinh từ dữ liệu. */
export function TreeFilters({ doiOptions, chiOptions, chiColors, filter, onChange }: TreeFiltersProps) {
  const doiId = useId()
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={doiId} className="text-sm font-medium text-fg-muted">
          Đời
        </label>
        <select
          id={doiId}
          value={filter.doi ?? ''}
          onChange={(e) => onChange({ ...filter, doi: e.target.value === '' ? null : Number(e.target.value) })}
          className="mt-1 h-11 w-full cursor-pointer rounded-md border border-border-strong bg-surface px-3 text-base text-fg lg:h-10"
        >
          <option value="">Tất cả</option>
          {doiOptions.map((d) => (
            <option key={d} value={d}>
              Đời {d}
            </option>
          ))}
        </select>
      </div>

      <RadioGroup
        value={filter.chi ?? ALL}
        onChange={(v: string) => onChange({ ...filter, chi: v === ALL ? null : v })}
        aria-label="Chi"
      >
        <Label as="p" className="text-sm font-medium text-fg-muted">
          Chi
        </Label>
        <div className="mt-1 space-y-0.5">
          <ChiOption value={ALL} label="Tất cả" />
          {chiOptions.map((chi) => (
            <ChiOption key={chi} value={chi} label={chi} color={chiColor(chiColors, chi)} />
          ))}
        </div>
      </RadioGroup>
    </div>
  )
}
