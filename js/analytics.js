window.TCM = window.TCM || {};

(function () {
  const POSITION_REDUCTION = {
    'Tổ trưởng': 3,
    'Tổ phó': 1,
    'GVCN': 4,
    'Thành viên': 0
  };

  function getReducedPeriods(position) {
    return POSITION_REDUCTION[position] !== undefined ? POSITION_REDUCTION[position] : 0;
  }

  function calcNetPeriods(a) {
    const tkb = Number(a.weekly_periods) || 0;
    const red = a.reduced_periods !== undefined && a.reduced_periods !== '' ? Number(a.reduced_periods) : getReducedPeriods(a.position);
    const ext = Number(a.extra_periods) || 0;
    return tkb - red + ext;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function diffDays(dateStrA, dateStrB) {
    if (!dateStrA || !dateStrB) return null;
    const a = new Date(String(dateStrA).slice(0, 10) + 'T00:00:00');
    const b = new Date(String(dateStrB).slice(0, 10) + 'T00:00:00');
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
    return Math.round((a.getTime() - b.getTime()) / 86400000);
  }

  function getTaskWarning(task, warnDueDays = 3) {
    if (task.status === 'Hoàn thành') return 'Hoàn thành';
    if (!task.due_date) return 'Còn thời gian';
    const delta = diffDays(task.due_date, todayIso());
    if (delta === null) return 'Còn thời gian';
    if (delta < 0) return 'Quá hạn';
    if (delta <= Number(warnDueDays || 3)) return 'Sắp đến hạn';
    return 'Còn thời gian';
  }

  function getProgressStatus(item) {
    const diff = (Number(item.actual_periods) || 0) - (Number(item.planned_periods) || 0);
    if (diff < 0) return { diff, status: 'Chậm' };
    if (diff === 0) return { diff, status: 'Đúng tiến độ' };
    return { diff, status: 'Vượt tiến độ' };
  }

  function getFailPct(q) {
    const total = Number(q.total_students) || 0;
    if (total <= 0) return 0;
    return ((Number(q.final_chuadat) || 0) / total) * 100;
  }

  function computeDashboard(data) {
    const s = data.settings || {};
    const warnDue = Number(s.warn_due_days || 3);
    const warnMeet = Number(s.warn_meeting_days || 14);
    const warnFail = Number(s.warn_fail_pct || 15);

    const tasks = data.tasks || [];
    const enrichedTasks = tasks.map(t => ({
      ...t,
      warning: getTaskWarning(t, warnDue)
    }));

    const totalTasks = enrichedTasks.length;
    const doneTasks = enrichedTasks.filter(t => t.status === 'Hoàn thành').length;
    const overdueTasks = enrichedTasks.filter(t => t.warning === 'Quá hạn');
    const dueSoonTasks = enrichedTasks.filter(t => t.warning === 'Sắp đến hạn');
    const taskCompletionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const top5Urgent = [...overdueTasks, ...dueSoonTasks]
      .sort((a, b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')))
      .slice(0, 5);

    const statusCounts = {
      'Chưa làm': enrichedTasks.filter(t => t.status === 'Chưa làm').length,
      'Đang làm': enrichedTasks.filter(t => t.status === 'Đang làm').length,
      'Hoàn thành': doneTasks,
      'Tạm hoãn': enrichedTasks.filter(t => t.status === 'Tạm hoãn').length
    };

    const progress = (data.progress || []).map(p => ({ ...p, ...getProgressStatus(p) }));
    const onTrackCount = progress.filter(p => p.status !== 'Chậm').length;
    const onTrackRate = progress.length > 0 ? Math.round((onTrackCount / progress.length) * 100) : 0;
    const delayedProgress = progress.filter(p => p.status === 'Chậm');

    // Chênh lệch tiết lũy kế theo lớp (cho biểu đồ Dashboard)
    const classDiffMap = {};
    progress.forEach(p => {
      const cls = p.class_name || 'Khác';
      classDiffMap[cls] = (classDiffMap[cls] || 0) + p.diff;
    });

    // Sinh hoạt chuyên môn
    const meetings = [...(data.meetings || [])].sort((a, b) => String(b.meeting_date || '').localeCompare(String(a.meeting_date || '')));
    const lastMeetingDate = meetings.length ? meetings[0].meeting_date : null;
    const daysSinceMeeting = lastMeetingDate ? diffDays(todayIso(), lastMeetingDate) : null;
    const meetingOverdue = daysSinceMeeting !== null && daysSinceMeeting > warnMeet;

    // Chất lượng học sinh
    const quality = data.quality || [];
    const failPcts = quality.filter(q => Number(q.total_students) > 0).map(q => getFailPct(q));
    const avgFailPct = failPcts.length ? (failPcts.reduce((a, b) => a + b, 0) / failPcts.length) : 0;
    const supportCount = (data.support_students || []).length;

    return {
      totalTasks,
      doneTasks,
      taskCompletionRate,
      overdueCount: overdueTasks.length,
      dueSoonCount: dueSoonTasks.length,
      top5Urgent,
      statusCounts,
      progressTotal: progress.length,
      onTrackCount,
      delayedCount: delayedProgress.length,
      onTrackRate,
      delayedProgress,
      classDiffMap,
      meetingCount: meetings.length,
      lastMeetingDate,
      daysSinceMeeting,
      meetingOverdue,
      avgFailPct,
      failOverThreshold: avgFailPct > warnFail,
      supportCount,
      warnDue,
      warnMeet,
      warnFail
    };
  }

  function computeReport(data, fromDate, toDate) {
    const dash = computeDashboard(data);
    const inRange = (d) => {
      if (!d) return false;
      const s = String(d).slice(0, 10);
      if (fromDate && s < fromDate) return false;
      if (toDate && s > toDate) return false;
      return true;
    };

    const tasksInRange = (data.tasks || []).filter(t => inRange(t.assigned_date) || inRange(t.due_date));
    const doneInRange = tasksInRange.filter(t => t.status === 'Hoàn thành').length;
    const meetingsInRange = (data.meetings || []).filter(m => inRange(m.meeting_date));

    return {
      ...dash,
      tasksInRangeCount: tasksInRange.length,
      doneInRangeCount: doneInRange,
      rateInRange: tasksInRange.length ? Math.round((doneInRange / tasksInRange.length) * 100) : 0,
      meetingsInRangeCount: meetingsInRange.length,
      overdueList: (data.tasks || []).filter(t => getTaskWarning(t, dash.warnDue) === 'Quá hạn')
    };
  }

  window.TCM.Analytics = {
    POSITION_REDUCTION,
    getReducedPeriods,
    calcNetPeriods,
    todayIso,
    diffDays,
    getTaskWarning,
    getProgressStatus,
    getFailPct,
    computeDashboard,
    computeReport
  };
})();
