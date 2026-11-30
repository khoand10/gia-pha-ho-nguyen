import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LoadError, loadFamilyData } from '../services/sheets'
import type { DataIssue, FamilyData } from '../types/family'
import { FamilyDataContext, type FamilyDataState } from './familyDataContext'

interface InternalState {
  data: FamilyData | null
  loadError: string | null
  dataErrors: DataIssue[]
  inFlight: boolean
  loadedAt: Date | null
}

// Tải một lần cho toàn app; chỉ thay dữ liệu khi cả hai CSV tải xong và hợp lệ.
export function FamilyDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<InternalState>({
    data: null,
    loadError: null,
    dataErrors: [],
    inFlight: true,
    loadedAt: null,
  })
  const controller = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    controller.current?.abort()
    const ac = new AbortController()
    controller.current = ac
    setState((s) => ({ ...s, inFlight: true }))
    try {
      const result = await loadFamilyData(ac.signal)
      if (ac.signal.aborted) return
      setState((s) =>
        result.ok
          ? { data: result.data, loadError: null, dataErrors: [], inFlight: false, loadedAt: new Date() }
          : { ...s, loadError: null, dataErrors: result.errors, inFlight: false },
      )
    } catch (e) {
      if (ac.signal.aborted) return
      const message = e instanceof LoadError ? e.message : 'Đã xảy ra lỗi khi tải dữ liệu.'
      setState((s) => ({ ...s, loadError: message, dataErrors: [], inFlight: false }))
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ hệ thống ngoài khi mount
    void load()
    return () => controller.current?.abort()
  }, [load])

  const value = useMemo<FamilyDataState>(() => {
    const hasError = state.loadError !== null || state.dataErrors.length > 0
    const status = state.data ? 'ready' : state.inFlight ? 'loading' : hasError ? 'error' : 'loading'
    return {
      data: state.data,
      status,
      loadError: state.loadError,
      dataErrors: state.dataErrors,
      refreshing: state.inFlight && state.data !== null,
      loadedAt: state.loadedAt,
      refresh: () => void load(),
    }
  }, [state, load])

  return <FamilyDataContext.Provider value={value}>{children}</FamilyDataContext.Provider>
}
