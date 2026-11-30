// Bộ dữ liệu GIẢ (tên giả) cho unit test — không dùng dữ liệu thật của dòng họ.
// 8 đời, 3 chi, có: một người 2 đời vợ, con chỉ biết cha, người không có cha mẹ/vợ chồng, con gái không lập gia đình.

export const MEMBER_HEADER =
  'id,ho_ten,gioi_tinh,doi,cha_id,me_id,chi,thu_tu_sinh,thu_tu_hien_thi,nam_sinh,nam_mat,anh,tieu_su,ngay_gio'

const GIVEN = ['An', 'Bình', 'Cường', 'Dũng', 'Đức', 'Giang', 'Hải', 'Hùng', 'Khang', 'Lâm', 'Minh', 'Nam', 'Phúc', 'Quang', 'Sơn', 'Tâm']

interface Row {
  id: number
  ho_ten: string
  gioi_tinh: 'MALE' | 'FEMALE' | 'UNKNOWN'
  doi: number
  cha_id?: number
  me_id?: number
  chi?: string
  thu_tu_sinh?: number
  nam_sinh?: number
  nam_mat?: number
}

export function buildSyntheticFamily() {
  const rows: Row[] = []
  const marriages: [number, number][] = []
  let next = 1
  const name = (male: boolean) => `${male ? 'Nguyễn Văn' : 'Trần Thị'} Giả ${GIVEN[next % GIVEN.length]} ${next}`
  const add = (r: Omit<Row, 'id' | 'ho_ten'> & { ho_ten?: string }) => {
    const id = next++
    rows.push({ id, ho_ten: r.ho_ten ?? name(r.gioi_tinh === 'MALE'), ...r })
    return id
  }
  const marry = (husband: number, chi: string | undefined, doi: number) => {
    const wife = add({ gioi_tinh: 'FEMALE', doi, chi })
    marriages.push([husband, wife])
    return wife
  }

  // Đời 1: cặp thủy tổ, không thuộc chi.
  const root = add({ gioi_tinh: 'MALE', doi: 1, nam_sinh: 1700, nam_mat: 1770 })
  const rootWife = marry(root, undefined, 1)

  // Đời 2: ba con trai lập ba chi.
  for (let c = 1; c <= 3; c++) {
    const chi = `Chi ${c}`
    let father = add({ gioi_tinh: 'MALE', doi: 2, cha_id: root, me_id: rootWife, chi, thu_tu_sinh: c })
    let mother = marry(father, chi, 2)

    for (let doi = 3; doi <= 8; doi++) {
      const son = add({ gioi_tinh: 'MALE', doi, cha_id: father, me_id: mother, chi, thu_tu_sinh: 1 })
      add({ gioi_tinh: 'FEMALE', doi, cha_id: father, me_id: mother, chi, thu_tu_sinh: 2 })
      if (doi === 8) break
      const wife = marry(son, chi, doi)

      if (c === 1 && doi === 4) {
        // Một người có hai đời vợ; con với vợ thứ hai.
        const secondWife = marry(son, chi, doi)
        add({ gioi_tinh: 'MALE', doi: doi + 1, cha_id: son, me_id: secondWife, chi, thu_tu_sinh: 3 })
      }
      if (c === 2 && doi === 5) {
        // Con chỉ biết cha.
        add({ gioi_tinh: 'MALE', doi: doi + 1, cha_id: son, chi, thu_tu_sinh: 3 })
      }
      father = son
      mother = wife
    }
  }

  // Người không có cha mẹ và không có vợ/chồng trong dữ liệu.
  add({ gioi_tinh: 'FEMALE', doi: 3, chi: 'Chi 2', ho_ten: 'Lê Thị Đứng Riêng' })
  // Người không thuộc chi nào ở đời giữa.
  add({ gioi_tinh: 'UNKNOWN', doi: 4, ho_ten: 'Phạm Không Rõ' })

  const membersCsv = [
    MEMBER_HEADER,
    ...rows.map((r) =>
      [r.id, r.ho_ten, r.gioi_tinh, r.doi, r.cha_id ?? '', r.me_id ?? '', r.chi ?? '', r.thu_tu_sinh ?? '', '', r.nam_sinh ?? '', r.nam_mat ?? '', '', '', ''].join(','),
    ),
  ].join('\n')
  const marriagesCsv = ['chong_id,vo_id', ...marriages.map(([h, w]) => `${h},${w}`)].join('\n')
  return { membersCsv, marriagesCsv, rows, marriages }
}

/** Tạo CSV Members từ các dòng ngắn gọn cho test lỗi. */
export function membersCsv(...lines: string[]) {
  return [MEMBER_HEADER, ...lines].join('\n')
}
