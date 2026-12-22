window.TCM = window.TCM || {};

(function () {
  const LS_DATA_KEY = 'tcm360_data_v1';
  const LS_SB_KEY = 'tcm360_supabase_cfg_v1';

  const TABLE_MAP = {
    teachers: 'tcm_teachers',
    assignments: 'tcm_assignments',
    tasks: 'tcm_tasks',
    progress: 'tcm_progress',
    meetings: 'tcm_meetings',
    quality: 'tcm_quality',
    support_students: 'tcm_support_students'
  };

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2, 10);
  }

  function defaultData() {
    return {
      settings: {
        school_name: 'Trường PT DTNT tỉnh Tây Ninh',
        dept_name: 'Tổ Toán – Tin',
        leader_name: 'Nguyễn Minh Trí',
        school_year: '2026-2027',
        semester: 'Học kỳ 1',
        school_level: 'THPT',
        start_date: '2026-09-05',
        warn_due_days: 3,
        warn_meeting_days: 14,
        warn_fail_pct: 15,
        report_proposals: ''
      },
      teachers: [
        { id: uid(), code: 'GV01', full_name: 'Nguyễn Minh Trí', subject: 'Toán', position: 'Tổ trưởng', phone: '', qualification: 'ĐH Sư phạm Toán', note: 'Dữ liệu mẫu — có thể sửa/xóa' },
        { id: uid(), code: 'GV02', full_name: 'Trần Văn Bình', subject: 'Toán', position: 'Tổ phó', phone: '', qualification: 'ĐH Sư phạm Toán', note: '' },
        { id: uid(), code: 'GV03', full_name: 'Lê Thị Hương', subject: 'Tin học', position: 'GVCN', phone: '', qualification: 'ĐH Sư phạm Tin học', note: '' },
        { id: uid(), code: 'GV04', full_name: 'Phạm Văn Đức', subject: 'Toán', position: 'Thành viên', phone: '', qualification: 'ĐH Sư phạm Toán', note: '' }
      ],
      assignments: [
        { id: uid(), teacher_name: 'Nguyễn Minh Trí', subject: 'Toán', classes: '12A1, 11A2', weekly_periods: 17, position: 'Tổ trưởng', reduced_periods: 3, extra_periods: 0, note: '' },
        { id: uid(), teacher_name: 'Trần Văn Bình', subject: 'Toán', classes: '10A1, 10A2, 11A1', weekly_periods: 18, position: 'Tổ phó', reduced_periods: 1, extra_periods: 0, note: '' },
        { id: uid(), teacher_name: 'Lê Thị Hương', subject: 'Tin học', classes: '10A1–12A3', weekly_periods: 18, position: 'GVCN', reduced_periods: 4, extra_periods: 1, note: '' }
      ],
      tasks: [
        { id: uid(), code: 'CV001', title: 'Xây dựng kế hoạch giáo dục Tổ năm học 2026–2027', owner: 'Nguyễn Minh Trí', collaborators: 'Cả tổ', assigned_date: '2026-12-01', due_date: '2026-12-15', priority: 'Cao', deliverable: 'File kế hoạch tổ', evidence_url: '', status: 'Đang làm', progress: 75 },
        { id: uid(), code: 'CV002', title: 'Rà soát ma trận đề kiểm tra cuối kỳ 1 theo CV 7991', owner: 'Trần Văn Bình', collaborators: 'Phạm Văn Đức', assigned_date: '2026-12-10', due_date: '2026-12-23', priority: 'Cao', deliverable: 'Ma trận + Bản đặc tả', evidence_url: '', status: 'Đang làm', progress: 50 },
        { id: uid(), code: 'CV003', title: 'Tổng hợp danh sách học sinh cần phụ đạo HK1', owner: 'Lê Thị Hương', collaborators: 'GVCN các lớp', assigned_date: '2026-12-05', due_date: '2026-12-18', priority: 'Khẩn cấp', deliverable: 'Danh sách + kế hoạch', evidence_url: '', status: 'Chưa làm', progress: 0 },
        { id: uid(), code: 'CV004', title: 'Hoàn thiện ngân hàng câu hỏi ôn tập cuối kỳ', owner: 'Phạm Văn Đức', collaborators: 'Cả tổ', assigned_date: '2026-12-01', due_date: '2026-12-12', priority: 'Trung bình', deliverable: 'Kho câu hỏi', evidence_url: '', status: 'Hoàn thành', progress: 100 }
      ],
      progress: [
        { id: uid(), subject: 'Toán', grade: '12', class_name: '12A1', teacher_name: 'Nguyễn Minh Trí', week_num: 14, planned_content: 'Hệ tọa độ trong không gian Oxyz', actual_content: 'Đúng phân phối chương trình', planned_periods: 42, actual_periods: 42 },
        { id: uid(), subject: 'Toán', grade: '10', class_name: '10A1', teacher_name: 'Trần Văn Bình', week_num: 14, planned_content: 'Vectơ trong mặt phẳng', actual_content: 'Chậm 1 tiết do nghỉ lễ', planned_periods: 42, actual_periods: 41 },
        { id: uid(), subject: 'Tin học', grade: '11', class_name: '11A2', teacher_name: 'Lê Thị Hương', week_num: 14, planned_content: 'Cơ sở dữ liệu quan hệ SQL', actual_content: 'Vượt 1 tiết thực hành', planned_periods: 28, actual_periods: 29 }
      ],
      meetings: [
        { id: uid(), meeting_date: '2026-12-05', format: 'Trực tiếp', topic: 'Thống nhất ma trận đề kiểm tra cuối kỳ 1 chuẩn CV 7991', difficulties: 'Một số dạng câu Đúng–Sai cần rà kỹ mức độ từng ý', solutions: 'Phân công nhóm biên soạn phản biện chéo trước khi nộp', assignee: 'Cả tổ', deadline: '2026-12-20', evidence: 'Biên bản số 06/SHCM' }
      ],
      quality: [
        { id: uid(), class_name: '12A1', subject: 'Toán', total_students: 36, init_tot: 10, init_kha: 14, init_dat: 10, init_chuadat: 2, mid_tot: 12, mid_kha: 15, mid_dat: 8, mid_chuadat: 1, final_tot: 14, final_kha: 14, final_dat: 7, final_chuadat: 1 },
        { id: uid(), class_name: '10A1', subject: 'Toán', total_students: 38, init_tot: 6, init_kha: 12, init_dat: 14, init_chuadat: 6, mid_tot: 7, mid_kha: 13, mid_dat: 12, mid_chuadat: 6, final_tot: 8, final_kha: 13, final_dat: 10, final_chuadat: 7 },
        { id: uid(), class_name: '11A2', subject: 'Tin học', total_students: 35, init_tot: 18, init_kha: 12, init_dat: 5, init_chuadat: 0, mid_tot: 20, mid_kha: 11, mid_dat: 4, mid_chuadat: 0, final_tot: 22, final_kha: 10, final_dat: 3, final_chuadat: 0 }
      ],
      support_students: [
        { id: uid(), student_name: 'Trần Minh Khang', class_name: '10A1', subject: 'Toán', reason: 'Chưa đạt yêu cầu', support_plan: 'Phụ đạo 1 buổi/tuần + phiếu bài tập mức Biết–Hiểu', teacher_name: 'Trần Văn Bình', start_date: '2026-12-01', note: 'Theo dõi sát trước thi HK1' }
      ]
    };
  }

  let data = defaultData();
  let sbClient = null;
  let currentUser = null;
  let currentProfile = null;
  let mode = 'local'; // 'local' | 'cloud'

  function getSupabaseConfig() {
    const def = window.TCM_SUPABASE_DEFAULTS || { url: '', anonKey: '' };
    try {
      const saved = JSON.parse(localStorage.getItem(LS_SB_KEY) || '{}');
      return {
        url: (saved.url || def.url || '').trim(),
        anonKey: (saved.anonKey || def.anonKey || '').trim()
      };
    } catch (_) {
      return { url: (def.url || '').trim(), anonKey: (def.anonKey || '').trim() };
    }
  }

  function saveSupabaseConfig(url, anonKey) {
    localStorage.setItem(LS_SB_KEY, JSON.stringify({ url: (url || '').trim(), anonKey: (anonKey || '').trim() }));
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(LS_DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        data = { ...defaultData(), ...parsed, settings: { ...defaultData().settings, ...(parsed.settings || {}) } };
      }
    } catch (_) {
      data = defaultData();
    }
  }

  function saveLocal() {
    try {
      localStorage.setItem(LS_DATA_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  async function initSupabase() {
    const cfg = getSupabaseConfig();
    if (!cfg.url || !cfg.anonKey || !window.supabase) {
      sbClient = null;
      currentUser = null;
      currentProfile = null;
      mode = 'local';
      return { connected: false, reason: 'Chưa cấu hình URL / Anon Key' };
    }
    try {
      sbClient = window.supabase.createClient(cfg.url, cfg.anonKey);
      const { data: sessionRes } = await sbClient.auth.getSession();
      if (sessionRes && sessionRes.session && sessionRes.session.user) {
        currentUser = sessionRes.session.user;
        await fetchUserProfile();
        mode = 'cloud';
        await syncFromCloud();
        return { connected: true, loggedIn: true };
      }
      mode = 'local';
      return { connected: true, loggedIn: false };
    } catch (err) {
      sbClient = null;
      mode = 'local';
      return { connected: false, reason: err.message };
    }
  }

  async function fetchUserProfile() {
    if (!sbClient || !currentUser) return null;
    const { data: prof } = await sbClient
      .from('user_profiles')
      .select('*')
      .eq('id', currentUser.id)
      .single();
    currentProfile = prof || { id: currentUser.id, email: currentUser.email, full_name: currentUser.email, role: 'giao_vien' };
    return currentProfile;
  }

  async function signIn(email, password) {
    if (!sbClient) throw new Error('Chưa cấu hình kết nối Supabase trong mục Thiết lập.');
    const { data: res, error } = await sbClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    currentUser = res.user;
    await fetchUserProfile();
    mode = 'cloud';
    await syncFromCloud();
    return currentProfile;
  }

  async function signUp(email, password, fullName) {
    if (!sbClient) throw new Error('Chưa cấu hình kết nối Supabase trong mục Thiết lập.');
    const { data: res, error } = await sbClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    });
    if (error) throw error;
    if (res.session && res.user) {
      currentUser = res.user;
      await fetchUserProfile();
      mode = 'cloud';
      await syncFromCloud();
    }
    return res;
  }

  async function signOut() {
    if (sbClient) await sbClient.auth.signOut();
    currentUser = null;
    currentProfile = null;
    mode = 'local';
    loadLocal();
  }

  async function syncFromCloud() {
    if (!sbClient || !currentUser) return;
    const [setRes, tRes, aRes, tkRes, pRes, mRes, qRes, sRes] = await Promise.all([
      sbClient.from('tcm_settings').select('*').eq('id', 1).maybeSingle(),
      sbClient.from('tcm_teachers').select('*').order('created_at', { ascending: true }),
      sbClient.from('tcm_assignments').select('*').order('created_at', { ascending: true }),
      sbClient.from('tcm_tasks').select('*').order('due_date', { ascending: true }),
      sbClient.from('tcm_progress').select('*').order('week_num', { ascending: true }),
      sbClient.from('tcm_meetings').select('*').order('meeting_date', { ascending: false }),
      sbClient.from('tcm_quality').select('*').order('class_name', { ascending: true }),
      sbClient.from('tcm_support_students').select('*').order('created_at', { ascending: true })
    ]);
    if (setRes.data) data.settings = { ...defaultData().settings, ...setRes.data };
    if (tRes.data) data.teachers = tRes.data;
    if (aRes.data) data.assignments = aRes.data;
    if (tkRes.data) data.tasks = tkRes.data;
    if (pRes.data) data.progress = pRes.data;
    if (mRes.data) data.meetings = mRes.data;
    if (qRes.data) data.quality = qRes.data;
    if (sRes.data) data.support_students = sRes.data;
  }

  async function updateSettings(newSettings) {
    data.settings = { ...data.settings, ...newSettings };
    if (mode === 'cloud' && sbClient) {
      const payload = { ...data.settings, id: 1, updated_at: new Date().toISOString() };
      const { error } = await sbClient.from('tcm_settings').upsert(payload);
      if (error) throw error;
    } else {
      saveLocal();
    }
  }

  async function upsertRow(collection, item) {
    const clean = { ...item };
    if (!clean.id) clean.id = uid();

    if (collection === 'teachers' && !clean.code) {
      clean.code = 'GV' + String((data.teachers || []).length + 1).padStart(2, '0');
    }
    if (collection === 'tasks' && !clean.code) {
      clean.code = 'CV' + String((data.tasks || []).length + 1).padStart(3, '0');
    }

    if (mode === 'cloud' && sbClient) {
      const table = TABLE_MAP[collection];
      const payload = { ...clean };
      if (!payload.created_by && currentUser) payload.created_by = currentUser.id;
      const { data: saved, error } = await sbClient.from(table).upsert(payload).select().single();
      if (error) throw error;
      const idx = data[collection].findIndex(x => x.id === saved.id);
      if (idx >= 0) data[collection][idx] = saved;
      else data[collection].push(saved);
      return saved;
    } else {
      const idx = data[collection].findIndex(x => x.id === clean.id);
      if (idx >= 0) data[collection][idx] = clean;
      else data[collection].push(clean);
      saveLocal();
      return clean;
    }
  }

  async function deleteRow(collection, id) {
    if (mode === 'cloud' && sbClient) {
      const table = TABLE_MAP[collection];
      const { error } = await sbClient.from(table).delete().eq('id', id);
      if (error) throw error;
    }
    data[collection] = (data[collection] || []).filter(x => x.id !== id);
    if (mode === 'local') saveLocal();
  }

  async function pushLocalSampleToCloud() {
    if (mode !== 'cloud' || !sbClient) throw new Error('Cần đăng nhập Supabase trước.');
    const localSnap = JSON.parse(localStorage.getItem(LS_DATA_KEY) || 'null') || defaultData();
    await updateSettings(localSnap.settings);
    for (const col of Object.keys(TABLE_MAP)) {
      const rows = (localSnap[col] || []).map(r => ({ ...r, id: uid(), created_by: currentUser.id }));
      if (rows.length) {
        const { error } = await sbClient.from(TABLE_MAP[col]).insert(rows);
        if (error) throw error;
      }
    }
    await syncFromCloud();
  }

  function exportJson() {
    return JSON.stringify(data, null, 2);
  }

  function importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    data = { ...defaultData(), ...parsed, settings: { ...defaultData().settings, ...(parsed.settings || {}) } };
    saveLocal();
  }

  loadLocal();

  window.TCM.Store = {
    getData: () => data,
    getMode: () => mode,
    getUser: () => currentUser,
    getProfile: () => currentProfile,
    isLeader: () => mode === 'local' || (currentProfile && currentProfile.role === 'to_truong'),
    hasSupabaseConfig: () => {
      const c = getSupabaseConfig();
      return Boolean(c.url && c.anonKey);
    },
    getSupabaseConfig,
    saveSupabaseConfig,
    initSupabase,
    signIn,
    signUp,
    signOut,
    syncFromCloud,
    updateSettings,
    upsertRow,
    deleteRow,
    pushLocalSampleToCloud,
    exportJson,
    importJson
  };
})();
