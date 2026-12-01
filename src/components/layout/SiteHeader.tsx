import { Link, NavLink } from 'react-router-dom'
import { clan } from '../../content/clan'
import { BrandMark } from './BrandMark'
import { MobileNav } from './MobileNav'
import { navItems } from './navItems'
import { ThemeToggle } from '../../theme/ThemeToggle'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:h-16 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 rounded-md transition-opacity duration-150 hover:opacity-80">
          <BrandMark className="size-8" />
          <span translate="no" className="font-serif text-lg font-semibold">{clan.name}</span>
        </Link>

        <div className="flex items-center gap-1 md:gap-6">
          <nav aria-label="Điều hướng chính" className="hidden md:block">
            <ul className="flex items-center gap-8">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `relative flex h-16 items-center text-[15px] font-medium transition-colors duration-150 ${
                        isActive
                          ? 'text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary'
                          : 'text-fg-muted hover:text-fg'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <ThemeToggle />
          <MobileNav />
        </div>
      </div>
    </header>
  )
}
