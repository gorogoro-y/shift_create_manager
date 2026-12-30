// js/state.js
// グローバルState管理、LocalStorage、ファイル保存・読込、共通ヘルパー

const now = new Date();
const initialDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

let state = {
    currentYear: now.getFullYear(),
    currentMonth: now.getMonth() + 1,
    selectedAssignmentDate: initialDateStr,
    members: [],
    schedule: {},
    courseAssignments: {},
    routes: [],
    courseVersions: [],
    editingCourseVersionId: null,
    courses: [
        { id: 'c_01', order: 1, name: '01コース' },
        { id: 'c_02', order: 2, name: '02コース' },
        { id: 'c_03', order: 3, name: '03コース' },
        { id: 'c_04', order: 4, name: '04コース' },
        { id: 'c_05', order: 5, name: '05コース' },
        { id: 'c_06', order: 6, name: '06コース' },
        { id: 'c_07', order: 7, name: '07コース' },
        { id: 'c_08', order: 8, name: '08コース' },
        { id: 'c_09', order: 9, name: '09コース' },
        { id: 'c_10', order: 10, name: '10コース' },
        { id: 'c_11', order: 11, name: '11コース' },
        { id: 'c_12', order: 12, name: '12コース' },
        { id: 'c_13', order: 13, name: '13コース' },
        { id: 'c_14', order: 14, name: '14コース' },
        { id: 'c_15', order: 15, name: '15コース' },
        { id: 'c_16', order: 16, name: '16コース' },
        { id: 'c_17', order: 17, name: '17コース' },
        { id: 'c_18', order: 18, name: '18コース' },
        { id: 'c_19', order: 19, name: '19コース' },
        { id: 'c_20', order: 20, name: '20コース' },
        { id: 'c_21', order: 21, name: '21コース' },
        { id: 'c_22', order: 22, name: '22コース' },
        { id: 'c_23', order: 23, name: '23コース' },
        { id: 'c_24', order: 24, name: '24コース' },
        { id: 'c_25', order: 25, name: '25コース' },
        { id: 'c_26', order: 26, name: '26コース' },
        { id: 'c_27', order: 27, name: '27コース' },
        { id: 'c_28', order: 28, name: '28コース' },
        { id: 'c_29', order: 29, name: '29コース' },
        { id: 'c_30', order: 30, name: '30コース' },
        { id: 'c_31', order: 31, name: '31コース' }
    ],
    courseGroups: [],
    adjacentSchedules: {},
    adjacentCourseAssignments: {},
    shiftTypes: [
        { id: 't1', name: '通し', shortName: '通', count: 14, color: '#3b82f6' },
        { id: 't2', name: '単独', shortName: '単', count: 17, color: '#10b981' }
    ],
    colorTypes: [
        { id: 'c1', name: '点呼', shortName: '点', color: '#ef4444', printFill: false },
        { id: 'c2', name: 'ナイト', shortName: '夜', color: '#8b5cf6', printFill: false },
        { id: 'c3', name: '1t', shortName: '1t', color: '#06b6d4', printFill: false },
        { id: 'c4', name: '教育', shortName: '教', color: '#10b981', printFill: false },
        { id: 'c5', name: '臨時', shortName: '臨', color: '#f59e0b', printFill: false }
    ],
    badgeTypes: [
        { id: 'b_mt', name: 'ミーティング', shortName: 'MT', color: '#7c3aed' }
    ],
    staffAttributes: [
        { id: 'attr_1t', name: '1t', shortName: '1t', color: '#0284c7' },
        { id: 'attr_tenko', name: '点呼', shortName: '点', color: '#dc2626' },
        { id: 'attr_night', name: 'ナイト', shortName: '夜', color: '#7c3aed' }
    ],
    holidayTypes: [
        { id: 'h_rest', name: '公休', shortName: '休', color: '#f43f5e' },
        { id: 'h_designated', name: '指定休', shortName: '指', color: '#f59e0b' },
        { id: 'h_paid', name: '有給', shortName: '有', color: '#10b981' },
        { id: 'h_standby', name: '待機', shortName: '待', color: '#8b5cf6' },
        { id: 'h_checkup', name: '健康診断', shortName: '健診', color: '#14b8a6' }
    ],
    generatorRules: {
        holidayNextSingle: true,
        maxConsecutiveThrough: 2,
        oddRemainderPriority: 'single'
    },
    dailyRequired: {},
    dailyEvents: {},
    actualWorkTimes: {},
    workTimeSplitMode: 'sum',
    courseCompatData: {
        periodLabel: '',
        rows: [],
        startTimes: [
            { courseName: 'K', startSec: 2 * 3600 + 30 * 60 },
            { courseName: 'A', startSec: 2 * 3600 + 40 * 60 },
            { courseName: 'B', startSec: 2 * 3600 + 40 * 60 },
            { courseName: 'C', startSec: 2 * 3600 + 45 * 60 },
            { courseName: 'D', startSec: 3 * 3600 + 10 * 60 },
            { courseName: 'E', startSec: 3 * 3600 + 10 * 60 },
            { courseName: '①a', startSec: 3 * 3600 + 15 * 60 },
            { courseName: '①b', startSec: 3 * 3600 + 15 * 60 },
            { courseName: 'F', startSec: 3 * 3600 + 45 * 60 },
            { courseName: 'G', startSec: 3 * 3600 + 45 * 60 },
            { courseName: 'H', startSec: 4 * 3600 + 5 * 60 },
            { courseName: 'I', startSec: 4 * 3600 + 15 * 60 },
            { courseName: '①c', startSec: 4 * 3600 + 30 * 60 },
            { courseName: 'J', startSec: 4 * 3600 + 40 * 60 }
        ]
    },
    selectedStamp: '休',
    tab1Mode: 'normal',
    tab2Mode: 'normal',
    selectedTool: { category: 'shift', id: 't1' },
    activeTab: 1,
    activeStaffFilter: null,
    activeAssignmentStaffFilter: null,
    activeAssignmentShiftFilter: null,
    printMode: 'thinking',
    printPeriod: 'first',
    printCutoffDay: 15,
    printBranchTitle: '福岡支店 (ローソンB/C便)',
    printScale: 100,
    printRowHeight: 5.5,
    courseHistoryBase: {
        baseDate: '2026-10-15',
        records: {} // { [memberId]: { [courseId]: number } }
    },
    courseHistoryAlertDays: 20,
    courseHistoryAlertColor: '#fef08a', // 薄黄色
    courseHistoryRecentDays: 7, // 直近乗務ハイライト（7日以内）
    courseHistoryRecentColor: '#f97316', // オレンジ
    courseHistoryPrintRowHeight: 5.0, // タブ5印刷時の行の高さ（mm）
    activeFocusedMemberId: null
};

