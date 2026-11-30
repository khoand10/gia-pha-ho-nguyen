import { Link, useParams } from 'react-router-dom'
import { FamilyFocus } from '../components/members/FamilyFocus'
import { WithFamilyData } from '../components/members/WithFamilyData'
import { pageTitle } from '../content/clan'

export default function MemberFamily() {
  const { id } = useParams()
  const memberId = /^\d+$/.test(id ?? '') ? Number(id) : NaN

  return (
    <WithFamilyData>
      {(data) => {
        const member = data.members.find((m) => m.id === memberId)
        if (!member)
          return (
            <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
              <title>{pageTitle('Không tìm thấy thành viên')}</title>
              <h1 className="text-[28px] leading-tight font-semibold">Không tìm thấy thành viên</h1>
              <p className="mt-3 text-fg-muted">Thành viên này không có trong dữ liệu hiện tại.</p>
              <Link
                to="/thanh-vien"
                className="mt-6 inline-flex h-11 items-center rounded-md bg-primary px-4 text-[15px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover"
              >
                Về danh bạ thành viên
              </Link>
            </div>
          )
        return (
          <>
            <title>{pageTitle(member.ho_ten)}</title>
            <FamilyFocus data={data} member={member} />
          </>
        )
      }}
    </WithFamilyData>
  )
}
