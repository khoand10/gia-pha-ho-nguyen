import { Moon, Sun } from 'lucide-react'
import { useTheme } from './theme'

/** Nút chuyển Sáng ↔ Tối trên header (F24). Icon chỉ chế độ sẽ chuyển sang. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const dark = theme === 'dark'
  const label = dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
  const Icon = dark ? Sun : Moon

  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={label}
      title={label}
      className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-fg-muted transition-colors duration-150 hover:bg-surface-muted hover:text-fg md:size-10"
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  )
}