function getMemberRole(member) {
    if (!member) return 'normal';
    if (member.role) return member.role;
    if (member.name && member.name.includes('リーダー')) return 'leader';
    return 'normal';
}
window.getMemberRole = getMemberRole;

function getCurrentMonthKey() {
    return `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
}

function isMemberActiveInMonth(member, monthKey = null) {
    if (!member) return false;
    const mk = monthKey || getCurrentMonthKey();
    const join = (member.joinMonth || '').trim();
    const retire = (member.retireMonth || '').trim();
    if (join && mk < join) return false;
    if (retire && mk > retire) return false;
    return true;
}

function getActiveMembersForCurrentMonth() {
    const mk = getCurrentMonthKey();
    return (state.members || []).filter(m => isMemberActiveInMonth(m, mk));
}
window.getCurrentMonthKey = getCurrentMonthKey;
window.isMemberActiveInMonth = isMemberActiveInMonth;
window.getActiveMembersForCurrentMonth = getActiveMembersForCurrentMonth;


function saveData() {
    try {
        localStorage.setItem('shift_app_state', JSON.stringify(state));
        const monthDocId = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
        localStorage.setItem(`shift_app_month_${monthDocId}`, JSON.stringify(state.schedule));
        localStorage.setItem(`shift_app_courses_${monthDocId}`, JSON.stringify(state.courseAssignments));
        localStorage.setItem(`shift_app_events_${monthDocId}`, JSON.stringify(state.dailyEvents || {}));
        localStorage.setItem(`shift_app_worktimes_${monthDocId}`, JSON.stringify(state.actualWorkTimes || {}));
        if (!state.adjacentSchedules) state.adjacentSchedules = {};
        state.adjacentSchedules[monthDocId] = JSON.parse(JSON.stringify(state.schedule));
    } catch (e) {
        console.error('Failed to save state', e);
    }
}

function loadData() {
    const saved = localStorage.getItem('shift_app_state');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            state = { ...state, ...parsed };
            if (!state.dailyEvents) state.dailyEvents = {};
            if (!state.actualWorkTimes) state.actualWorkTimes = {};
            if (!state.workTimeSplitMode) state.workTimeSplitMode = 'sum';
            if (!state.courseCompatData) {
                state.courseCompatData = { periodLabel: '', rows: [], startTimes: [] };
            }
            if (!state.courses || state.courses.length === 0) {
                initDefaultCourses();
            }
            if (!Array.isArray(state.routes)) {
                state.routes = [];
            }
            if (!Array.isArray(state.courseVersions)) {
                state.courseVersions = [];
            }
            if (!Array.isArray(state.badgeTypes)) {
                state.badgeTypes = [
                    { id: 'b_mt', name: 'ミーティング', shortName: 'MT', color: '#7c3aed' }
                ];
            }
            if (!state.courseGroups) {
                state.courseGroups = [];
            }
            if (!state.holidayTypes || state.holidayTypes.length === 0) {
                state.holidayTypes = [
                    { id: 'h_rest', name: '公休', shortName: '休', color: '#f43f5e' },
                    { id: 'h_designated', name: '指定休', shortName: '指', color: '#f59e0b' },
                    { id: 'h_paid', name: '有給', shortName: '有', color: '#10b981' },
                    { id: 'h_standby', name: '待機', shortName: '待', color: '#8b5cf6' },
                    { id: 'h_checkup', name: '健康診断', shortName: '健診', color: '#14b8a6' }
                ];
            }
            if (state.printRowHeight === undefined || state.printRowHeight === null || isNaN(state.printRowHeight)) {
                state.printRowHeight = 5.5;
            }
            if (!state.courseHistoryBase) {
                state.courseHistoryBase = { baseDate: '2026-10-15', records: {} };
            }
            if (state.courseHistoryAlertDays === undefined || isNaN(state.courseHistoryAlertDays)) {
                state.courseHistoryAlertDays = 20;
            }
            if (state.courseHistoryAlertColor === undefined || !state.courseHistoryAlertColor) {
                state.courseHistoryAlertColor = '#fef08a';
            }
            if (state.courseHistoryRecentDays === undefined || isNaN(state.courseHistoryRecentDays)) {
                state.courseHistoryRecentDays = 7;
            }
            if (!state.courseHistoryRecentColor) {
                state.courseHistoryRecentColor = '#f97316';
            }
            if (state.courseHistoryPrintRowHeight === undefined || isNaN(state.courseHistoryPrintRowHeight)) {
                state.courseHistoryPrintRowHeight = 5.0;
            }
        } catch (e) {
            console.error('Failed to load state', e);
        }
    }

    state.currentYear = now.getFullYear();
    state.currentMonth = now.getMonth() + 1;
    ensureSelectedDateInMonth();

    const currentDocId = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
    const cachedMonth = localStorage.getItem(`shift_app_month_${currentDocId}`);
    if (cachedMonth) {
        try { state.schedule = JSON.parse(cachedMonth); } catch (e) {}
    }
    const cachedCourses = localStorage.getItem(`shift_app_courses_${currentDocId}`);
    if (cachedCourses) {
        try { state.courseAssignments = JSON.parse(cachedCourses); } catch (e) {}
    }

    if (!state.members || state.members.length === 0) {
        initDefaultMembers();
    }

    ensureStaffCodes();
    ensureCourseVersions();

    const monthDisplay = document.getElementById('current-month-display');
    if (monthDisplay) {
        monthDisplay.innerText = `${state.currentYear}年 ${state.currentMonth}月`;
    }

    fetchAdjacentMonthSchedules();
}

function initDefaultCourses() {
    state.courses = [];
    for (let i = 1; i <= 31; i++) {
        const numStr = i < 10 ? '0' + i : String(i);
        state.courses.push({
            id: 'c_' + numStr,
            order: i,
            name: `${numStr}コース`,
            isRequired: true
        });
    }
}

function getAdjacentMonthKeys(year, month) {
    let prevY = year, prevM = month - 1;
    if (prevM < 1) { prevM = 12; prevY--; }
    const prevKey = `${prevY}-${String(prevM).padStart(2, '0')}`;

    let nextY = year, nextM = month + 1;
    if (nextM > 12) { nextM = 1; nextY++; }
    const nextKey = `${nextY}-${String(nextM).padStart(2, '0')}`;

    return { prevKey, nextKey };
}


function ensureSelectedDateInMonth() {
    const prefix = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
    if (!state.selectedAssignmentDate || !state.selectedAssignmentDate.startsWith(prefix)) {
        state.selectedAssignmentDate = `${prefix}-01`;
    }
}

function getMonthDays() {
    const days = [];
    const numDays = new Date(state.currentYear, state.currentMonth, 0).getDate();
    const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
    for (let d = 1; d <= numDays; d++) {
        const date = new Date(state.currentYear, state.currentMonth - 1, d);
        const dayOfWeekNum = date.getDay();
        const dateStr = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        days.push({
            day: d,
            dayOfWeek: dayNames[dayOfWeekNum],
            dateStr: dateStr,
            isSunday: dayOfWeekNum === 0,
            isSaturday: dayOfWeekNum === 6
        });
    }
    return days;
}

function changeMonth(delta) {
    saveData();
    state.currentMonth += delta;
    if (state.currentMonth > 12) {
        state.currentMonth = 1;
        state.currentYear++;
    } else if (state.currentMonth < 1) {
        state.currentMonth = 12;
        state.currentYear--;
    }
    const monthDisplay = document.getElementById('current-month-display');
    if (monthDisplay) {
        monthDisplay.innerText = `${state.currentYear}年 ${state.currentMonth}月`;
    }
    ensureSelectedDateInMonth();

    const newMonthDocId = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
    const cachedMonth = localStorage.getItem(`shift_app_month_${newMonthDocId}`);
    state.schedule = cachedMonth ? JSON.parse(cachedMonth) : {};
    const cachedCourses = localStorage.getItem(`shift_app_courses_${newMonthDocId}`);
    state.courseAssignments = cachedCourses ? JSON.parse(cachedCourses) : {};
    const cachedEvents = localStorage.getItem(`shift_app_events_${newMonthDocId}`);
    if (cachedEvents) {
        state.dailyEvents = { ...(state.dailyEvents || {}), ...JSON.parse(cachedEvents) };
    }
    const cachedWorkTimes = localStorage.getItem(`shift_app_worktimes_${newMonthDocId}`);
    state.actualWorkTimes = cachedWorkTimes ? JSON.parse(cachedWorkTimes) : {};

    fetchAdjacentMonthSchedules();
    if (isCloudConnected) {
        listenToCurrentMonthShift();
    } else {
        renderAll();
    }
}

function updateViewportLock(tabNum) {
    const lockedTabs = [1, 2, 3, 5, 6];
    if (lockedTabs.includes(tabNum)) {
        document.body.classList.add('app-viewport-locked');
    } else {
        document.body.classList.remove('app-viewport-locked');
    }
}

function switchTab(tabNum) {
    document.body.classList.remove('printing-mode-5', 'printing-mode-6');
    if (tabNum === 1 && typeof lockTab1 === 'function') {
        lockTab1();
    }
    if (tabNum === 5 && typeof lockTab5 === 'function') {
        lockTab5();
    }
    state.activeTab = tabNum;
    updateViewportLock(tabNum);
    const tabKeys = [1, 2, 3, 4, 5, 6, 'settings'];
    tabKeys.forEach(key => {
        const view = document.getElementById(`view-mode-${key}`);
        const btn = document.getElementById(`tab-btn-${key}`);
        if (view && btn) {
            if (key === tabNum) {
                view.classList.remove('hidden');
                if (key === 'settings') {
                    btn.className = "ml-auto px-3 sm:px-4 py-2 rounded-lg bg-slate-800 text-white shadow-sm transition font-bold flex items-center gap-1.5";
                } else {
                    btn.className = "px-3 sm:px-4 py-2 rounded-lg bg-white text-indigo-600 shadow-sm transition font-bold";
                }
            } else {
                view.classList.add('hidden');
                if (key === 'settings') {
                    btn.className = "ml-auto px-3 sm:px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 transition font-bold flex items-center gap-1.5 border border-slate-200 bg-white/70 hover:bg-white shadow-2xs";
                } else {
                    btn.className = "px-3 sm:px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 transition font-bold";
                }
            }
        }
    });
    renderAll();
}

function getRandomColor() {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#6366f1', '#d97706'];
    return colors[Math.floor(Math.random() * colors.length)];
}

function getHolidayType(val) {
    if (!val || !state.holidayTypes) return null;
    return state.holidayTypes.find(h => h.shortName === val || h.id === val || h.name === val) || null;
}

function isHolidayValue(val) {
    if (!val) return false;
    if (['休', '指', '有', '待', '健診', '健'].includes(val)) return true;
    return !!getHolidayType(val);
}

function getCellData(key) {
    const raw = state.schedule[key];
    if (!raw) return { shiftId: '', colorId: '', isPinned: false, isGeneratedHoliday: false, isGeneratedShift: false };
    if (typeof raw === 'object' && raw !== null) {
        return {
            shiftId: raw.shiftId || '',
            colorId: raw.colorId || '',
            isPinned: !!raw.isPinned,
            isGeneratedHoliday: !!raw.isGeneratedHoliday,
            isGeneratedShift: !!raw.isGeneratedShift
        };
    }
    if (isHolidayValue(raw)) {
        return { shiftId: raw, colorId: '', isPinned: false, isGeneratedHoliday: false, isGeneratedShift: false };
    }
    const isShift = state.shiftTypes.some(s => s.id === raw);
    if (isShift) return { shiftId: raw, colorId: '', isPinned: false, isGeneratedHoliday: false, isGeneratedShift: false };
    const isColor = state.colorTypes.some(c => c.id === raw);
    if (isColor) return { shiftId: '', colorId: raw, isPinned: false, isGeneratedHoliday: false, isGeneratedShift: false };
    return { shiftId: raw, colorId: '', isPinned: false, isGeneratedHoliday: false, isGeneratedShift: false };
}

function getCellDataForAnyDate(memberId, dateStr) {
    const key = `${memberId}_${dateStr}`;
    const monthKey = dateStr.substring(0, 7);
    const currentMonthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;

    if (monthKey === currentMonthKey) {
        return getCellData(key);
    }

    if (!state.adjacentSchedules) state.adjacentSchedules = {};
    if (!state.adjacentSchedules[monthKey]) {
        const cached = localStorage.getItem(`shift_app_month_${monthKey}`);
        if (cached) {
            try { state.adjacentSchedules[monthKey] = JSON.parse(cached); } catch(e){}
        }
    }

    if (state.adjacentSchedules[monthKey] && state.adjacentSchedules[monthKey][key]) {
        const raw = state.adjacentSchedules[monthKey][key];
        if (typeof raw === 'object' && raw !== null) {
            return { shiftId: raw.shiftId || '', colorId: raw.colorId || '', isPinned: !!raw.isPinned };
        }
        return { shiftId: raw, colorId: '', isPinned: false };
    }
    return { shiftId: '', colorId: '', isPinned: false };
}

function getCourseAssignment(memberId, dateStr) {
    const key = `${dateStr}_${memberId}`;
    const monthKey = dateStr.substring(0, 7);
    const currentMonthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;

    let raw = null;
    if (monthKey === currentMonthKey) {
        raw = state.courseAssignments[key];
    } else {
        if (!state.adjacentCourseAssignments) state.adjacentCourseAssignments = {};
        if (!state.adjacentCourseAssignments[monthKey]) {
            const cachedCourses = localStorage.getItem(`shift_app_courses_${monthKey}`);
            if (cachedCourses) {
                try { state.adjacentCourseAssignments[monthKey] = JSON.parse(cachedCourses); } catch(e){}
            }
        }
        if (state.adjacentCourseAssignments[monthKey]) {
            raw = state.adjacentCourseAssignments[monthKey][key];
        }
    }

    if (!raw) {
        return {
            isSplit: false,
            courseId: '',
            routeIds: [],
            badgeId: '',
            isTrainee: false,
            isLocked: false,
            firstHalf: { courseId: '', routeId: '', isTrainee: false, isLocked: false },
            secondHalf: { courseId: '', routeId: '', isTrainee: false, isLocked: false }
        };
    }
    return {
        isSplit: !!raw.isSplit,
        courseId: raw.courseId || '',
        routeIds: Array.isArray(raw.routeIds) ? [...raw.routeIds] : [],
        badgeId: raw.badgeId || '',
        isTrainee: !!raw.isTrainee,
        isLocked: !!raw.isLocked,
        firstHalf: {
            courseId: raw.firstHalf?.courseId || '',
            routeId: raw.firstHalf?.routeId || '',
            isTrainee: !!raw.firstHalf?.isTrainee,
            isLocked: !!raw.firstHalf?.isLocked
        },
        secondHalf: {
            courseId: raw.secondHalf?.courseId || '',
            routeId: raw.secondHalf?.routeId || '',
            isTrainee: !!raw.secondHalf?.isTrainee,
            isLocked: !!raw.secondHalf?.isLocked
        }
    };
}

function getMemberBadgesHTML(member) {
    if (!member.attributes || !Array.isArray(member.attributes) || member.attributes.length === 0) {
        return '';
    }
    return member.attributes.map(attrId => {
        const attr = state.staffAttributes.find(a => a.id === attrId);
        if (!attr) return '';
        return `
            <span class="text-[9px] px-1 py-0.2 rounded font-black text-white shrink-0 shadow-2xs" style="background-color: ${attr.color}" title="${attr.name}">
                ${attr.shortName || attr.name}
            </span>
        `;
    }).join('');
}

function updatePinnedStats() {
    const info = document.getElementById('pinned-stats-info');
    if (!info) return;
    let count = 0;
    Object.values(state.schedule).forEach(v => {
        if (typeof v === 'object' && v !== null && v.isPinned) count++;
    });
    info.innerHTML = `<span>現在保護中のピン留め: <strong>${count}</strong> 箇所</span>`;
}


let currentFileHandle = null;

function updateFileStatusUI() {
    const badge = document.getElementById('linked-file-badge');
    const saveBtnText = document.getElementById('save-btn-text');
    if (!badge || !saveBtnText) return;

    if (currentFileHandle && currentFileHandle.name) {
        badge.innerText = `📄 ${currentFileHandle.name}`;
        badge.classList.remove('hidden');
        badge.classList.add('text-emerald-400', 'font-bold');
        saveBtnText.innerText = '上書き保存';
    } else {
        badge.classList.add('hidden');
        saveBtnText.innerText = '保存';
    }
}

async function saveDirectToFile() {
    const jsonStr = JSON.stringify(state, null, 2);

    if ('showSaveFilePicker' in window) {
        try {
            if (!currentFileHandle) {
                const options = {
                    suggestedName: `shift_data_${state.currentYear}_${state.currentMonth}.json`,
                    types: [{
                        description: 'JSONファイル',
                        accept: { 'application/json': ['.json'] }
                    }]
                };
                currentFileHandle = await window.showSaveFilePicker(options);
            }

            const writable = await currentFileHandle.createWritable();
            await writable.write(jsonStr);
            await writable.close();

            updateFileStatusUI();
            showMessageModal(`ファイル「${currentFileHandle.name}」に保存しました！`);
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('File save error:', err);
                fallbackDownloadSave(jsonStr);
            }
        }
    } else {
        fallbackDownloadSave(jsonStr);
    }
}

async function setSaveFileAs() {
    const jsonStr = JSON.stringify(state, null, 2);
    if ('showSaveFilePicker' in window) {
        try {
            const options = {
                suggestedName: `shift_data_${state.currentYear}_${state.currentMonth}.json`,
                types: [{
                    description: 'JSONファイル',
                    accept: { 'application/json': ['.json'] }
                }]
            };
            const handle = await window.showSaveFilePicker(options);
            currentFileHandle = handle;
            const writable = await currentFileHandle.createWritable();
            await writable.write(jsonStr);
            await writable.close();

            updateFileStatusUI();
            showMessageModal(`「${currentFileHandle.name}」として新しく保存しました！`);
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('Save As error:', err);
                fallbackDownloadSave(jsonStr);
            }
        }
    } else {
        fallbackDownloadSave(jsonStr);
    }
}

async function openDirectFile() {
    if ('showOpenFilePicker' in window) {
        try {
            const [fileHandle] = await window.showOpenFilePicker({
                types: [{
                    description: 'JSONファイル',
                    accept: { 'application/json': ['.json'] }
                }],
                multiple: false
            });

            const file = await fileHandle.getFile();
            const contents = await file.text();
            state = JSON.parse(contents);
            currentFileHandle = fileHandle;
            updateFileStatusUI();
            renderAll();
            showMessageModal(`「${fileHandle.name}」を開いて復元しました。`);
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('File open error:', err);
                document.getElementById('legacy-file-input').click();
            }
        }
    } else {
        document.getElementById('legacy-file-input').click();
    }
}

function fallbackDownloadSave(jsonStr) {
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shift_data_${state.currentYear}_${state.currentMonth}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showMessageModal("ダウンロードフォルダに保存しました。");
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            state = JSON.parse(e.target.result);
            if (!state.dailyEvents) state.dailyEvents = {};
            if (!state.actualWorkTimes) state.actualWorkTimes = {};
            if (!state.workTimeSplitMode) state.workTimeSplitMode = 'sum';
            if (!state.courseCompatData) {
                state.courseCompatData = { periodLabel: '', rows: [], startTimes: [] };
            }
            currentFileHandle = null;
            updateFileStatusUI();
            renderAll();
            showMessageModal("データを復元しました。");
        } catch (err) {
            showMessageModal("ファイルの読み込みに失敗しました。");
        }
    };
    reader.readAsText(file);
}


function showMessageModal(msg) {
    document.getElementById('message-modal-text').innerText = msg;
    document.getElementById('message-modal').classList.remove('hidden');
}

function closeMessageModal() {
    document.getElementById('message-modal').classList.add('hidden');
}

function scrollToPosition(containerId, pos) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (pos === 'start') {
        container.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (pos === 'mid') {
        container.scrollTo({ left: (container.scrollWidth - container.clientWidth) * 0.48, behavior: 'smooth' });
    } else if (pos === 'end') {
        container.scrollTo({ left: container.scrollWidth, behavior: 'smooth' });
    }
}

function getDailyEvent(dateStr) {
    if (!state.dailyEvents || !dateStr) return '';
    return state.dailyEvents[dateStr] || '';
}
function getDailyEventLines(dateStr) {
    const raw = getDailyEvent(dateStr);
    if (!raw) return ['', ''];
    const parts = String(raw).split('\n');
    return [parts[0] || '', parts[1] || ''];
}
window.getDailyEvent = getDailyEvent;
window.getDailyEventLines = getDailyEventLines;

// 2つの日付文字列 (YYYY-MM-DD) の日数差 (dateStrB - dateStrA)
function getDaysDiff(dateStrA, dateStrB) {
    if (!dateStrA || !dateStrB) return 0;
    const tA = new Date(dateStrA + 'T00:00:00Z').getTime();
    const tB = new Date(dateStrB + 'T00:00:00Z').getTime();
    return Math.round((tB - tA) / (1000 * 60 * 60 * 24));
}
window.getDaysDiff = getDaysDiff;

// スタッフが特定の日付（targetDateStr）において、特定ルートID（裏番号）を「何日ぶりに走るか（経過日数）」を動的算出
function getRouteBlankDays(memberId, routeId, targetDateStr = null, includeTargetDate = false) {
    if (!memberId || !routeId) return null;
    if (!targetDateStr) {
        targetDateStr = state.selectedAssignmentDate || `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}-01`;
    }

    const baseDateStr = state.courseHistoryBase?.baseDate || '2026-10-15';
    const rawBaseDays = state.courseHistoryBase?.routeRecords?.[memberId]?.[routeId];

    let hasBaseRecord = false;
    let numBaseDays = 999;
    if (rawBaseDays !== undefined && rawBaseDays !== null && rawBaseDays !== '' && rawBaseDays !== '-' && rawBaseDays !== 'ー') {
        const parsed = Number(rawBaseDays);
        if (!isNaN(parsed)) {
            numBaseDays = parsed;
            hasBaseRecord = true;
        }
    }

    let lastRunDateStr = null;

    const scanAssignments = (assignmentsObj) => {
        if (!assignmentsObj) return;
        for (const key in assignmentsObj) {
            const sepIdx = key.indexOf('_');
            if (sepIdx === -1) continue;
            const dateStr = key.slice(0, sepIdx);
            const mId = key.slice(sepIdx + 1);
            if (mId !== memberId) continue;

            const isValidDate = includeTargetDate ? (dateStr <= targetDateStr) : (dateStr < targetDateStr);
            if (!isValidDate) continue;

            const ca = assignmentsObj[key];
            if (!ca) continue;

            let ranRoute = false;
            if (!ca.isSplit) {
                if (Array.isArray(ca.routeIds) && ca.routeIds.length > 0) {
                    if (ca.routeIds.includes(routeId)) ranRoute = true;
                } else if (ca.courseId) {
                    const rIds = getCourseRouteIds(ca.courseId, dateStr);
                    if (rIds.includes(routeId)) ranRoute = true;
                }
            } else {
                if (ca.firstHalf) {
                    if (ca.firstHalf.routeId) {
                        if (ca.firstHalf.routeId === routeId) ranRoute = true;
                    } else if (ca.firstHalf.courseId) {
                        const rIds = getCourseRouteIds(ca.firstHalf.courseId, dateStr);
                        if (rIds.length > 0 && rIds[0] === routeId) ranRoute = true;
                    }
                }
                if (!ranRoute && ca.secondHalf) {
                    if (ca.secondHalf.routeId) {
                        if (ca.secondHalf.routeId === routeId) ranRoute = true;
                    } else if (ca.secondHalf.courseId) {
                        const rIds = getCourseRouteIds(ca.secondHalf.courseId, dateStr);
                        if (rIds.length > 0 && rIds[rIds.length > 1 ? 1 : 0] === routeId) ranRoute = true;
                    }
                }
            }

            if (ranRoute) {
                if (!lastRunDateStr || dateStr > lastRunDateStr) {
                    lastRunDateStr = dateStr;
                }
            }
        }
    };

    scanAssignments(state.courseAssignments);
    if (state.adjacentCourseAssignments) {
        for (const mKey in state.adjacentCourseAssignments) {
            scanAssignments(state.adjacentCourseAssignments[mKey]);
        }
    }

    if (lastRunDateStr && (lastRunDateStr >= baseDateStr || !hasBaseRecord)) {
        const diffFromLastRun = getDaysDiff(lastRunDateStr, targetDateStr);
        return Math.max(0, diffFromLastRun);
    }

    if (hasBaseRecord) {
        const diffFromBase = getDaysDiff(baseDateStr, targetDateStr);
        return Math.max(0, numBaseDays + diffFromBase);
    }

    return 999;
}
window.getRouteBlankDays = getRouteBlankDays;

// スタッフ×コースの走行不可（NG）状態を裏ID基準で判定（4状態: ok / first_ng / second_ng / both_ng）
function getMemberCourseNGStatus(member, courseOrId, dateStr = null) {
    if (!member || !courseOrId) {
        return { mode: 'ok', isNG: false, firstNG: false, secondNG: false, routeIds: [] };
    }
    const crsId = typeof courseOrId === 'object' ? courseOrId.id : courseOrId;
    const routeIds = getCourseRouteIds(courseOrId, dateStr);
    const hasRouteNgArray = Array.isArray(member.ngRoutes);
    const ngRoutes = hasRouteNgArray ? member.ngRoutes : [];
    const legacyNG = (member.ngCourses || []).includes(crsId);

    if (routeIds.length >= 2) {
        const r1 = routeIds[0];
        const r2 = routeIds[1];
        const firstNG = hasRouteNgArray ? ngRoutes.includes(r1) : legacyNG;
        const secondNG = hasRouteNgArray ? ngRoutes.includes(r2) : legacyNG;
        let mode = 'ok';
        if (firstNG && secondNG) mode = 'both_ng';
        else if (firstNG) mode = 'first_ng';
        else if (secondNG) mode = 'second_ng';
        return { mode, isNG: firstNG || secondNG, firstNG, secondNG, routeIds };
    }

    if (routeIds.length === 1) {
        const ng = hasRouteNgArray ? ngRoutes.includes(routeIds[0]) : legacyNG;
        return { mode: ng ? 'both_ng' : 'ok', isNG: ng, firstNG: ng, secondNG: ng, routeIds };
    }

    return { mode: legacyNG ? 'both_ng' : 'ok', isNG: legacyNG, firstNG: legacyNG, secondNG: legacyNG, routeIds: [] };
}
window.getMemberCourseNGStatus = getMemberCourseNGStatus;

function isMemberRouteNG(member, routeId) {
    if (!member || !routeId) return false;
    if (Array.isArray(member.ngRoutes)) {
        return member.ngRoutes.includes(routeId);
    }
    return (member.ngCourses || []).some(cid => getCourseRouteIds(cid).includes(routeId));
}
window.isMemberRouteNG = isMemberRouteNG;

function getSplitSlotDisplayName(slotObj, dateStr = null) {
    if (!slotObj) return '';
    if (slotObj.routeId) {
        const r = getRouteById(slotObj.routeId);
        if (r && r.name) return r.name;
    }
    if (slotObj.courseId) {
        const c = findCourseForDate(slotObj.courseId, dateStr);
        return c ? c.name : slotObj.courseId;
    }
    return '';
}
window.getSplitSlotDisplayName = getSplitSlotDisplayName;

// スタッフが特定の日付（targetDateStr）において、特定コースを「何日ぶりに走るか（経過日数）」を動的算出
// 裏ID（routeIds）が設定されている場合は各裏IDの直近（最小日数）を返す（案1: 直近優先）
function getCourseBlankDays(memberId, courseId, targetDateStr = null, includeTargetDate = false) {
    if (!memberId || !courseId) return null;
    if (!targetDateStr) {
        targetDateStr = state.selectedAssignmentDate || `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}-01`;
    }

    // 裏IDが紐づいている場合は裏IDベースで算出（複数ルート時は直近優先＝最小日数）
    const routeIds = getCourseRouteIds(courseId, targetDateStr);
    let routeMinDays = null;
    if (routeIds.length > 0) {
        const vals = routeIds
            .map(rid => getRouteBlankDays(memberId, rid, targetDateStr, includeTargetDate))
            .filter(v => v !== null && v !== undefined);
        if (vals.length > 0) {
            routeMinDays = Math.min(...vals);
            if (routeMinDays < 999) {
                return routeMinDays;
            }
        }
    }

    const baseDateStr = state.courseHistoryBase?.baseDate || '2026-10-15';
    const rawBaseDays = state.courseHistoryBase?.records?.[memberId]?.[courseId];

    // 基準日の未乗務日数
    let hasBaseRecord = false;
    let numBaseDays = 999;
    if (rawBaseDays !== undefined && rawBaseDays !== null && rawBaseDays !== '' && rawBaseDays !== '-' && rawBaseDays !== 'ー') {
        const parsed = Number(rawBaseDays);
        if (!isNaN(parsed)) {
            numBaseDays = parsed;
            hasBaseRecord = true;
        }
    }

    // ターゲット日までの間で、対象コースを走った最新日を探す
    let lastRunDateStr = null;

    const scanAssignments = (assignmentsObj) => {
        if (!assignmentsObj) return;
        for (const key in assignmentsObj) {
            // key形式: YYYY-MM-DD_memberId
            const sepIdx = key.indexOf('_');
            if (sepIdx === -1) continue;
            const dateStr = key.slice(0, sepIdx);
            const mId = key.slice(sepIdx + 1);
            if (mId !== memberId) continue;

            const isValidDate = includeTargetDate ? (dateStr <= targetDateStr) : (dateStr < targetDateStr);
            if (isValidDate) {
                const ca = assignmentsObj[key];
                if (!ca) continue;
                let ranCourse = false;
                if (!ca.isSplit) {
                    if (ca.courseId === courseId) ranCourse = true;
                } else {
                    if (ca.firstHalf?.courseId === courseId || ca.secondHalf?.courseId === courseId) {
                        ranCourse = true;
                    }
                }
                if (ranCourse) {
                    if (!lastRunDateStr || dateStr > lastRunDateStr) {
                        lastRunDateStr = dateStr;
                    }
                }
            }
        }
    };

    scanAssignments(state.courseAssignments);
    if (state.adjacentCourseAssignments) {
        for (const mKey in state.adjacentCourseAssignments) {
            scanAssignments(state.adjacentCourseAssignments[mKey]);
        }
    }

    // 1. もし基準日以降（またはターゲット日まで）に乗務実績がある場合
    if (lastRunDateStr && (lastRunDateStr >= baseDateStr || !hasBaseRecord)) {
        const diffFromLastRun = getDaysDiff(lastRunDateStr, targetDateStr);
        return Math.max(0, diffFromLastRun);
    }

    // 2. 基準日以前の取り込み記録がある場合
    if (hasBaseRecord) {
        const diffFromBase = getDaysDiff(baseDateStr, targetDateStr);
        return Math.max(0, numBaseDays + diffFromBase);
    }

    // 3. 取り込み記録も乗務実績もない場合（未経験・90日以上ブランク）
    return routeMinDays !== null ? routeMinDays : 999;
}
window.getCourseBlankDays = getCourseBlankDays;

// ブランク日数の表示フォーマット（最大90日、90日以上または実績なしは「-」、20日以上は警告色）
function getCourseBlankDisplayInfo(memberId, courseId, targetDateStr = null, includeTargetDate = false) {
    const days = getCourseBlankDays(memberId, courseId, targetDateStr, includeTargetDate);
    const alertDays = state.courseHistoryAlertDays !== undefined ? Number(state.courseHistoryAlertDays) : 20;

    // 実績なし、または90日以上ブランク
    if (days === null || days === undefined || days >= 90) {
        return {
            text: '-',
            isAlert: true, // 90日以上または未経験は20日以上の警告対象
            days: (days !== null && days !== undefined) ? days : 999
        };
    }

    const num = Number(days);
    return {
        text: String(num),
        isAlert: num >= alertDays,
        days: num
    };
}
window.getCourseBlankDisplayInfo = getCourseBlankDisplayInfo;

// 特定の日付（dateStr）において、特定コースが直近乗務（デフォルト7日以内）かどうかを判定
function isCourseRecentRun(memberId, courseId, dateStr) {
    if (!memberId || !courseId || !dateStr) return { isRecent: false, days: null };
    // 当日を含めない直前までの経過日数を取得
    const days = getCourseBlankDays(memberId, courseId, dateStr, false);
    const recentThreshold = state.courseHistoryRecentDays !== undefined ? Number(state.courseHistoryRecentDays) : 7;
    if (days !== null && days !== undefined && days <= recentThreshold) {
        return { isRecent: true, days: Number(days) };
    }
    return { isRecent: false, days: (days !== null && days !== undefined) ? Number(days) : null };
}
window.isCourseRecentRun = isCourseRecentRun;

// ==========================================
// ルートID（不変の裏番号）ヘルパー群
// ==========================================
function generateNextRouteId() {
    let maxNum = 0;
    (state.routes || []).forEach(r => {
        const m = String(r.id || '').match(/^rt_(\d+)$/);
        if (m) {
            const n = parseInt(m[1], 10);
            if (n > maxNum) maxNum = n;
        }
    });
    return `rt_${String(maxNum + 1).padStart(3, '0')}`;
}
window.generateNextRouteId = generateNextRouteId;

function getRouteById(routeId) {
    if (!routeId) return null;
    return (state.routes || []).find(r => r.id === routeId) || null;
}
window.getRouteById = getRouteById;

function getBadgeTypeById(badgeId) {
    if (!badgeId) return null;
    return (state.badgeTypes || []).find(b => b.id === badgeId) || null;
}
window.getBadgeTypeById = getBadgeTypeById;

function getCourseRouteIds(courseOrId, dateStr = null) {
    if (!courseOrId) return [];
    let crs = null;
    if (typeof courseOrId === 'object') {
        crs = courseOrId;
    } else {
        crs = findCourseForDate(courseOrId, dateStr || state.selectedAssignmentDate);
    }
    if (!crs || !Array.isArray(crs.routeIds)) return [];
    return crs.routeIds.filter(Boolean);
}
window.getCourseRouteIds = getCourseRouteIds;

function getCourseRoutes(courseOrId, dateStr = null) {
    return getCourseRouteIds(courseOrId, dateStr).map(rid => getRouteById(rid)).filter(Boolean);
}
window.getCourseRoutes = getCourseRoutes;

// ==========================================
// コース構成バージョン管理（開始日チェーン方式）
// ==========================================
function getTodayDateStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysToDateStr(dateStr, deltaDays) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function sortCourseVersions() {
    if (!Array.isArray(state.courseVersions)) return;
    state.courseVersions.sort((a, b) => {
        const fa = (a.effectiveFrom || '').trim();
        const fb = (b.effectiveFrom || '').trim();
        if (!fa && !fb) return 0;
        if (!fa) return -1;
        if (!fb) return 1;
        return fa.localeCompare(fb);
    });
}

function ensureCourseVersions() {
    if (!Array.isArray(state.courseVersions) || state.courseVersions.length === 0) {
        state.courseVersions = [
            {
                id: 'cv_default',
                name: '基本バージョン',
                effectiveFrom: '',
                courses: JSON.parse(JSON.stringify(state.courses || []))
            }
        ];
    }
    sortCourseVersions();
    const activeVer = getCourseVersionForDate(getTodayDateStr(), true);
    if (activeVer && Array.isArray(activeVer.courses)) {
        state.courses = activeVer.courses;
    }
    if (!state.editingCourseVersionId || !state.courseVersions.some(v => v.id === state.editingCourseVersionId)) {
        state.editingCourseVersionId = activeVer ? activeVer.id : state.courseVersions[0].id;
    }
    return state.courseVersions;
}
window.ensureCourseVersions = ensureCourseVersions;

function getCourseVersionForDate(dateStr = null, skipEnsure = false) {
    if (!skipEnsure) ensureCourseVersions();
    const versions = state.courseVersions || [];
    if (versions.length === 0) {
        return { id: 'cv_default', name: '基本バージョン', effectiveFrom: '', courses: state.courses || [] };
    }
    const target = (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) ? dateStr : getTodayDateStr();
    let matched = versions[0];
    for (let i = 0; i < versions.length; i++) {
        const ef = (versions[i].effectiveFrom || '').trim();
        if (!ef || ef <= target) {
            matched = versions[i];
        } else {
            break;
        }
    }
    return matched;
}
window.getCourseVersionForDate = getCourseVersionForDate;

function getCoursesForDate(dateStr = null, includeArchived = false) {
    const ver = getCourseVersionForDate(dateStr);
    const list = (ver && Array.isArray(ver.courses)) ? ver.courses : (state.courses || []);
    return includeArchived ? list : list.filter(c => !c.archived);
}
window.getCoursesForDate = getCoursesForDate;

function findCourseForDate(courseIdOrName, dateStr = null) {
    if (!courseIdOrName) return null;
    const list = getCoursesForDate(dateStr, true);
    const hit = list.find(c => c.id === courseIdOrName || c.name === courseIdOrName);
    if (hit) return hit;

    // 見つからない場合は全バージョンからフォールバック検索
    const versions = state.courseVersions || [];
    for (let i = versions.length - 1; i >= 0; i--) {
        const c = (versions[i].courses || []).find(x => x.id === courseIdOrName || x.name === courseIdOrName);
        if (c) return c;
    }
    return (state.courses || []).find(c => c.id === courseIdOrName || c.name === courseIdOrName) || null;
}
window.findCourseForDate = findCourseForDate;

// ==========================================
// スタッフ裏コード（不変の社員コード: st_001〜）
// ==========================================
function generateNextStaffCode() {
    let maxNum = 0;
    (state.members || []).forEach(m => {
        const match = String(m.staffCode || '').match(/^st_(\d+)$/);
        if (match) {
            const n = parseInt(match[1], 10);
            if (n > maxNum) maxNum = n;
        }
    });
    return `st_${String(maxNum + 1).padStart(3, '0')}`;
}
window.generateNextStaffCode = generateNextStaffCode;

function ensureStaffCodes() {
    let changed = false;
    (state.members || []).forEach(m => {
        if (!m.staffCode) {
            m.staffCode = generateNextStaffCode();
            changed = true;
        }
    });
    return changed;
}
window.ensureStaffCodes = ensureStaffCodes;

function getCourseVersionPeriodLabel(verOrId) {
    ensureCourseVersions();
    const versions = state.courseVersions || [];
    const idx = versions.findIndex(v => v === verOrId || v.id === verOrId);
    if (idx < 0) return '';
    const ver = versions[idx];
    const nextVer = versions[idx + 1];
    const fromStr = (ver.effectiveFrom || '').trim();
    const toStr = nextVer && nextVer.effectiveFrom ? addDaysToDateStr(nextVer.effectiveFrom, -1) : '';
    if (!fromStr && !toStr) return '全期間';
    if (!fromStr && toStr) return `〜 ${toStr}`;
    if (fromStr && !toStr) return `${fromStr} 〜`;
    return `${fromStr} 〜 ${toStr}`;
}
window.getCourseVersionPeriodLabel = getCourseVersionPeriodLabel;

function getEditingCourseVersion() {
    ensureCourseVersions();
    return state.courseVersions.find(v => v.id === state.editingCourseVersionId) || state.courseVersions[0];
}
window.getEditingCourseVersion = getEditingCourseVersion;

function getAllLocalShiftMonthKeys() {
    const keys = new Set();
    keys.add(getCurrentMonthKey());
    if (state.adjacentCourseAssignments) {
        Object.keys(state.adjacentCourseAssignments).forEach(k => {
            if (/^\d{4}-\d{2}$/.test(k)) keys.add(k);
        });
    }
    if (state.adjacentSchedules) {
        Object.keys(state.adjacentSchedules).forEach(k => {
            if (/^\d{4}-\d{2}$/.test(k)) keys.add(k);
        });
    }
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k) continue;
            const m = k.match(/^shift_app_(?:courses|month)_(\d{4}-\d{2})$/);
            if (m) keys.add(m[1]);
        }
    } catch (e) {}
    return Array.from(keys).sort();
}
window.getAllLocalShiftMonthKeys = getAllLocalShiftMonthKeys;
