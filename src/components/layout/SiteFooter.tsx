import { Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AUTHOR, clan } from '../../content/clan'
import { BrandMark } from './BrandMark'
import { navItems } from './navItems'

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center gap-2.5">
          <BrandMark className="size-7" />
          <span translate="no" className="font-serif text-base font-semibold">{clan.siteTitle}</span>
        </div>
        <nav aria-label="Liên kết cuối trang">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="inline-flex min-h-11 items-center text-sm text-fg-muted transition-colors duration-150 hover:text-fg md:min-h-0"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 py-4 text-sm text-fg-muted lg:px-8">
          <span>
            Thiết kế &amp; phát triển: <span className="font-medium text-fg">{AUTHOR.name}</span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <a
            href={`mailto:${AUTHOR.email}`}
            className="inline-flex min-h-11 items-center gap-1.5 break-all transition-colors duration-150 hover:text-fg md:min-h-0"
          >
            <Mail className="size-4 shrink-0" aria-hidden="true" />
            {AUTHOR.email}
          </a>
        </p>
      </div>
    </footer>
  )
}
