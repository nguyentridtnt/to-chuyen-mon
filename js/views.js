window.TCM = window.TCM || {};

(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let chartTaskInst = null;
  let chartDiffInst = null;

  const LISTS = {
    subjects: ['Toán', 'Tin học', 'Khoa học tự nhiên', 'Vật lí', 'Hóa học', 'Sinh học', 'Ngữ văn', 'Tiếng Anh', 'Lịch sử và Địa lí', 'Công nghệ'],
    positions: ['Tổ trưởng', 'Tổ phó', 'GVCN', 'Thành viên'],
    priorities: ['Thấp', 'Trung bình', 'Cao', 'Khẩn cấp'],
    taskStatuses: ['Chưa làm', 'Đang làm', 'Hoàn thành', 'Tạm hoãn'],
    meetingFormats: ['Trực tiếp', 'Trực tuyến', 'Kết hợp'],
    supportReasons: ['Giảm điểm liên tục', 'Chưa đạt yêu cầu', 'Có nguy cơ bỏ học/nghỉ học', 'Cần bồi dưỡng HSG', 'Khác']
  };

  function optHtml(arr, selected) {
    return arr.map(v => `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(v)}</option>`).join('');
  }

  function teacherNames() {
    const list = (TCM.Store.getData().teachers || []).map(t => t.full_name).filter(Boolean);
    return list.length ? list : ['Nguyễn Minh Trí'];
  }

  function badgeForWarning(w) {
    if (w === 'Hoàn thành') return '<span class="badge badge-green">Hoàn thành</span>';
    if (w === 'Quá hạn') return '<span class="badge badge-red">Quá hạn</span>';
    if (w === 'Sắp đến hạn') return '<span class="badge badge-amber">Sắp đến hạn</span>';
    return '<span class="badge badge-gray">Còn thời gian</span>';
  }

  function badgeForProg(st) {
    if (st === 'Chậm') return '<span class="badge badge-red">Chậm</span>';
    if (st === 'Vượt tiến độ') return '<span class="badge badge-indigo">Vượt tiến độ</span>';
    return '<span class="badge badge-green">Đúng tiến độ</span>';
  }

  /* ========================================================================
     1. DASHBOARD ĐIỀU HÀNH (TRANG_CHU)
     ======================================================================== */
  function renderDashboard(el) {
    const data = TCM.Store.getData();
    const d = TCM.Analytics.computeDashboard(data);
    const s = data.settings;

    el.innerHTML = `
      <div class="alert-info no-print" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <strong>${esc(s.school_name)}</strong> · ${esc(s.dept_name)} · Tổ trưởng: <strong>${esc(s.leader_name)}</strong> · ${esc(s.school_year)} (${esc(s.semester)})
        </div>
        <button class="btn btn-primary btn-xs" id="dashGoReport">📊 Xem Báo cáo tổng hợp</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card ${d.taskCompletionRate >= 70 ? 'ok' : ''}">
          <div class="kpi-label">Tỷ lệ hoàn thành NV</div>
          <div class="kpi-val">${d.taskCompletionRate}%</div>
          <div class="kpi-sub">${d.doneTasks} / ${d.totalTasks} nhiệm vụ</div>
        </div>
        <div class="kpi-card ${d.overdueCount > 0 ? 'danger' : 'ok'}">
          <div class="kpi-label">Nhiệm vụ quá hạn</div>
          <div class="kpi-val">${d.overdueCount}</div>
          <div class="kpi-sub">Sắp đến hạn (≤ ${d.warnDue} ngày): ${d.dueSoonCount}</div>
        </div>
        <div class="kpi-card ${d.onTrackRate >= 80 ? 'ok' : 'warn'}">
          <div class="kpi-label">Đúng / vượt tiến độ CT</div>
          <div class="kpi-val">${d.onTrackRate}%</div>
          <div class="kpi-sub">${d.onTrackCount}/${d.progressTotal} lượt (${d.delayedCount} chậm)</div>
        </div>
        <div class="kpi-card ${d.meetingOverdue ? 'danger' : 'ok'}">
          <div class="kpi-label">Sinh hoạt tổ (năm học)</div>
          <div class="kpi-val">${d.meetingCount} buổi</div>
          <div class="kpi-sub">${d.daysSinceMeeting !== null ? `Cách đây ${d.daysSinceMeeting} ngày (ngưỡng ${d.warnMeet})` : 'Chưa có buổi nào'}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div>
              <h3>5 việc cần xử lý ngay</h3>
              <p class="card-sub">Tự động ưu tiên Quá hạn, tiếp theo là Sắp đến hạn</p>
            </div>
            <button class="btn btn-soft btn-xs" id="dashGoTasks">Mở Công việc</button>
          </div>
          <div class="table-wrap">
            <table class="tcm-table">
              <thead><tr><th>Nội dung</th><th>Chủ trì</th><th>Hạn</th><th>Cảnh báo</th></tr></thead>
              <tbody>
                ${d.top5Urgent.length === 0 ? '<tr><td colspan="4" style="text-align:center;color:#6b7280;padding:18px;">🎉 Không có nhiệm vụ quá hạn hay sắp đến hạn!</td></tr>'
                  : d.top5Urgent.map(t => `
                    <tr>
                      <td><strong>${esc(t.title)}</strong></td>
                      <td>${esc(t.owner)}</td>
                      <td style="white-space:nowrap;">${esc(t.due_date || '—')}</td>
                      <td>${badgeForWarning(t.warning)}</td>
                    </tr>
                  `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h3>Chất lượng HS &amp; Hỗ trợ</h3>
              <p class="card-sub">Ngưỡng cảnh báo chưa đạt: &gt; ${d.warnFail}%</p>
            </div>
            <button class="btn btn-soft btn-xs" id="dashGoQuality">Chi tiết</button>
          </div>
          <div class="grid-2" style="margin-bottom:12px;">
            <div class="kpi-card ${d.failOverThreshold ? 'danger' : 'ok'}" style="box-shadow:none;background:#fafafa;">
              <div class="kpi-label">% Chưa đạt TB (cuối kỳ)</div>
              <div class="kpi-val">${d.avgFailPct.toFixed(1)}%</div>
              <div class="kpi-sub">${d.failOverThreshold ? '⚠️ Vượt ngưỡng cảnh báo' : 'Trong ngưỡng an toàn'}</div>
            </div>
            <div class="kpi-card" style="box-shadow:none;background:#fafafa;">
              <div class="kpi-label">HS cần phụ đạo / BD</div>
              <div class="kpi-val">${d.supportCount}</div>
              <div class="kpi-sub">Đang theo dõi kế hoạch</div>
            </div>
          </div>
          <div style="height:175px;"><canvas id="chartTaskStatus"></canvas></div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>Chênh lệch tiết lũy kế theo lớp</h3>
            <p class="card-sub">Giá trị âm = chậm tiến độ so với PPCT; giá trị dương = vượt tiến độ</p>
          </div>
        </div>
        <div style="height:220px;"><canvas id="chartClassDiff"></canvas></div>
      </div>
    `;

    el.querySelector('#dashGoReport').onclick = () => TCM.App.switchTab('report');
    el.querySelector('#dashGoTasks').onclick = () => TCM.App.switchTab('tasks');
    el.querySelector('#dashGoQuality').onclick = () => TCM.App.switchTab('quality');

    if (window.Chart) {
      if (chartTaskInst) chartTaskInst.destroy();
      if (chartDiffInst) chartDiffInst.destroy();

      const ctx1 = el.querySelector('#chartTaskStatus');
      chartTaskInst = new Chart(ctx1, {
        type: 'doughnut',
        data: {
          labels: Object.keys(d.statusCounts),
          datasets: [{
            data: Object.values(d.statusCounts),
            backgroundColor: ['#9ca3af', '#5b46f5', '#16a34a', '#f59e0b']
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }
      });

      const clsLabels = Object.keys(d.classDiffMap);
      const clsVals = Object.values(d.classDiffMap);
      const ctx2 = el.querySelector('#chartClassDiff');
      chartDiffInst = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: clsLabels,
          datasets: [{
            label: 'Chênh lệch tiết',
            data: clsVals,
            backgroundColor: clsVals.map(v => v < 0 ? '#ef4444' : (v > 0 ? '#5b46f5' : '#10b981')),
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
      });
    }
  }

  /* ========================================================================
     2. DANH SÁCH GIÁO VIÊN (DS_GIAO_VIEN)
     ======================================================================== */
  function renderTeachers(el) {
    const list = TCM.Store.getData().teachers || [];
    const canEdit = TCM.Store.isLeader();

    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div><h3>Danh sách giáo viên trong tổ (${list.length})</h3><p class="card-sub">Nền dữ liệu dùng chung cho Phân công, Công việc và Tiến độ</p></div>
          ${canEdit ? '<button class="btn btn-primary btn-sm" id="btnAddTeacher">+ Thêm giáo viên</button>' : '<span class="badge badge-gray">Chỉ Tổ trưởng được chỉnh sửa</span>'}
        </div>
        <div class="table-wrap">
          <table class="tcm-table">
            <thead><tr><th>Mã GV</th><th>Họ và tên</th><th>Môn chính</th><th>Chức vụ kiêm nhiệm</th><th>SĐT</th><th>Trình độ</th><th>Ghi chú</th>${canEdit ? '<th style="text-align:right;">Thao tác</th>' : ''}</tr></thead>
            <tbody>
              ${list.map(t => `
                <tr>
                  <td><strong>${esc(t.code)}</strong></td>
                  <td><strong>${esc(t.full_name)}</strong></td>
                  <td>${esc(t.subject)}</td>
                  <td><span class="badge badge-indigo">${esc(t.position)}</span></td>
                  <td>${esc(t.phone || '—')}</td>
                  <td>${esc(t.qualification || '—')}</td>
                  <td>${esc(t.note || '')}</td>
                  ${canEdit ? `<td style="text-align:right;white-space:nowrap;">
                    <button class="btn btn-soft btn-xs" data-edit="${esc(t.id)}">Sửa</button>
                    <button class="btn btn-danger btn-xs" data-del="${esc(t.id)}">Xóa</button>
                  </td>` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (canEdit) {
      el.querySelector('#btnAddTeacher').onclick = () => openTeacherModal(null, el);
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openTeacherModal(list.find(x => x.id === b.dataset.edit), el));
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        if (!confirm('Xóa giáo viên này?')) return;
        await TCM.Store.deleteRow('teachers', b.dataset.del);
        TCM.App.toast('Đã xóa giáo viên.', 'success');
        renderTeachers(el);
      });
    }
  }

  function openTeacherModal(item, el) {
    const v = item || { full_name: '', subject: 'Toán', position: 'Thành viên', phone: '', qualification: '', note: '' };
    TCM.App.openModal(item ? 'Sửa thông tin giáo viên' : 'Thêm giáo viên mới', `
      <div class="grid-2">
        <div class="form-group"><label>Họ và tên *</label><input class="form-control" id="fName" value="${esc(v.full_name)}"></div>
        <div class="form-group"><label>Môn giảng dạy chính</label><select class="form-control" id="fSubj">${optHtml(LISTS.subjects, v.subject)}</select></div>
        <div class="form-group"><label>Chức vụ kiêm nhiệm</label><select class="form-control" id="fPos">${optHtml(LISTS.positions, v.position)}</select></div>
        <div class="form-group"><label>Số điện thoại</label><input class="form-control" id="fPhone" value="${esc(v.phone || '')}"></div>
        <div class="form-group"><label>Trình độ đào tạo</label><input class="form-control" id="fQual" value="${esc(v.qualification || '')}" placeholder="VD: ĐH Sư phạm Toán"></div>
        <div class="form-group"><label>Ghi chú</label><input class="form-control" id="fNote" value="${esc(v.note || '')}"></div>
      </div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Hủy</button><button class="btn btn-primary" id="btnSaveModal">Lưu</button>`, (m) => {
      m.querySelector('#btnSaveModal').onclick = async () => {
        const full_name = m.querySelector('#fName').value.trim();
        if (!full_name) return TCM.App.toast('Vui lòng nhập họ tên.', 'warn');
        try {
          await TCM.Store.upsertRow('teachers', {
            ...v,
            full_name,
            subject: m.querySelector('#fSubj').value,
            position: m.querySelector('#fPos').value,
            phone: m.querySelector('#fPhone').value.trim(),
            qualification: m.querySelector('#fQual').value.trim(),
            note: m.querySelector('#fNote').value.trim()
          });
          TCM.App.closeModal();
          TCM.App.toast('Đã lưu thông tin giáo viên.', 'success');
          renderTeachers(el);
        } catch (err) { TCM.App.toast(err.message, 'error'); }
      };
    });
  }

  /* ========================================================================
     3. PHÂN CÔNG GIẢNG DẠY (PHAN_CONG)
     ======================================================================== */
  function renderAssignments(el) {
    const list = TCM.Store.getData().assignments || [];
    const canEdit = TCM.Store.isLeader();

    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div><h3>Phân công giảng dạy &amp; Khối lượng</h3><p class="card-sub">Tự động trừ tiết kiêm nhiệm (Tổ trưởng 3, Tổ phó 1, GVCN 4) và tính tổng tiết quy đổi</p></div>
          ${canEdit ? '<button class="btn btn-primary btn-sm" id="btnAddAssign">+ Thêm phân công</button>' : ''}
        </div>
        <div class="table-wrap">
          <table class="tcm-table">
            <thead><tr><th>Giáo viên</th><th>Môn</th><th>Khối/Lớp</th><th>Tiết TKB</th><th>Kiêm nhiệm</th><th>Tiết giảm</th><th>Dạy thay/bù</th><th>Thực dạy/tuần</th>${canEdit ? '<th style="text-align:right;">Thao tác</th>' : ''}</tr></thead>
            <tbody>
              ${list.map(a => `
                <tr>
                  <td><strong>${esc(a.teacher_name)}</strong></td>
                  <td>${esc(a.subject)}</td>
                  <td>${esc(a.classes)}</td>
                  <td>${esc(a.weekly_periods)}</td>
                  <td><span class="badge badge-indigo">${esc(a.position)}</span></td>
                  <td>-${esc(a.reduced_periods)}</td>
                  <td>+${esc(a.extra_periods || 0)}</td>
                  <td><strong style="color:var(--primary);">${TCM.Analytics.calcNetPeriods(a)} tiết</strong></td>
                  ${canEdit ? `<td style="text-align:right;white-space:nowrap;">
                    <button class="btn btn-soft btn-xs" data-edit="${esc(a.id)}">Sửa</button>
                    <button class="btn btn-danger btn-xs" data-del="${esc(a.id)}">Xóa</button>
                  </td>` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (canEdit) {
      el.querySelector('#btnAddAssign').onclick = () => openAssignModal(null, el);
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openAssignModal(list.find(x => x.id === b.dataset.edit), el));
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        if (!confirm('Xóa dòng phân công này?')) return;
        await TCM.Store.deleteRow('assignments', b.dataset.del);
        renderAssignments(el);
      });
    }
  }

  function openAssignModal(item, el) {
    const v = item || { teacher_name: teacherNames()[0], subject: 'Toán', classes: '', weekly_periods: 17, position: 'Thành viên', reduced_periods: 0, extra_periods: 0, note: '' };
    TCM.App.openModal(item ? 'Sửa phân công' : 'Thêm phân công giảng dạy', `
      <div class="grid-2">
        <div class="form-group"><label>Giáo viên</label><select class="form-control" id="aGv">${optHtml(teacherNames(), v.teacher_name)}</select></div>
        <div class="form-group"><label>Môn dạy</label><select class="form-control" id="aSubj">${optHtml(LISTS.subjects, v.subject)}</select></div>
        <div class="form-group"><label>Khối / Lớp phụ trách</label><input class="form-control" id="aCls" value="${esc(v.classes)}" placeholder="VD: 12A1, 11A2"></div>
        <div class="form-group"><label>Số tiết/tuần theo TKB</label><input type="number" class="form-control" id="aTkb" value="${esc(v.weekly_periods)}"></div>
        <div class="form-group"><label>Kiêm nhiệm</label><select class="form-control" id="aPos">${optHtml(LISTS.positions, v.position)}</select></div>
        <div class="form-group"><label>Số tiết được giảm/tuần</label><input type="number" class="form-control" id="aRed" value="${esc(v.reduced_periods)}"></div>
        <div class="form-group"><label>Dạy thay / dạy bù (tiết)</label><input type="number" class="form-control" id="aExt" value="${esc(v.extra_periods || 0)}"></div>
        <div class="form-group"><label>Ghi chú</label><input class="form-control" id="aNote" value="${esc(v.note || '')}"></div>
      </div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Hủy</button><button class="btn btn-primary" id="btnSaveModal">Lưu</button>`, (m) => {
      m.querySelector('#aPos').onchange = (e) => {
        m.querySelector('#aRed').value = TCM.Analytics.getReducedPeriods(e.target.value);
      };
      m.querySelector('#btnSaveModal').onclick = async () => {
        try {
          await TCM.Store.upsertRow('assignments', {
            ...v,
            teacher_name: m.querySelector('#aGv').value,
            subject: m.querySelector('#aSubj').value,
            classes: m.querySelector('#aCls').value.trim(),
            weekly_periods: Number(m.querySelector('#aTkb').value) || 0,
            position: m.querySelector('#aPos').value,
            reduced_periods: Number(m.querySelector('#aRed').value) || 0,
            extra_periods: Number(m.querySelector('#aExt').value) || 0,
            note: m.querySelector('#aNote').value.trim()
          });
          TCM.App.closeModal();
          TCM.App.toast('Đã lưu phân công.', 'success');
          renderAssignments(el);
        } catch (err) { TCM.App.toast(err.message, 'error'); }
      };
    });
  }

  /* ========================================================================
     4. QUẢN LÝ CÔNG VIỆC (CONG_VIEC)
     ======================================================================== */
  let taskFilterStatus = 'all';
  function renderTasks(el) {
    const data = TCM.Store.getData();
    const warnDue = Number(data.settings.warn_due_days || 3);
    const list = (data.tasks || []).filter(t => taskFilterStatus === 'all' || t.status === taskFilterStatus);

    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div><h3>Quản lý nhiệm vụ của tổ (${list.length})</h3><p class="card-sub">Giáo viên có thể tự cập nhật tiến độ và dán link minh chứng sản phẩm</p></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <select class="form-control" id="taskFilter" style="width:auto;padding:5px 10px;">
              <option value="all" ${taskFilterStatus === 'all' ? 'selected' : ''}>Mọi trạng thái</option>
              ${optHtml(LISTS.taskStatuses, taskFilterStatus)}
            </select>
            <button class="btn btn-primary btn-sm" id="btnAddTask">+ Giao việc mới</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="tcm-table">
            <thead><tr><th>Mã</th><th>Nội dung công việc</th><th>Chủ trì</th><th>Hạn HT</th><th>Ưu tiên</th><th>Trạng thái &amp; %</th><th>Cảnh báo</th><th style="text-align:right;">Thao tác</th></tr></thead>
            <tbody>
              ${list.map(t => {
                const w = TCM.Analytics.getTaskWarning(t, warnDue);
                return `
                  <tr>
                    <td><strong>${esc(t.code)}</strong></td>
                    <td>
                      <strong>${esc(t.title)}</strong>
                      <div style="font-size:11.5px;color:#6b7280;">SP: ${esc(t.deliverable || '—')}${t.evidence_url ? ` · <a href="${esc(t.evidence_url)}" target="_blank" rel="noopener" style="color:var(--primary);">Xem minh chứng</a>` : ''}</div>
                    </td>
                    <td>${esc(t.owner)}</td>
                    <td style="white-space:nowrap;">${esc(t.due_date || '—')}</td>
                    <td><span class="badge ${t.priority === 'Khẩn cấp' ? 'badge-red' : (t.priority === 'Cao' ? 'badge-amber' : 'badge-gray')}">${esc(t.priority)}</span></td>
                    <td style="white-space:nowrap;">
                      <div class="progress-bar"><div class="progress-fill" style="width:${Number(t.progress) || 0}%"></div></div>
                      <strong>${Number(t.progress) || 0}%</strong>
                    </td>
                    <td>${badgeForWarning(w)}</td>
                    <td style="text-align:right;white-space:nowrap;">
                      <button class="btn btn-soft btn-xs" data-edit="${esc(t.id)}">Cập nhật</button>
                      <button class="btn btn-danger btn-xs" data-del="${esc(t.id)}">Xóa</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelector('#taskFilter').onchange = (e) => { taskFilterStatus = e.target.value; renderTasks(el); };
    el.querySelector('#btnAddTask').onclick = () => openTaskModal(null, el);
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openTaskModal((data.tasks || []).find(x => x.id === b.dataset.edit), el));
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Xóa nhiệm vụ này?')) return;
      try { await TCM.Store.deleteRow('tasks', b.dataset.del); renderTasks(el); } catch (err) { TCM.App.toast(err.message, 'error'); }
    });
  }

  function openTaskModal(item, el) {
    const v = item || { title: '', owner: teacherNames()[0], collaborators: '', assigned_date: TCM.Analytics.todayIso(), due_date: TCM.Analytics.todayIso(), priority: 'Trung bình', deliverable: '', evidence_url: '', status: 'Chưa làm', progress: 0 };
    TCM.App.openModal(item ? 'Cập nhật nhiệm vụ' : 'Giao nhiệm vụ mới', `
      <div class="form-group"><label>Nội dung công việc *</label><input class="form-control" id="tTitle" value="${esc(v.title)}"></div>
      <div class="grid-2">
        <div class="form-group"><label>Người chủ trì</label><select class="form-control" id="tOwner">${optHtml(teacherNames(), v.owner)}</select></div>
        <div class="form-group"><label>Người phối hợp</label><input class="form-control" id="tCollab" value="${esc(v.collaborators || '')}" placeholder="VD: Cả tổ"></div>
        <div class="form-group"><label>Ngày giao</label><input type="date" class="form-control" id="tStart" value="${esc(String(v.assigned_date || '').slice(0, 10))}"></div>
        <div class="form-group"><label>Hạn hoàn thành</label><input type="date" class="form-control" id="tDue" value="${esc(String(v.due_date || '').slice(0, 10))}"></div>
        <div class="form-group"><label>Mức ưu tiên</label><select class="form-control" id="tPrio">${optHtml(LISTS.priorities, v.priority)}</select></div>
        <div class="form-group"><label>Trạng thái</label><select class="form-control" id="tStat">${optHtml(LISTS.taskStatuses, v.status)}</select></div>
        <div class="form-group"><label>% Hoàn thành (0–100)</label><input type="number" min="0" max="100" class="form-control" id="tProg" value="${esc(v.progress || 0)}"></div>
        <div class="form-group"><label>Sản phẩm cần nộp</label><input class="form-control" id="tDeliv" value="${esc(v.deliverable || '')}"></div>
      </div>
      <div class="form-group"><label>Đường dẫn minh chứng (Link Drive / URL)</label><input class="form-control" id="tUrl" value="${esc(v.evidence_url || '')}" placeholder="https://drive.google.com/..."></div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Hủy</button><button class="btn btn-primary" id="btnSaveModal">Lưu</button>`, (m) => {
      m.querySelector('#tStat').onchange = (e) => {
        if (e.target.value === 'Hoàn thành') m.querySelector('#tProg').value = 100;
      };
      m.querySelector('#btnSaveModal').onclick = async () => {
        const title = m.querySelector('#tTitle').value.trim();
        if (!title) return TCM.App.toast('Nhập nội dung công việc.', 'warn');
        try {
          await TCM.Store.upsertRow('tasks', {
            ...v,
            title,
            owner: m.querySelector('#tOwner').value,
            collaborators: m.querySelector('#tCollab').value.trim(),
            assigned_date: m.querySelector('#tStart').value || null,
            due_date: m.querySelector('#tDue').value || null,
            priority: m.querySelector('#tPrio').value,
            status: m.querySelector('#tStat').value,
            progress: Math.min(100, Math.max(0, Number(m.querySelector('#tProg').value) || 0)),
            deliverable: m.querySelector('#tDeliv').value.trim(),
            evidence_url: m.querySelector('#tUrl').value.trim()
          });
          TCM.App.closeModal();
          TCM.App.toast('Đã lưu công việc.', 'success');
          renderTasks(el);
        } catch (err) { TCM.App.toast(err.message, 'error'); }
      };
    });
  }

  /* ========================================================================
     5. TIẾN ĐỘ CHƯƠNG TRÌNH (TIEN_DO_CT)
     ======================================================================== */
  function renderProgress(el) {
    const list = TCM.Store.getData().progress || [];
    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div><h3>Tiến độ chương trình theo lớp / tuần (${list.length})</h3><p class="card-sub">Tự động so sánh tiết thực dạy với tiết dự kiến lũy kế</p></div>
          <button class="btn btn-primary btn-sm" id="btnAddProg">+ Cập nhật tiến độ tuần</button>
        </div>
        <div class="table-wrap">
          <table class="tcm-table">
            <thead><tr><th>Tuần</th><th>Môn</th><th>Lớp</th><th>Giáo viên</th><th>Nội dung thực tế</th><th>Dự kiến</th><th>Thực dạy</th><th>Chênh lệch</th><th>Trạng thái</th><th style="text-align:right;">Thao tác</th></tr></thead>
            <tbody>
              ${list.map(p => {
                const st = TCM.Analytics.getProgressStatus(p);
                return `
                  <tr>
                    <td><strong>Tuần ${esc(p.week_num)}</strong></td>
                    <td>${esc(p.subject)}</td>
                    <td><strong>${esc(p.class_name)}</strong></td>
                    <td>${esc(p.teacher_name)}</td>
                    <td>${esc(p.actual_content || p.planned_content || '—')}</td>
                    <td>${esc(p.planned_periods)}</td>
                    <td>${esc(p.actual_periods)}</td>
                    <td><strong>${st.diff > 0 ? '+' + st.diff : st.diff}</strong></td>
                    <td>${badgeForProg(st.status)}</td>
                    <td style="text-align:right;white-space:nowrap;">
                      <button class="btn btn-soft btn-xs" data-edit="${esc(p.id)}">Sửa</button>
                      <button class="btn btn-danger btn-xs" data-del="${esc(p.id)}">Xóa</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    el.querySelector('#btnAddProg').onclick = () => openProgModal(null, el);
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openProgModal(list.find(x => x.id === b.dataset.edit), el));
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Xóa dòng tiến độ này?')) return;
      try { await TCM.Store.deleteRow('progress', b.dataset.del); renderProgress(el); } catch (err) { TCM.App.toast(err.message, 'error'); }
    });
  }

  function openProgModal(item, el) {
    const v = item || { subject: 'Toán', grade: '10', class_name: '', teacher_name: teacherNames()[0], week_num: 1, planned_content: '', actual_content: '', planned_periods: 3, actual_periods: 3 };
    TCM.App.openModal(item ? 'Sửa tiến độ chương trình' : 'Cập nhật tiến độ tuần', `
      <div class="grid-3">
        <div class="form-group"><label>Môn học</label><select class="form-control" id="pSubj">${optHtml(LISTS.subjects, v.subject)}</select></div>
        <div class="form-group"><label>Khối</label><input class="form-control" id="pGrade" value="${esc(v.grade)}"></div>
        <div class="form-group"><label>Lớp *</label><input class="form-control" id="pCls" value="${esc(v.class_name)}" placeholder="VD: 12A1"></div>
      </div>
      <div class="grid-3">
        <div class="form-group"><label>Giáo viên</label><select class="form-control" id="pGv">${optHtml(teacherNames(), v.teacher_name)}</select></div>
        <div class="form-group"><label>Tuần thứ</label><input type="number" class="form-control" id="pWeek" value="${esc(v.week_num)}"></div>
        <div class="form-group"><label>Tiết dự kiến (lũy kế)</label><input type="number" class="form-control" id="pPlanP" value="${esc(v.planned_periods)}"></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label>Tiết thực dạy (lũy kế)</label><input type="number" class="form-control" id="pActP" value="${esc(v.actual_periods)}"></div>
        <div class="form-group"><label>Nội dung dự kiến</label><input class="form-control" id="pPlanC" value="${esc(v.planned_content || '')}"></div>
      </div>
      <div class="form-group"><label>Nội dung thực tế / Lý do chậm-vượt</label><input class="form-control" id="pActC" value="${esc(v.actual_content || '')}"></div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Hủy</button><button class="btn btn-primary" id="btnSaveModal">Lưu</button>`, (m) => {
      m.querySelector('#btnSaveModal').onclick = async () => {
        const class_name = m.querySelector('#pCls').value.trim();
        if (!class_name) return TCM.App.toast('Nhập tên lớp.', 'warn');
        try {
          await TCM.Store.upsertRow('progress', {
            ...v,
            subject: m.querySelector('#pSubj').value,
            grade: m.querySelector('#pGrade').value.trim(),
            class_name,
            teacher_name: m.querySelector('#pGv').value,
            week_num: Number(m.querySelector('#pWeek').value) || 1,
            planned_periods: Number(m.querySelector('#pPlanP').value) || 0,
            actual_periods: Number(m.querySelector('#pActP').value) || 0,
            planned_content: m.querySelector('#pPlanC').value.trim(),
            actual_content: m.querySelector('#pActC').value.trim()
          });
          TCM.App.closeModal();
          TCM.App.toast('Đã lưu tiến độ.', 'success');
          renderProgress(el);
        } catch (err) { TCM.App.toast(err.message, 'error'); }
      };
    });
  }

  /* ========================================================================
     6. SINH HOẠT CHUYÊN MÔN (SINH_HOAT_TO)
     ======================================================================== */
  function renderMeetings(el) {
    const data = TCM.Store.getData();
    const d = TCM.Analytics.computeDashboard(data);
    const list = data.meetings || [];

    el.innerHTML = `
      ${d.meetingOverdue ? `<div class="alert-warn">⚠️ Đã <strong>${d.daysSinceMeeting} ngày</strong> kể từ lần sinh hoạt gần nhất (${esc(d.lastMeetingDate)}), vượt ngưỡng ${d.warnMeet} ngày!</div>` : ''}
      <div class="card">
        <div class="card-head">
          <div><h3>Nhật ký sinh hoạt chuyên môn (${list.length} buổi)</h3><p class="card-sub">Sổ ghi chép điện tử hoạt động của tổ chuyên môn</p></div>
          <button class="btn btn-primary btn-sm" id="btnAddMeet">+ Ghi buổi sinh hoạt</button>
        </div>
        <div class="table-wrap">
          <table class="tcm-table">
            <thead><tr><th>Ngày</th><th>Hình thức</th><th>Nội dung trọng tâm</th><th>Khó khăn &amp; Giải pháp</th><th>Phụ trách</th><th>Minh chứng</th><th style="text-align:right;">Thao tác</th></tr></thead>
            <tbody>
              ${list.map(m => `
                <tr>
                  <td style="white-space:nowrap;"><strong>${esc(m.meeting_date)}</strong></td>
                  <td><span class="badge badge-indigo">${esc(m.format)}</span></td>
                  <td><strong>${esc(m.topic)}</strong></td>
                  <td style="font-size:12.5px;"><div><em>Khó khăn:</em> ${esc(m.difficulties || '—')}</div><div><em>Giải pháp:</em> ${esc(m.solutions || '—')}</div></td>
                  <td>${esc(m.assignee || 'Cả tổ')}<div style="font-size:11.5px;color:#6b7280;">Hạn: ${esc(m.deadline || '—')}</div></td>
                  <td>${esc(m.evidence || '—')}</td>
                  <td style="text-align:right;white-space:nowrap;">
                    <button class="btn btn-soft btn-xs" data-edit="${esc(m.id)}">Sửa</button>
                    <button class="btn btn-danger btn-xs" data-del="${esc(m.id)}">Xóa</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    el.querySelector('#btnAddMeet').onclick = () => openMeetModal(null, el);
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openMeetModal(list.find(x => x.id === b.dataset.edit), el));
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Xóa buổi sinh hoạt này?')) return;
      try { await TCM.Store.deleteRow('meetings', b.dataset.del); renderMeetings(el); } catch (err) { TCM.App.toast(err.message, 'error'); }
    });
  }

  function openMeetModal(item, el) {
    const v = item || { meeting_date: TCM.Analytics.todayIso(), format: 'Trực tiếp', topic: '', difficulties: '', solutions: '', assignee: 'Cả tổ', deadline: '', evidence: '' };
    TCM.App.openModal(item ? 'Sửa biên bản sinh hoạt' : 'Ghi buổi sinh hoạt tổ', `
      <div class="grid-2">
        <div class="form-group"><label>Ngày sinh hoạt *</label><input type="date" class="form-control" id="mDate" value="${esc(String(v.meeting_date || '').slice(0, 10))}"></div>
        <div class="form-group"><label>Hình thức</label><select class="form-control" id="mFmt">${optHtml(LISTS.meetingFormats, v.format)}</select></div>
      </div>
      <div class="form-group"><label>Nội dung trọng tâm *</label><input class="form-control" id="mTopic" value="${esc(v.topic)}"></div>
      <div class="form-group"><label>Khó khăn nêu ra</label><textarea class="form-control" rows="2" id="mDiff">${esc(v.difficulties || '')}</textarea></div>
      <div class="form-group"><label>Giải pháp thống nhất</label><textarea class="form-control" rows="2" id="mSol">${esc(v.solutions || '')}</textarea></div>
      <div class="grid-3">
        <div class="form-group"><label>Người thực hiện</label><input class="form-control" id="mAss" value="${esc(v.assignee || '')}"></div>
        <div class="form-group"><label>Thời hạn</label><input type="date" class="form-control" id="mDead" value="${esc(String(v.deadline || '').slice(0, 10))}"></div>
        <div class="form-group"><label>Minh chứng kèm theo</label><input class="form-control" id="mEv" value="${esc(v.evidence || '')}"></div>
      </div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Hủy</button><button class="btn btn-primary" id="btnSaveModal">Lưu</button>`, (m) => {
      m.querySelector('#btnSaveModal').onclick = async () => {
        const topic = m.querySelector('#mTopic').value.trim();
        if (!topic) return TCM.App.toast('Nhập nội dung trọng tâm.', 'warn');
        try {
          await TCM.Store.upsertRow('meetings', {
            ...v,
            meeting_date: m.querySelector('#mDate').value || TCM.Analytics.todayIso(),
            format: m.querySelector('#mFmt').value,
            topic,
            difficulties: m.querySelector('#mDiff').value.trim(),
            solutions: m.querySelector('#mSol').value.trim(),
            assignee: m.querySelector('#mAss').value.trim(),
            deadline: m.querySelector('#mDead').value || null,
            evidence: m.querySelector('#mEv').value.trim()
          });
          TCM.App.closeModal();
          TCM.App.toast('Đã lưu nhật ký sinh hoạt.', 'success');
          renderMeetings(el);
        } catch (err) { TCM.App.toast(err.message, 'error'); }
      };
    });
  }

  /* ========================================================================
     7. CHẤT LƯỢNG HỌC SINH & PHỤ ĐẠO (CHAT_LUONG_HS)
     ======================================================================== */
  let qualitySubTab = 'summary';
  function renderQuality(el) {
    const data = TCM.Store.getData();
    const warnFail = Number(data.settings.warn_fail_pct || 15);
    const qList = data.quality || [];
    const sList = data.support_students || [];

    el.innerHTML = `
      <div class="pill-tabs">
        <button class="pill-tab ${qualitySubTab === 'summary' ? 'active' : ''}" id="qTabSum">📊 Chất lượng theo Lớp / Môn (${qList.length})</button>
        <button class="pill-tab ${qualitySubTab === 'support' ? 'active' : ''}" id="qTabSup">🎯 HS cần phụ đạo / bồi dưỡng (${sList.length})</button>
      </div>

      ${qualitySubTab === 'summary' ? `
        <div class="card">
          <div class="card-head">
            <div><h3>Chất lượng học sinh (Đầu năm – Giữa kỳ – Cuối kỳ)</h3><p class="card-sub">Cảnh báo đỏ khi tỷ lệ Chưa đạt cuối kỳ vượt ${warnFail}%</p></div>
            <button class="btn btn-primary btn-sm" id="btnAddQual">+ Thêm lớp/môn</button>
          </div>
          <div class="table-wrap">
            <table class="tcm-table">
              <thead>
                <tr>
                  <th>Lớp</th><th>Môn</th><th>Sĩ số</th>
                  <th>Đầu năm (T/K/Đ/CĐ)</th><th>Giữa kỳ (T/K/Đ/CĐ)</th><th>Cuối kỳ (T/K/Đ/CĐ)</th>
                  <th>% CĐ cuối kỳ</th><th style="text-align:right;">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${qList.map(q => {
                  const pct = TCM.Analytics.getFailPct(q);
                  return `
                    <tr>
                      <td><strong>${esc(q.class_name)}</strong></td>
                      <td>${esc(q.subject)}</td>
                      <td>${esc(q.total_students)}</td>
                      <td>${q.init_tot}/${q.init_kha}/${q.init_dat}/${q.init_chuadat}</td>
                      <td>${q.mid_tot}/${q.mid_kha}/${q.mid_dat}/${q.mid_chuadat}</td>
                      <td><strong>${q.final_tot}/${q.final_kha}/${q.final_dat}/${q.final_chuadat}</strong></td>
                      <td><span class="badge ${pct > warnFail ? 'badge-red' : 'badge-green'}">${pct.toFixed(1)}%</span></td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button class="btn btn-soft btn-xs" data-qedit="${esc(q.id)}">Sửa</button>
                        <button class="btn btn-danger btn-xs" data-qdel="${esc(q.id)}">Xóa</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="card">
          <div class="card-head">
            <div><h3>Danh sách học sinh cần phụ đạo / bồi dưỡng</h3><p class="card-sub">Theo dõi kế hoạch hỗ trợ cá nhân hóa cho từng học sinh</p></div>
            <button class="btn btn-primary btn-sm" id="btnAddSup">+ Thêm học sinh</button>
          </div>
          <div class="table-wrap">
            <table class="tcm-table">
              <thead><tr><th>Họ tên HS</th><th>Lớp</th><th>Môn</th><th>Lý do</th><th>Kế hoạch hỗ trợ</th><th>Phụ trách</th><th>Bắt đầu</th><th style="text-align:right;">Thao tác</th></tr></thead>
              <tbody>
                ${sList.map(st => `
                  <tr>
                    <td><strong>${esc(st.student_name)}</strong></td>
                    <td>${esc(st.class_name)}</td>
                    <td>${esc(st.subject)}</td>
                    <td><span class="badge badge-amber">${esc(st.reason)}</span></td>
                    <td>${esc(st.support_plan || '—')}</td>
                    <td>${esc(st.teacher_name || '—')}</td>
                    <td style="white-space:nowrap;">${esc(st.start_date || '—')}</td>
                    <td style="text-align:right;white-space:nowrap;">
                      <button class="btn btn-soft btn-xs" data-sedit="${esc(st.id)}">Sửa</button>
                      <button class="btn btn-danger btn-xs" data-sdel="${esc(st.id)}">Xóa</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    el.querySelector('#qTabSum').onclick = () => { qualitySubTab = 'summary'; renderQuality(el); };
    el.querySelector('#qTabSup').onclick = () => { qualitySubTab = 'support'; renderQuality(el); };

    if (qualitySubTab === 'summary') {
      el.querySelector('#btnAddQual').onclick = () => openQualModal(null, el);
      el.querySelectorAll('[data-qedit]').forEach(b => b.onclick = () => openQualModal(qList.find(x => x.id === b.dataset.qedit), el));
      el.querySelectorAll('[data-qdel]').forEach(b => b.onclick = async () => {
        if (!confirm('Xóa dòng chất lượng này?')) return;
        await TCM.Store.deleteRow('quality', b.dataset.qdel);
        renderQuality(el);
      });
    } else {
      el.querySelector('#btnAddSup').onclick = () => openSupModal(null, el);
      el.querySelectorAll('[data-sedit]').forEach(b => b.onclick = () => openSupModal(sList.find(x => x.id === b.dataset.sedit), el));
      el.querySelectorAll('[data-sdel]').forEach(b => b.onclick = async () => {
        if (!confirm('Xóa học sinh này khỏi danh sách hỗ trợ?')) return;
        await TCM.Store.deleteRow('support_students', b.dataset.sdel);
        renderQuality(el);
      });
    }
  }

  function openQualModal(item, el) {
    const v = item || { class_name: '', subject: 'Toán', total_students: 35, init_tot: 0, init_kha: 0, init_dat: 0, init_chuadat: 0, mid_tot: 0, mid_kha: 0, mid_dat: 0, mid_chuadat: 0, final_tot: 0, final_kha: 0, final_dat: 0, final_chuadat: 0 };
    TCM.App.openModal(item ? 'Sửa chất lượng lớp' : 'Thêm lớp theo dõi chất lượng', `
      <div class="grid-3">
        <div class="form-group"><label>Lớp *</label><input class="form-control" id="qCls" value="${esc(v.class_name)}"></div>
        <div class="form-group"><label>Môn</label><select class="form-control" id="qSubj">${optHtml(LISTS.subjects, v.subject)}</select></div>
        <div class="form-group"><label>Sĩ số</label><input type="number" class="form-control" id="qTot" value="${esc(v.total_students)}"></div>
      </div>
      <div style="font-weight:700;font-size:12.5px;margin:6px 0;">Đầu năm (Tốt / Khá / Đạt / Chưa đạt)</div>
      <div class="grid-4">
        <input type="number" class="form-control" id="i1" value="${v.init_tot}" placeholder="Tốt">
        <input type="number" class="form-control" id="i2" value="${v.init_kha}" placeholder="Khá">
        <input type="number" class="form-control" id="i3" value="${v.init_dat}" placeholder="Đạt">
        <input type="number" class="form-control" id="i4" value="${v.init_chuadat}" placeholder="Chưa đạt">
      </div>
      <div style="font-weight:700;font-size:12.5px;margin:10px 0 6px;">Giữa kỳ (Tốt / Khá / Đạt / Chưa đạt)</div>
      <div class="grid-4">
        <input type="number" class="form-control" id="m1" value="${v.mid_tot}">
        <input type="number" class="form-control" id="m2" value="${v.mid_kha}">
        <input type="number" class="form-control" id="m3" value="${v.mid_dat}">
        <input type="number" class="form-control" id="m4" value="${v.mid_chuadat}">
      </div>
      <div style="font-weight:700;font-size:12.5px;margin:10px 0 6px;">Cuối kỳ (Tốt / Khá / Đạt / Chưa đạt)</div>
      <div class="grid-4">
        <input type="number" class="form-control" id="f1" value="${v.final_tot}">
        <input type="number" class="form-control" id="f2" value="${v.final_kha}">
        <input type="number" class="form-control" id="f3" value="${v.final_dat}">
        <input type="number" class="form-control" id="f4" value="${v.final_chuadat}">
      </div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Hủy</button><button class="btn btn-primary" id="btnSaveModal">Lưu</button>`, (m) => {
      m.querySelector('#btnSaveModal').onclick = async () => {
        const class_name = m.querySelector('#qCls').value.trim();
        if (!class_name) return TCM.App.toast('Nhập tên lớp.', 'warn');
        const num = (id) => Number(m.querySelector('#' + id).value) || 0;
        try {
          await TCM.Store.upsertRow('quality', {
            ...v, class_name, subject: m.querySelector('#qSubj').value, total_students: num('qTot'),
            init_tot: num('i1'), init_kha: num('i2'), init_dat: num('i3'), init_chuadat: num('i4'),
            mid_tot: num('m1'), mid_kha: num('m2'), mid_dat: num('m3'), mid_chuadat: num('m4'),
            final_tot: num('f1'), final_kha: num('f2'), final_dat: num('f3'), final_chuadat: num('f4')
          });
          TCM.App.closeModal();
          TCM.App.toast('Đã lưu số liệu chất lượng.', 'success');
          renderQuality(el);
        } catch (err) { TCM.App.toast(err.message, 'error'); }
      };
    });
  }

  function openSupModal(item, el) {
    const v = item || { student_name: '', class_name: '', subject: 'Toán', reason: 'Chưa đạt yêu cầu', support_plan: '', teacher_name: teacherNames()[0], start_date: TCM.Analytics.todayIso(), note: '' };
    TCM.App.openModal(item ? 'Sửa học sinh cần hỗ trợ' : 'Thêm học sinh cần phụ đạo / bồi dưỡng', `
      <div class="grid-3">
        <div class="form-group"><label>Họ tên học sinh *</label><input class="form-control" id="sName" value="${esc(v.student_name)}"></div>
        <div class="form-group"><label>Lớp</label><input class="form-control" id="sCls" value="${esc(v.class_name)}"></div>
        <div class="form-group"><label>Môn</label><select class="form-control" id="sSubj">${optHtml(LISTS.subjects, v.subject)}</select></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label>Lý do</label><select class="form-control" id="sReason">${optHtml(LISTS.supportReasons, v.reason)}</select></div>
        <div class="form-group"><label>GV phụ trách</label><select class="form-control" id="sGv">${optHtml(teacherNames(), v.teacher_name)}</select></div>
      </div>
      <div class="form-group"><label>Kế hoạch hỗ trợ</label><textarea class="form-control" rows="2" id="sPlan">${esc(v.support_plan || '')}</textarea></div>
      <div class="grid-2">
        <div class="form-group"><label>Ngày bắt đầu</label><input type="date" class="form-control" id="sDate" value="${esc(String(v.start_date || '').slice(0, 10))}"></div>
        <div class="form-group"><label>Ghi chú</label><input class="form-control" id="sNote" value="${esc(v.note || '')}"></div>
      </div>
    `, `<button class="btn btn-outline" onclick="TCM.App.closeModal()">Hủy</button><button class="btn btn-primary" id="btnSaveModal">Lưu</button>`, (m) => {
      m.querySelector('#btnSaveModal').onclick = async () => {
        const student_name = m.querySelector('#sName').value.trim();
        if (!student_name) return TCM.App.toast('Nhập tên học sinh.', 'warn');
        try {
          await TCM.Store.upsertRow('support_students', {
            ...v, student_name,
            class_name: m.querySelector('#sCls').value.trim(),
            subject: m.querySelector('#sSubj').value,
            reason: m.querySelector('#sReason').value,
            teacher_name: m.querySelector('#sGv').value,
            support_plan: m.querySelector('#sPlan').value.trim(),
            start_date: m.querySelector('#sDate').value || null,
            note: m.querySelector('#sNote').value.trim()
          });
          TCM.App.closeModal();
          TCM.App.toast('Đã lưu học sinh cần hỗ trợ.', 'success');
          renderQuality(el);
        } catch (err) { TCM.App.toast(err.message, 'error'); }
      };
    });
  }

  /* ========================================================================
     8. BÁO CÁO TỔNG HỢP (BAO_CAO) + XUẤT EXCEL / IN PDF
     ======================================================================== */
  let repFrom = '2026-08-01';
  let repTo = '2026-12-31';

  function exportAllToExcel() {
    if (!window.XLSX) return TCM.App.toast('Chưa tải xong thư viện SheetJS.', 'warn');
    const data = TCM.Store.getData();
    const wb = XLSX.utils.book_new();
    const addSheet = (name, rows) => {
      const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ thong_bao: 'Chưa có dữ liệu' }]);
      XLSX.utils.book_append_sheet(wb, ws, name);
    };
    addSheet('DS_GIAO_VIEN', data.teachers);
    addSheet('PHAN_CONG', data.assignments.map(a => ({ ...a, thuc_day: TCM.Analytics.calcNetPeriods(a) })));
    addSheet('CONG_VIEC', data.tasks);
    addSheet('TIEN_DO_CT', data.progress);
    addSheet('SINH_HOAT_TO', data.meetings);
    addSheet('CHAT_LUONG_HS', data.quality);
    addSheet('HS_PHU_DAO', data.support_students);
    XLSX.writeFile(wb, `To_Chuyen_Mon_360_${TCM.Analytics.todayIso()}.xlsx`);
    TCM.App.toast('Đã xuất file Excel tổng hợp 7 bảng!', 'success');
  }

  function renderReport(el) {
    const data = TCM.Store.getData();
    const s = data.settings;
    const r = TCM.Analytics.computeReport(data, repFrom, repTo);

    el.innerHTML = `
      <div class="card no-print">
        <div class="card-head" style="margin-bottom:0;">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <label style="font-weight:600;font-size:13px;">Từ ngày:</label>
            <input type="date" class="form-control" id="repFrom" value="${esc(repFrom)}" style="width:auto;">
            <label style="font-weight:600;font-size:13px;">Đến ngày:</label>
            <input type="date" class="form-control" id="repTo" value="${esc(repTo)}" style="width:auto;">
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-soft btn-sm" id="btnExportXlsx">📥 Xuất Excel (.xlsx)</button>
            <button class="btn btn-primary btn-sm" onclick="window.print()">🖨️ In / Xuất PDF</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div style="text-align:center;margin-bottom:16px;">
          <div style="font-size:13px;color:#4b5563;">${esc(s.school_name)} · ${esc(s.dept_name)}</div>
          <h2 style="margin:4px 0;font-size:18px;">BÁO CÁO HOẠT ĐỘNG TỔ CHUYÊN MÔN</h2>
          <div style="font-size:12.5px;color:#6b7280;">Năm học ${esc(s.school_year)} (${esc(s.semester)}) · Kỳ báo cáo: ${esc(repFrom)} → ${esc(repTo)} · Tổ trưởng: ${esc(s.leader_name)}</div>
        </div>

        <h4>1. Tổng hợp công việc trong kỳ</h4>
        <ul>
          <li>Tổng số nhiệm vụ trong kỳ: <strong>${r.tasksInRangeCount}</strong> — Đã hoàn thành: <strong>${r.doneInRangeCount}</strong> (<strong>${r.rateInRange}%</strong>).</li>
          <li>Tổng số đang thực hiện (toàn tổ): <strong>${r.statusCounts['Đang làm']}</strong> — Quá hạn hiện tại: <strong style="color:var(--red);">${r.overdueCount}</strong>.</li>
        </ul>

        <h4>2. Sinh hoạt chuyên môn</h4>
        <ul>
          <li>Số buổi đã tổ chức trong kỳ: <strong>${r.meetingsInRangeCount}</strong> (tổng năm học: ${r.meetingCount} buổi).</li>
          <li>Lần sinh hoạt gần nhất: <strong>${esc(r.lastMeetingDate || 'Chưa có')}</strong>.</li>
        </ul>

        <h4>3. Tiến độ chương trình</h4>
        <p>Đúng/vượt tiến độ: <strong>${r.onTrackCount}</strong> lượt · Chậm tiến độ: <strong style="color:var(--red);">${r.delayedCount}</strong> lượt.</p>
        ${r.delayedProgress.length ? `
          <div class="table-wrap" style="margin-bottom:12px;">
            <table class="tcm-table">
              <thead><tr><th>Lớp</th><th>Môn</th><th>Giáo viên</th><th>Tuần</th><th>Chênh lệch (tiết)</th></tr></thead>
              <tbody>${r.delayedProgress.map(p => `<tr><td>${esc(p.class_name)}</td><td>${esc(p.subject)}</td><td>${esc(p.teacher_name)}</td><td>${p.week_num}</td><td style="color:var(--red);font-weight:700;">${p.diff}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        ` : ''}

        <h4>4. Chất lượng học sinh</h4>
        <ul>
          <li>Tỷ lệ HS chưa đạt trung bình cuối kỳ: <strong>${r.avgFailPct.toFixed(1)}%</strong>.</li>
          <li>Số học sinh đang trong danh sách phụ đạo / bồi dưỡng: <strong>${r.supportCount}</strong> em.</li>
        </ul>

        <h4>5. Nhiệm vụ quá hạn cần xử lý ngay</h4>
        ${r.overdueList.length === 0 ? '<p style="color:var(--green);">Không có nhiệm vụ quá hạn.</p>' : `
          <div class="table-wrap" style="margin-bottom:12px;">
            <table class="tcm-table">
              <thead><tr><th>Nội dung công việc</th><th>Người chủ trì</th><th>Hạn hoàn thành</th></tr></thead>
              <tbody>${r.overdueList.map(t => `<tr><td>${esc(t.title)}</td><td>${esc(t.owner)}</td><td>${esc(t.due_date)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        `}

        <h4>6. Đề xuất / Kiến nghị của Tổ</h4>
        <textarea class="form-control" id="repProp" rows="3" placeholder="Nhập đề xuất, kiến nghị gửi BGH...">${esc(s.report_proposals || '')}</textarea>
        <div class="no-print" style="margin-top:8px;text-align:right;">
          <button class="btn btn-soft btn-sm" id="btnSaveProp">💾 Lưu đề xuất</button>
        </div>
      </div>
    `;

    el.querySelector('#repFrom').onchange = (e) => { repFrom = e.target.value; renderReport(el); };
    el.querySelector('#repTo').onchange = (e) => { repTo = e.target.value; renderReport(el); };
    el.querySelector('#btnExportXlsx').onclick = exportAllToExcel;
    el.querySelector('#btnSaveProp').onclick = async () => {
      try {
        await TCM.Store.updateSettings({ report_proposals: el.querySelector('#repProp').value });
        TCM.App.toast('Đã lưu mục Đề xuất / Kiến nghị.', 'success');
      } catch (err) { TCM.App.toast(err.message, 'error'); }
    };
  }

  /* ========================================================================
     9. THIẾT LẬP HỆ THỐNG & KẾT NỐI SUPABASE (THIET_LAP)
     ======================================================================== */
  function renderSettings(el) {
    const s = TCM.Store.getData().settings;
    const cfg = TCM.Store.getSupabaseConfig();
    const isCloud = TCM.Store.getMode() === 'cloud';
    const canEdit = TCM.Store.isLeader();

    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div><h3>🔌 Kết nối Supabase (Cơ sở dữ liệu dùng chung cho cả Tổ)</h3><p class="card-sub">Dán Project URL và Anon Public Key từ Supabase để mọi giáo viên đăng nhập cập nhật cùng 1 kho dữ liệu</p></div>
          <span class="cloud-pill ${isCloud ? 'cloud' : 'local'}">${isCloud ? '☁️ Đã kết nối Supabase Cloud' : '💾 Đang chạy Cục bộ (Demo)'}</span>
        </div>
        <div class="grid-2">
          <div class="form-group"><label>Supabase Project URL</label><input class="form-control" id="sbUrl" value="${esc(cfg.url)}" placeholder="https://xxxxx.supabase.co"></div>
          <div class="form-group"><label>Supabase Anon Public Key</label><input class="form-control" id="sbKey" value="${esc(cfg.anonKey)}" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="btnSaveSb">Lưu cấu hình &amp; Kết nối Supabase</button>
          ${isCloud ? '<button class="btn btn-soft btn-sm" id="btnSeedCloud">⬆️ Đẩy dữ liệu mẫu lên Cloud</button>' : ''}
          ${isCloud ? '<button class="btn btn-outline btn-sm" id="btnRefreshCloud">🔄 Tải lại từ Cloud</button>' : ''}
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div><h3>⚙️ Thông tin Trường / Tổ &amp; Ngưỡng cảnh báo</h3><p class="card-sub">Áp dụng tự động cho Dashboard và Báo cáo</p></div>
          ${canEdit ? '<button class="btn btn-primary btn-sm" id="btnSaveSet">💾 Lưu thiết lập</button>' : '<span class="badge badge-gray">Chỉ Tổ trưởng được chỉnh sửa</span>'}
        </div>
        <div class="grid-3">
          <div class="form-group"><label>Tên trường</label><input class="form-control" id="setSchool" value="${esc(s.school_name)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Tổ chuyên môn</label><input class="form-control" id="setDept" value="${esc(s.dept_name)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Tổ trưởng phụ trách</label><input class="form-control" id="setLeader" value="${esc(s.leader_name)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Năm học</label><input class="form-control" id="setYear" value="${esc(s.school_year)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Học kỳ hiện tại</label><input class="form-control" id="setSem" value="${esc(s.semester)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Cấp học</label><input class="form-control" id="setLvl" value="${esc(s.school_level)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Cảnh báo sắp đến hạn (ngày)</label><input type="number" class="form-control" id="setDue" value="${esc(s.warn_due_days)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Tối đa giữa 2 lần SH tổ (ngày)</label><input type="number" class="form-control" id="setMeet" value="${esc(s.warn_meeting_days)}" ${!canEdit ? 'disabled' : ''}></div>
          <div class="form-group"><label>Ngưỡng % HS chưa đạt cảnh báo</label><input type="number" class="form-control" id="setFail" value="${esc(s.warn_fail_pct)}" ${!canEdit ? 'disabled' : ''}></div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>💾 Sao lưu / Khôi phục nhanh (JSON)</h3></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" id="btnBackupJson">⬇️ Tải bản sao lưu (.json)</button>
          <label class="btn btn-soft btn-sm" style="cursor:pointer;">⬆️ Khôi phục từ (.json)<input type="file" id="inpRestoreJson" accept=".json" style="display:none;"></label>
        </div>
      </div>
    `;

    el.querySelector('#btnSaveSb').onclick = async () => {
      TCM.Store.saveSupabaseConfig(el.querySelector('#sbUrl').value, el.querySelector('#sbKey').value);
      const res = await TCM.Store.initSupabase();
      TCM.App.refreshTopbar();
      if (res.connected && !res.loggedIn) {
        TCM.App.toast('Đã lưu cấu hình Supabase! Vui lòng đăng nhập tài khoản giáo viên.', 'success');
        TCM.App.openAuthModal();
      } else if (res.connected && res.loggedIn) {
        TCM.App.toast('Đã kết nối và đồng bộ Supabase thành công!', 'success');
        renderSettings(el);
      } else {
        TCM.App.toast('Đã chuyển về chế độ cục bộ.', 'info');
        renderSettings(el);
      }
    };

    const seedBtn = el.querySelector('#btnSeedCloud');
    if (seedBtn) seedBtn.onclick = async () => {
      if (!confirm('Đẩy toàn bộ dữ liệu mẫu hiện tại lên Supabase Cloud?')) return;
      try {
        await TCM.Store.pushLocalSampleToCloud();
        TCM.App.toast('Đã đẩy dữ liệu mẫu lên Supabase thành công!', 'success');
      } catch (err) { TCM.App.toast(err.message, 'error'); }
    };

    const refBtn = el.querySelector('#btnRefreshCloud');
    if (refBtn) refBtn.onclick = async () => {
      await TCM.Store.syncFromCloud();
      TCM.App.toast('Đã tải dữ liệu mới nhất từ Supabase.', 'success');
      renderSettings(el);
    };

    const saveSet = el.querySelector('#btnSaveSet');
    if (saveSet) saveSet.onclick = async () => {
      try {
        await TCM.Store.updateSettings({
          school_name: el.querySelector('#setSchool').value.trim(),
          dept_name: el.querySelector('#setDept').value.trim(),
          leader_name: el.querySelector('#setLeader').value.trim(),
          school_year: el.querySelector('#setYear').value.trim(),
          semester: el.querySelector('#setSem').value.trim(),
          school_level: el.querySelector('#setLvl').value.trim(),
          warn_due_days: Number(el.querySelector('#setDue').value) || 3,
          warn_meeting_days: Number(el.querySelector('#setMeet').value) || 14,
          warn_fail_pct: Number(el.querySelector('#setFail').value) || 15
        });
        TCM.App.refreshTopbar();
        TCM.App.toast('Đã lưu thiết lập hệ thống.', 'success');
      } catch (err) { TCM.App.toast(err.message, 'error'); }
    };

    el.querySelector('#btnBackupJson').onclick = () => {
      const blob = new Blob([TCM.Store.exportJson()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `tcm360_backup_${TCM.Analytics.todayIso()}.json`;
      a.click();
    };

    el.querySelector('#inpRestoreJson').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          TCM.Store.importJson(r.result);
          TCM.App.toast('Đã khôi phục dữ liệu thành công!', 'success');
          TCM.App.switchTab('dashboard');
        } catch (err) { TCM.App.toast('File JSON không hợp lệ.', 'error'); }
      };
      r.readAsText(f);
    };
  }

  window.TCM.Views = {
    dashboard: renderDashboard,
    teachers: renderTeachers,
    assignments: renderAssignments,
    tasks: renderTasks,
    progress: renderProgress,
    meetings: renderMeetings,
    quality: renderQuality,
    report: renderReport,
    settings: renderSettings
  };
})();
