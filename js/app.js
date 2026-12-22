window.TCM = window.TCM || {};

(function () {
  let activeTab = 'dashboard';

  function toast(msg, type = 'info') {
    const box = document.getElementById('toastBox');
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = msg;
    box.appendChild(div);
    setTimeout(() => div.remove(), 3500);
  }

  function openModal(title, bodyHtml, footHtml, onMount) {
    const bd = document.getElementById('modalBackdrop');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    document.getElementById('modalFoot').innerHTML = footHtml || '';
    bd.classList.add('open');
    if (typeof onMount === 'function') onMount(bd);
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
  }

  function refreshTopbar() {
    const s = TCM.Store.getData().settings;
    const mode = TCM.Store.getMode();
    const prof = TCM.Store.getProfile();

    document.getElementById('topDeptPill').textContent = `${s.dept_name} · ${s.school_year}`;
    const cloudEl = document.getElementById('topCloudPill');
    cloudEl.className = `cloud-pill ${mode === 'cloud' ? 'cloud' : 'local'}`;
    cloudEl.textContent = mode === 'cloud' ? '☁️ Supabase Cloud' : '💾 Chế độ Cục bộ';

    const authBtn = document.getElementById('btnAuthAction');
    const userBox = document.getElementById('sidebarUser');
    if (mode === 'cloud' && prof) {
      const roleTxt = prof.role === 'to_truong' ? 'Tổ trưởng' : 'Giáo viên';
      authBtn.textContent = 'Đăng xuất';
      userBox.innerHTML = `<strong>${prof.full_name || prof.email}</strong><span>${roleTxt} · ${prof.email}</span>`;
    } else {
      authBtn.textContent = TCM.Store.hasSupabaseConfig() ? '🔐 Đăng nhập Tổ' : '🔌 Kết nối Supabase';
      userBox.innerHTML = `<strong>${s.leader_name}</strong><span>Chế độ dùng thử cục bộ</span>`;
    }
  }

  function openAuthModal() {
    if (!TCM.Store.hasSupabaseConfig()) {
      switchTab('settings');
      toast('Hãy dán Supabase URL và Anon Key để bật đăng nhập cho cả tổ.', 'info');
      return;
    }

    openModal('🔐 Đăng nhập / Đăng ký giáo viên Tổ chuyên môn', `
      <div class="pill-tabs">
        <button class="pill-tab active" id="authTabIn">Đăng nhập</button>
        <button class="pill-tab" id="authTabUp">Đăng ký tài khoản mới</button>
      </div>
      <div id="authNameWrap" class="form-group" style="display:none;">
        <label>Họ và tên giáo viên</label>
        <input class="form-control" id="authName" placeholder="VD: Nguyễn Minh Trí">
      </div>
      <div class="form-group"><label>Email</label><input type="email" class="form-control" id="authEmail" placeholder="ten@truong.edu.vn"></div>
      <div class="form-group"><label>Mật khẩu (tối thiểu 6 ký tự)</label><input type="password" class="form-control" id="authPass" placeholder="••••••"></div>
      <div style="font-size:12px;color:#6b7280;">Tài khoản đăng ký đầu tiên tự động có quyền <strong>Tổ trưởng</strong>; các giáo viên đăng ký sau có quyền <strong>Giáo viên</strong>.</div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Đóng</button><button class="btn btn-primary" id="btnSubmitAuth">Đăng nhập</button>`, (m) => {
      let isSignUp = false;
      const btnIn = m.querySelector('#authTabIn');
      const btnUp = m.querySelector('#authTabUp');
      const nameWrap = m.querySelector('#authNameWrap');
      const subBtn = m.querySelector('#btnSubmitAuth');

      btnIn.onclick = () => { isSignUp = false; btnIn.classList.add('active'); btnUp.classList.remove('active'); nameWrap.style.display = 'none'; subBtn.textContent = 'Đăng nhập'; };
      btnUp.onclick = () => { isSignUp = true; btnUp.classList.add('active'); btnIn.classList.remove('active'); nameWrap.style.display = 'block'; subBtn.textContent = 'Đăng ký'; };

      subBtn.onclick = async () => {
        const email = m.querySelector('#authEmail').value.trim();
        const pass = m.querySelector('#authPass').value;
        const name = m.querySelector('#authName').value.trim();
        if (!email || pass.length < 6) return toast('Nhập email hợp lệ và mật khẩu ≥ 6 ký tự.', 'warn');
        subBtn.disabled = true;
        try {
          if (isSignUp) {
            await TCM.Store.signUp(email, pass, name || email.split('@')[0]);
            toast('Đăng ký thành công! Nếu Supabase bật xác nhận email, hãy kiểm tra hộp thư rồi đăng nhập.', 'success');
          } else {
            await TCM.Store.signIn(email, pass);
            toast('Đăng nhập và đồng bộ dữ liệu Tổ thành công!', 'success');
          }
          closeModal();
          refreshTopbar();
          switchTab(activeTab);
        } catch (err) {
          toast('Lỗi xác thực: ' + err.message, 'error');
        } finally {
          subBtn.disabled = false;
        }
      };
    });
  }

  function switchTab(tab) {
    activeTab = TCM.Views[tab] ? tab : 'dashboard';
    document.querySelectorAll('.nav-item[data-tab]').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === activeTab);
    });
    document.getElementById('sidebar').classList.remove('open');
    const ws = document.getElementById('workspace');
    TCM.Views[activeTab](ws);
  }

  async function init() {
    document.querySelectorAll('.nav-item[data-tab]').forEach(b => {
      b.onclick = () => switchTab(b.dataset.tab);
    });
    document.getElementById('btnMenuToggle').onclick = () => {
      document.getElementById('sidebar').classList.toggle('open');
    };
    document.getElementById('modalClose').onclick = closeModal;
    document.getElementById('modalBackdrop').onclick = (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    };
    document.getElementById('btnAuthAction').onclick = async () => {
      if (TCM.Store.getMode() === 'cloud') {
        await TCM.Store.signOut();
        toast('Đã đăng xuất khỏi Supabase.', 'info');
        refreshTopbar();
        switchTab('dashboard');
      } else {
        openAuthModal();
      }
    };

    await TCM.Store.initSupabase();
    refreshTopbar();
    switchTab('dashboard');
  }

  window.TCM.App = { toast, openModal, closeModal, refreshTopbar, openAuthModal, switchTab };
  document.addEventListener('DOMContentLoaded', init);
})();
