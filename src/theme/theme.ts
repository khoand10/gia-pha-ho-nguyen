import { useSyncExternalStore } from 'react'

/** Chế độ màu (F24). Người dùng chưa chọn (localStorage trống) thì theo cài đặt máy. */
export type Theme = 'light' | 'dark'

// Phải khớp với script chống nháy trong index.html.
const STORAGE_KEY = 'theme'
const THEME_COLOR: Record<Theme, string> = { light: '#FAF7F2', dark: '#16130F' }

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

/** Lựa chọn đã lưu, hoặc null nếu chưa chọn. */
function readPref(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

let pref = readPref()

function resolve(): Theme {
  return pref ?? (darkQuery.matches ? 'dark' : 'light')
}

function apply() {
  const theme = resolve()
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
  listeners.forEach((l) => l())
}

darkQuery.addEventListener('change', () => {
  if (pref === null) apply()
})

// Đồng bộ khi đổi chế độ ở tab khác.
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY && e.key !== null) return
  pref = readPref()
  apply()
})

export function setTheme(next: Theme) {
  pref = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn đổi trong phiên hiện tại.
  }
  apply()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, resolve)
  return { theme, setTheme }
}
