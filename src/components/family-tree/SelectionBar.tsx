import { FileText, X } from 'lucide-react'
import type { ThanhVien } from '../../types/family'
import { describeMember } from './treeModel'

interface SelectionBarProps {
  member: ThanhVien
  onOpenProfile: () => void
  onClear: () => void
}

/** Thanh nổi trên canvas khi đang chọn một người: xem hồ sơ hoặc bỏ chọn. */
export function SelectionBar({ member, onOpenProfile, onClear }: SelectionBarProps) {
  return (
    <div
      role="status"
      className="absolute inset-x-3 top-3 z-10 mx-auto flex max-w-md items-center gap-1 rounded-lg border border-border bg-surface py-1 pr-1 pl-3 shadow-md"
    >
      <p className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{member.ho_ten}</span>
        <span className="block truncate text-xs text-fg-muted">{describeMember(member)}</span>
      </p>
      <button
        type="button"
        onClick={onOpenProfile}
        className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[15px] font-medium text-primary transition-colors duration-150 hover:bg-primary-soft lg:h-10"
      >
        <FileText className="size-4" aria-hidden="true" />
        Hồ sơ
      </button>
      <button
        type="button"
        onClick={onClear}
        aria-label="Bỏ chọn"
        title="Bỏ chọn (Esc)"
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg transition-colors duration-150 hover:bg-surface-muted lg:size-10"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}
