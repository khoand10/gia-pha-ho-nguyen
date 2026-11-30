import { CalendarHeart, ChevronRight, CircleHelp, LocateFixed, Mars, Venus } from 'lucide-react'
import { Fragment, useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { FamilyData, ThanhVien } from '../../types/family'
import { buildFamilyGraph, compareSiblings, parentIds, type FamilyGraph } from '../../utils/genealogy'
import { ancestorChain, buildChiColors, chiColor, describeMember, formatYears, genderLabel } from '../family-tree/treeModel'

function GenderIcon({ gender }: { gender: ThanhVien['gioi_tinh'] }) {
  const Icon = gender === 'MALE' ? Mars : gender === 'FEMALE' ? Venus : CircleHelp
  return <Icon role="img" aria-label={genderLabel(gender)} className="size-4 shrink-0 text-fg-muted" strokeWidth={1.75} />
}

/** Thẻ người thân: bấm để đổi trọng tâm. */
function PersonCard({ m, colors }: { m: ThanhVien; colors: ReadonlyMap<string, string> }) {
  const years = formatYears(m)
  return (
    <Link
      to={`/thanh-vien/${m.id}`}
      className="flex min-h-14 flex-col gap-0.5 rounded-lg border border-border bg-surface px-4 py-3 shadow-xs transition-colors duration-150 hover:bg-surface-muted"
    >
      <span className="flex items-center gap-2 text-base font-semibold wrap-break-word">
        <GenderIcon gender={m.gioi_tinh} />
        {m.ho_ten}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 text-[15px] text-fg-muted">
        <span aria-hidden="true" className="inline-block size-2.5 rounded-full" style={{ backgroundColor: chiColor(colors, m.chi) }} />
        <span>{describeMember(m)}</span>
        {years && <span className="tabular-nums">· {years}</span>}
      </span>
    </Link>
  )
}

function Group({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="text-sm font-semibold tracking-wide text-fg-muted uppercase">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Cards({ people, colors }: { people: ThanhVien[]; colors: ReadonlyMap<string, string> }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {people.map((p) => (
        <li key={p.id}>
          <PersonCard m={p} colors={colors} />
        </li>
      ))}
    </ul>
  )
}

/** Con theo vợ/chồng: chỉ nhóm khi có nhiều hơn một vợ/chồng; người còn lại xếp vào nhóm riêng. */
function childGroups(graph: FamilyGraph, m: ThanhVien): { key: string; title: string | null; people: ThanhVien[] }[] {
  const kids = (graph.children.get(m.id) ?? []).map((id) => graph.byId.get(id)!)
  const spouseIds = graph.spouses.get(m.id) ?? []
  if (spouseIds.length <= 1 || kids.length === 0) return kids.length ? [{ key: 'all', title: null, people: kids }] : []
  const otherParent = (c: ThanhVien) => (c.cha_id === m.id ? c.me_id : c.cha_id)
  const groups = spouseIds.map((sid) => ({
    key: String(sid),
    title: `Với ${graph.byId.get(sid)?.ho_ten ?? ''}`,
    people: kids.filter((c) => otherParent(c) === sid),
  }))
  const rest = kids.filter((c) => !spouseIds.includes(otherParent(c) ?? -1))
  if (rest.length) groups.push({ key: 'rest', title: 'Chưa rõ vợ/chồng', people: rest })
  return groups.filter((g) => g.people.length > 0)
}

export function FamilyFocus({ data, member }: { data: FamilyData; member: ThanhVien }) {
  const graph = useMemo(() => buildFamilyGraph(data), [data])
  const colors = useMemo(() => buildChiColors(data.members), [data.members])
  const m = member

  const get = (ids: number[]) => ids.map((id) => graph.byId.get(id)).filter((x): x is ThanhVien => x !== undefined)
  const parents = get(parentIds(graph, m.id))
  const spouses = get(graph.spouses.get(m.id) ?? [])
  const kidGroups = childGroups(graph, m)
  // Anh chị em: cùng cha hoặc cùng mẹ (theo cha_id/me_id), không gồm chính người này.
  const siblings = useMemo(() => {
    const ids = new Set(parentIds(graph, m.id).flatMap((p) => graph.children.get(p) ?? []))
    ids.delete(m.id)
    return get([...ids]).sort(compareSiblings)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, m.id])
  const chain = get(ancestorChain(graph, m.id))

  const info: { label: string; value: ReactNode }[] = [{ label: 'Giới tính', value: genderLabel(m.gioi_tinh) }]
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
    <div className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-8 lg:py-12">
      <nav aria-label="Tổ tiên">
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[15px] text-fg-muted">
          <li className="flex items-center gap-1">
            <Link to="/thanh-vien" className="inline-flex min-h-11 items-center rounded-md px-1 underline-offset-2 hover:text-fg hover:underline lg:min-h-8">
              Thành viên
            </Link>
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          </li>
          {chain.length > 2 && (
            <li aria-hidden="true" className="flex items-center gap-1 md:hidden">
              …<ChevronRight className="size-4 shrink-0" />
            </li>
          )}
          {chain.map((a, i) => (
            <li key={a.id} className={`items-center gap-1 ${i < chain.length - 2 ? 'hidden md:flex' : 'flex'}`}>
              <Link to={`/thanh-vien/${a.id}`} className="inline-flex min-h-11 items-center rounded-md px-1 underline-offset-2 hover:text-fg hover:underline lg:min-h-8">
                {a.ho_ten}
              </Link>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </li>
          ))}
          <li aria-current="page" className="font-medium text-fg">
            {m.ho_ten}
          </li>
        </ol>
      </nav>

      {parents.length > 0 && (
        <Group title="Cha mẹ" id="fam-parents">
          <Cards people={parents} colors={colors} />
        </Group>
      )}

      <section aria-labelledby="fam-focus" className="mt-8">
        <div className={`grid gap-3 ${spouses.length > 0 ? 'lg:grid-cols-[3fr_2fr]' : ''}`}>
          <div className="rounded-xl border-2 border-primary bg-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 id="fam-focus" className="font-serif text-2xl leading-tight font-semibold wrap-break-word">
                  {m.ho_ten}
                </h1>
                <p className="mt-1 flex items-center gap-2 text-fg-muted">
                  <span aria-hidden="true" className="inline-block size-2.5 rounded-full" style={{ backgroundColor: chiColor(colors, m.chi) }} />
                  {describeMember(m)}
                </p>
              </div>
              <Link
                to={`/gia-pha?id=${m.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-4 text-[15px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover lg:h-10"
              >
                <LocateFixed className="size-5" aria-hidden="true" />
                Xem trên cây
              </Link>
            </div>
            <dl className="mt-4 divide-y divide-border border-y border-border">
              {info.map((row) => (
                <div key={row.label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-fg-muted">{row.label}</dt>
                  <dd className="text-right font-medium tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          {spouses.length > 0 && (
            <section aria-labelledby="fam-spouses">
              <h2 id="fam-spouses" className="text-sm font-semibold tracking-wide text-fg-muted uppercase">
                Vợ/Chồng
              </h2>
              <ul className="mt-3 grid gap-2">
                {spouses.map((s) => (
                  <li key={s.id}>
                    <PersonCard m={s} colors={colors} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>

      {kidGroups.length > 0 && (
        <Group title="Con" id="fam-children">
          <div className="space-y-5">
            {kidGroups.map((g) => (
              <Fragment key={g.key}>
                <div>
                  {g.title && <h3 className="mb-2 font-sans text-base font-semibold wrap-break-word">{g.title}</h3>}
                  <Cards people={g.people} colors={colors} />
                </div>
              </Fragment>
            ))}
          </div>
        </Group>
      )}

      {siblings.length > 0 && (
        <Group title="Anh chị em" id="fam-siblings">
          <Cards people={siblings} colors={colors} />
        </Group>
      )}
    </div>
  )
}
