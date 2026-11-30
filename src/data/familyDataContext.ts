import { createContext, useContext } from 'react'
import type { DataIssue, FamilyData } from '../types/family'

export interface FamilyDataState {
  /** Dữ liệu đã kiểm tra hợp lệ gần nhất; giữ nguyên khi lần làm mới sau bị lỗi. */
  data: FamilyData | null
  status: 'loading' | 'ready' | 'error'
  /** Lỗi tải mạng/cấu hình của lần tải gần nhất. */
  loadError: string | null
  /** Lỗi dữ liệu (chặn hiển thị) của lần tải gần nhất. */
  dataErrors: DataIssue[]
  refreshing: boolean
  loadedAt: Date | null
  refresh: () => void
}

export const FamilyDataContext = createContext<FamilyDataState | null>(null)

export function useFamilyData(): FamilyDataState {
  const ctx = useContext(FamilyDataContext)
  if (!ctx) throw new Error('useFamilyData phải dùng bên trong <FamilyDataProvider>.')
  return ctx
}
