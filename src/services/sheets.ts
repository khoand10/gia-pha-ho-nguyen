// Tải Published CSV của Google Sheets — docs/ARCHITECTURE.md §4.1.

import type { ValidationResult } from '../types/family'
import { validateFamilyData } from '../utils/validate'

export class LoadError extends Error {}

async function fetchCsv(url: string, label: string, signal?: AbortSignal): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, { cache: 'no-store', signal })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new LoadError(`Không kết nối được tới Google Sheets (tab ${label}). Kiểm tra mạng rồi thử lại.`)
  }
  if (!res.ok) throw new LoadError(`Google Sheets trả về lỗi ${res.status} khi tải tab ${label}.`)
  return res.text()
}

/** Tải cả hai tab rồi kiểm tra. Ném LoadError nếu thiếu cấu hình hoặc lỗi mạng. */
export async function loadFamilyData(signal?: AbortSignal): Promise<ValidationResult> {
  const membersUrl = import.meta.env.VITE_MEMBERS_CSV_URL
  const marriagesUrl = import.meta.env.VITE_MARRIAGES_CSV_URL
  if (!membersUrl || !marriagesUrl)
    throw new LoadError('Chưa cấu hình VITE_MEMBERS_CSV_URL / VITE_MARRIAGES_CSV_URL.')

  const [members, marriages] = await Promise.all([
    fetchCsv(membersUrl, 'Members', signal),
    fetchCsv(marriagesUrl, 'Marriages', signal),
  ])
  return validateFamilyData(members, marriages)
}
