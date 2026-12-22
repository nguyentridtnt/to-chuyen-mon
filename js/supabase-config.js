/**
 * CẤU HÌNH KẾT NỐI SUPABASE DÙNG CHUNG CHO CẢ TỔ
 * --------------------------------------------------------------------------
 * Cách điền nhanh (chỉ cần làm 1 lần trước khi đẩy lên GitHub / Netlify):
 * 1. Vào https://supabase.com -> Mở Project của tổ -> Project Settings -> API
 * 2. Dán Project URL và anon public key vào 2 dòng bên dưới.
 * 3. Nếu để trống, ứng dụng vẫn chạy mượt ở Chế độ Dùng thử cục bộ (localStorage)
 *    hoặc cho phép giáo viên nhập URL/Key ngay trong mục "Thiết lập & Supabase".
 */
window.TCM_SUPABASE_DEFAULTS = {
  url: 'sb_publishable_FSppZ2b5ZU8tJUoEIYmFZg_N3vIL3G9',      // Ví dụ: 'https://abcdefghijklm.supabase.co'
  anonKey: 'sb_publishable_FSppZ2b5ZU8tJUoEIYmFZg_N3vIL3G9'   // Ví dụ: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
};
