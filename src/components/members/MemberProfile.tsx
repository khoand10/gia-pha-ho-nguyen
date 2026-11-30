import { CalendarHeart, CircleHelp, LocateFixed, Mars, Venus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ThanhVien } from '../../types/family'
import type { FamilyGraph } from '../../utils/genealogy'
import { Sheet } from '../layout/Sheet'
import { describeMember, genderLabel, initialOf } from '../family-tree/treeModel'

interface MemberProfileProps {
  open: boolean
  personId: number | null
  graph: FamilyGraph
  onClose: () => void
  /** Bấm một người thân: chuyển sang hồ sơ người đó. */
  onSelect: (id: number) => void
  /** Có thì hiện nút "Xem trên cây". */
  onViewOnTree?: (id: number) => void
}

const GenderIcon = ({ gender }: { gender: ThanhVien['gioi_tinh'] }) => {
  const Icon = gender === 'MALE' ? Mars : gender === 'FEMALE' ? Venus : CircleHelp
  return <Icon role="img" aria-label={genderLabel(gender)} className="size-3.5 text-fg-muted" strokeWidth={1.75} />
}

const Avatar = ({ name, className }: { name: string; className: string }) => (
  <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-surface-muted font-semibold text-fg-muted ${className}`}>
    {initialOf(name)}
  </span>
)

/** Hồ sơ thành viên (slide-over desktop / bottom sheet mobile). Không hiển thị tiểu sử. */
export function MemberProfile({ open, personId, graph, onClose, onSelect, onViewOnTree }: MemberProfileProps) {
  const m = personId === null ? undefined : graph.byId.get(personId)
  if (!m) return null

  const byIds = (ids: number[]) => ids.map((id) => graph.byId.get(id)).filter((x): x is ThanhVien => x !== undefined)
  const [father, mother] = [m.cha_id, m.me_id].map((id) => (id !== null ? graph.byId.get(id) : undefined))
  const groups: { label: string; people: ThanhVien[] }[] = [
    { label: 'Cha', people: father ? [father] : [] },
    { label: 'Mẹ', people: mother ? [mother] : [] },
    { label: 'Vợ/Chồng', people: byIds(graph.spouses.get(m.id) ?? []) },
    { label: 'Con', people: byIds(graph.children.get(m.id) ?? []) },
  ].filter((g) => g.people.length > 0)

  // Trường trống thì ẩn dòng, không bịa giá trị.
  const info: { label: string; value: ReactNode }[] = []
  if (m.nam_sinh !== null) info.push({ label: 'Năm sinh', value: m.nam_sinh })
  if (m.nam_mat !== null) info.push({ label: 'Năm mất', value: m.nam_mat })
  if (m.ngay_gio)
    info.push({
      label: 'Ngày giỗ',
      value: (
        <span className="inline-flex items-center gap-1.5">
          <CalendarHeart className="size-4 text-fg-muted" aria-hidden="true" />
          {m.ngay_gio}
        </span>
      ),
    })
  if (m.thu_tu_sinh !== null) info.push({ label: 'Thứ tự sinh', value: m.thu_tu_sinh })

  return (
    <Sheet open={open} onClose={onClose} title={m.ho_ten} slideOver>
      <div className="flex items-center gap-4">
        <Avatar name={m.ho_ten} className="size-20 text-3xl" />
        <div className="min-w-0 text-fg-muted">
          <p className="flex items-center gap-1.5">
            <GenderIcon gender={m.gioi_tinh} />
            {describeMember(m)}
          </p>
          {onViewOnTree && (
            <button
              type="button"
              onClick={() => onViewOnTree(m.id)}
              className="mt-2 inline-flex h-11 cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-[15px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover lg:h-10"
            >
              <LocateFixed className="size-5" aria-hidden="true" />
              Xem trên cây
            </button>
          )}
          <Link to={`/thanh-vien/${m.id}`} className="mt-2 ml-0 inline-flex min-h-11 items-center text-[15px] font-medium text-primary underline underline-offset-2 hover:text-primary-hover">
            Xem gia đình
          </Link>
        </div>
      </div>

      <section aria-labelledby="profile-info" className="mt-6">
        <h3 id="profile-info" className="text-sm font-semibold text-fg-muted">
          Thông tin
        </h3>
        {info.length > 0 ? (
          <dl className="mt-2 divide-y divide-border border-y border-border">
            {info.map((row) => (
              <div key={row.label} className="flex justify-between gap-4 py-3">
                <dt className="text-fg-muted">{row.label}</dt>
                <dd className="text-right font-medium tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-2 text-fg-muted">Chưa có thông tin</p>
        )}
      </section>

      {groups.length > 0 && (
        <section aria-labelledby="profile-relations" className="mt-6">
          <h3 id="profile-relations" className="text-sm font-semibold text-fg-muted">
            Quan hệ
          </h3>
          <div className="mt-2 space-y-4">
            {groups.map((g) => (
              <div key={g.label}>
                <p className="text-sm text-fg-muted">{g.label}</p>
                <ul className="mt-1.5 flex flex-wrap gap-2">
                  {g.people.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(p.id)}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface py-1 pr-4 pl-1.5 text-left transition-colors duration-150 hover:bg-surface-muted"
                      >
                        <Avatar name={p.ho_ten} className="size-8 text-sm" />
                        <span>{p.ho_ten}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </Sheet>
  )
}
