// Model sau khi parse — xem docs/DATA_SCHEMA.md §7.

export type GioiTinh = 'MALE' | 'FEMALE' | 'UNKNOWN'

export interface ThanhVien {
  id: number
  ho_ten: string
  gioi_tinh: GioiTinh
  doi: number
  cha_id: number | null
  me_id: number | null
  /** Không hardcode danh sách chi: giá trị lấy nguyên văn từ Sheet. */
  chi: string | null
  thu_tu_sinh: number | null
  thu_tu_hien_thi: number | null
  nam_sinh: number | null
  nam_mat: number | null
  anh: string | null
  tieu_su: string | null
  ngay_gio: string | null
}

export interface HonNhan {
  chong_id: number
  vo_id: number
}

export type SheetTab = 'Members' | 'Marriages'

export interface DataIssue {
  level: 'error' | 'warning'
  tab: SheetTab
  /** Số dòng trong Google Sheets (dòng tiêu đề là 1). */
  row?: number
  column?: string
  message: string
  /** Thành viên liên quan (để đánh dấu trên cây), nếu xác định được. */
  memberIds?: number[]
}

export interface FamilyData {
  members: ThanhVien[]
  marriages: HonNhan[]
  warnings: DataIssue[]
}

export type ValidationResult =
  | { ok: true; data: FamilyData }
  | { ok: false; errors: DataIssue[]; warnings: DataIssue[] }
