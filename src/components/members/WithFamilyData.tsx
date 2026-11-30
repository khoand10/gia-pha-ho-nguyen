import type { ReactNode } from 'react'
import { useFamilyData } from '../../data/familyDataContext'
import type { FamilyData } from '../../types/family'
import { DataErrorAlert, EmptyState, TreeSkeleton } from '../family-tree/DataStates'

/** Xử lý trạng thái tải/lỗi/trống dùng chung; khi có dữ liệu thì gọi children(data). */
export function WithFamilyData({ children }: { children: (data: FamilyData) => ReactNode }) {
  const family = useFamilyData()
  const { data, status } = family
  if (data) return data.members.length === 0 ? <EmptyState /> : <>{children(data)}</>
  if (status === 'error')
    return <DataErrorAlert loadError={family.loadError} issues={family.dataErrors} refreshing={family.refreshing} onRetry={family.refresh} />
  return <TreeSkeleton />
}
