import { MemberDirectory } from '../components/members/MemberDirectory'
import { WithFamilyData } from '../components/members/WithFamilyData'
import { pageTitle } from '../content/clan'

export default function Members() {
  return (
    <>
      <title>{pageTitle('Thành viên')}</title>
      <WithFamilyData>{(data) => <MemberDirectory data={data} />}</WithFamilyData>
    </>
  )
}
