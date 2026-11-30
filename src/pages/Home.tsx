import { ArrowRight, CalendarDays, Network, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ClanOverview } from '../components/home/ClanOverview'
import { DrumPattern } from '../components/layout/DrumPattern'
import { clan, pageTitle } from '../content/clan'

const entries: { to: string; title: string; description: string; icon: LucideIcon }[] = [
  {
    to: '/gia-pha',
    title: 'Cây gia phả',
    description: 'Xem sơ đồ các đời, lọc theo chi và tìm vị trí của từng người.',
    icon: Network,
  },
  {
    to: '/thanh-vien',
    title: 'Thành viên',
    description: 'Tra cứu thành viên theo tên, xem thông tin và quan hệ gia đình.',
    icon: Users,
  },
  {
    to: '/su-kien',
    title: 'Sự kiện',
    description: 'Các hoạt động của dòng họ như giỗ tổ, họp họ.',
    icon: CalendarDays,
  },
]

const buttonBase =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-[15px] font-medium transition-colors duration-150 md:h-10'

export default function Home() {
  return (
    <>
      <title>{pageTitle()}</title>

      <section className="relative isolate overflow-hidden">
        <DrumPattern className="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[560px] -translate-x-1/2 -translate-y-1/2 text-accent-line opacity-[0.07] mask-radial-from-40% mask-radial-to-70% md:size-[820px]" />
        <div className="mx-auto max-w-3xl px-4 py-20 text-center md:py-32 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.08em] text-accent-text uppercase">Gia phả dòng họ</p>
          <h1 translate="no" className="mt-3 text-[34px] leading-[1.15] font-semibold md:text-[44px]">{clan.name}</h1>
          <div aria-hidden="true" className="mx-auto mt-5 h-px w-12 bg-accent-line" />
          {clan.intro && <p className="mx-auto mt-5 max-w-prose text-lg/relaxed text-fg-muted">{clan.intro}</p>}
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/gia-pha" className={`${buttonBase} bg-primary text-on-primary hover:bg-primary-hover`}>
              Xem cây gia phả
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/thanh-vien"
              className={`${buttonBase} border border-border-strong bg-surface text-fg hover:bg-surface-muted`}
            >
              Tìm thành viên
            </Link>
          </div>
        </div>
      </section>

      <ClanOverview />

      <section aria-labelledby="explore-heading" className="mx-auto w-full max-w-6xl px-4 pb-24 lg:px-8">
        <h2 id="explore-heading" className="sr-only">
          Khám phá
        </h2>
        <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
          {entries.map(({ to, title, description, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="group flex h-full flex-col rounded-lg border border-border bg-surface p-6 shadow-xs transition duration-150 hover:border-border-strong hover:shadow-sm"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-fg-muted">{description}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-primary">
                  Xem
                  <ArrowRight
                    className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
