import { pageTitle } from '../content/clan'
import { useFamilyData } from '../data/familyDataContext'
import { DataErrorAlert, EmptyState, TreeSkeleton } from '../components/family-tree/DataStates'
import { FamilyTreeView } from '../components/family-tree/FamilyTreeView'

export default function Genealogy() {
  const family = useFamilyData()
  const { data, status } = family

  return (
    <>
      <title>{pageTitle('Cây gia phả')}</title>
      <h1 className="sr-only">Cây gia phả</h1>
      {data ? (
        data.members.length === 0 ? (
          <EmptyState />
        ) : (
          <FamilyTreeView data={data} family={family} />
        )
      ) : status === 'error' ? (
        <DataErrorAlert loadError={family.loadError} issues={family.dataErrors} refreshing={family.refreshing} onRetry={family.refresh} />
      ) : (
        <TreeSkeleton />
      )}
    </>
  )
}
