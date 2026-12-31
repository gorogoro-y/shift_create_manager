// js/tab3_assignment.js
// 【タブ3】日別コース配車（7日間連動タイムライン・コース選択グループ判定）

let courseFilterMode = 'all'; // 'all' or 'unassigned'

function updateCourseFilterButtons() {
    const unassignedBtn = document.getElementById('course-filter-unassigned-btn');
    const allBtn = document.getElementById('course-filter-all-btn');
    if (unassignedBtn && allBtn) {
        if (courseFilterMode === 'unassigned') {
            unassignedBtn.className = "flex-1 py-1 rounded-md transition text-center font-bold text-xs bg-white text-indigo-700 shadow-2xs cursor-pointer";
            allBtn.className = "flex-1 py-1 rounded-md transition text-center font-bold text-xs text-slate-600 hover:text-slate-900 cursor-pointer";
        } else {
            allBtn.className = "flex-1 py-1 rounded-md transition text-center font-bold text-xs bg-white text-indigo-700 shadow-2xs cursor-pointer";
            unassignedBtn.className = "flex-1 py-1 rounded-md transition text-center font-bold text-xs text-slate-600 hover:text-slate-900 cursor-pointer";
        }
    }
}

function setCourseFilterMode(mode) {
    courseFilterMode = mode;
    updateCourseFilterButtons();

    // 予定バッジパレット描画（D&DでON/OFF）
    const badgePaletteEl = document.getElementById('tab3-badge-palette');
    if (badgePaletteEl) {
        const badges = state.badgeTypes || [];
        if (badges.length === 0) {
            badgePaletteEl.innerHTML = '';
        } else {
            badgePaletteEl.innerHTML = badges.map(bt => {
                const txtColor = typeof getContrastTextColor === 'function' ? getContrastTextColor(bt.color) : '#ffffff';
                return `
                    <div draggable="true"
                         ondragstart="handleBadgeDragStart(event, '${bt.id}')"
                         class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-black cursor-grab active:cursor-grabbing select-none shadow-2xs hover:opacity-90 transition border border-black/10"
                         style="background-color:${bt.color}; color:${txtColor};"
                         title="「${bt.name}」をマスへドラッグ＆ドロップでON/OFF（ロック中は変更不可）">
                        <span>🏷️</span>
                        <span>${bt.shortName || bt.name}</span>
                    </div>
                `;
            }).join('');
        }
    }
    if (typeof renderCoursePalette === 'function') {
        renderCoursePalette();
    }
}

function toggleCoursePalette() {
    // 互換性維持のためのダミー関数
}

function setAssignmentShiftFilter(shiftId) {
    if (state.activeAssignmentShiftFilter === shiftId) {
        state.activeAssignmentShiftFilter = null;
    } else {
        state.activeAssignmentShiftFilter = shiftId;
    }
    renderAssignmentFilterToolbar();
    renderCourseAssignmentTab();
}
window.setAssignmentShiftFilter = setAssignmentShiftFilter;

function clearAllAssignmentFilters() {
    state.activeAssignmentStaffFilter = null;
    state.activeAssignmentShiftFilter = null;
    renderAssignmentFilterToolbar();
    renderCourseAssignmentTab();
}
window.clearAllAssignmentFilters = clearAllAssignmentFilters;

function renderAssignmentFilterToolbar() {
    const shiftContainer = document.getElementById('assignment-shift-filter-container');
    const attrContainer = document.getElementById('assignment-attribute-filter-container');
    const statusInfo = document.getElementById('assignment-filter-status-info');

    const targetDate = state.selectedAssignmentDate;

    const activeMembers = getActiveMembersForCurrentMonth();

    // 1. 当日シフト絞り込み（通し・単独など）
    if (shiftContainer) {
        const isAllShift = state.activeAssignmentShiftFilter === null;

        const workingCount = activeMembers.filter(m => {
            const cell = getCellData(`${m.id}_${targetDate}`);
            return !isHolidayValue(cell.shiftId);
        }).length;

        let shiftHtml = `
            <span class="text-xs font-bold text-slate-700 flex items-center gap-1 mr-0.5">
                <span>⚡</span>
                <span>当日シフト:</span>
            </span>
            <button onclick="setAssignmentShiftFilter(null)" class="px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-2xs ${
                isAllShift 
                    ? 'bg-slate-800 text-white ring-2 ring-slate-700 ring-offset-1' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
            }">
                <span>全員</span>
                <span class="px-1.5 py-0.2 rounded-full text-[10px] ${isAllShift ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'}">${activeMembers.length}</span>
            </button>
            <button onclick="setAssignmentShiftFilter('working')" class="px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-2xs ${
                state.activeAssignmentShiftFilter === 'working'
                    ? 'bg-indigo-600 text-white ring-2 ring-indigo-500 ring-offset-1 font-extrabold'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
            }" title="当日の出勤者（休み以外）のみ表示">
                <span>出勤</span>
                <span class="px-1.5 py-0.2 rounded-full text-[10px] ${state.activeAssignmentShiftFilter === 'working' ? 'bg-indigo-700 text-white' : 'bg-indigo-200/80 text-indigo-900'}">${workingCount}</span>
            </button>
        `;

        state.shiftTypes.forEach(st => {
            const isSelected = state.activeAssignmentShiftFilter === st.id;
            const count = activeMembers.filter(m => {
                const cell = getCellData(`${m.id}_${targetDate}`);
                return cell.shiftId === st.id;
            }).length;

            const activeClasses = isSelected
                ? 'ring-2 ring-offset-1 ring-slate-800 text-white font-extrabold shadow-xs scale-105'
                : 'opacity-90 hover:opacity-100 text-white font-bold';

            shiftHtml += `
                <button onclick="setAssignmentShiftFilter('${st.id}')" class="px-2.5 py-1 rounded-lg text-xs transition transform flex items-center gap-1 shadow-2xs ${activeClasses}" style="background-color: ${st.color}">
                    <span>${st.name}</span>
                    <span class="px-1 py-0.2 rounded text-[10px] bg-black/25 text-white font-black">${count}</span>
                </button>
            `;
        });

        shiftContainer.innerHTML = shiftHtml;
    }

    // 2. スタッフ基本属性絞り込み（1t等）
    if (attrContainer) {
        const isAllAttr = state.activeAssignmentStaffFilter === null;

        let attrHtml = `
            <span class="text-xs font-bold text-slate-600 flex items-center gap-1 mr-0.5">
                <span>🏷️</span>
                <span>属性:</span>
            </span>
            <button onclick="setAssignmentStaffFilter(null)" class="px-2 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                isAllAttr 
                    ? 'bg-slate-700 text-white shadow-xs ring-2 ring-slate-600' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
            }">
                <span>全属性</span>
            </button>
        `;

        state.staffAttributes.forEach(attr => {
            const isSelected = state.activeAssignmentStaffFilter === attr.id;
            const count = activeMembers.filter(m => m.attributes && m.attributes.includes(attr.id)).length;
            
            const activeClasses = isSelected
                ? 'ring-2 ring-offset-1 ring-slate-800 text-white font-extrabold shadow-xs scale-105'
                : 'opacity-85 hover:opacity-100 text-white font-bold';

            attrHtml += `
                <button onclick="setAssignmentStaffFilter('${attr.id}')" class="px-2 py-1 rounded-lg text-xs transition transform flex items-center gap-1 shadow-2xs ${activeClasses}" style="background-color: ${attr.color}">
                    <span>${attr.name}</span>
                    <span class="px-1 py-0.2 rounded text-[10px] bg-black/20 text-white">${count}</span>
                </button>
            `;
        });

        attrContainer.innerHTML = attrHtml;
    }

    // ステータス表示
    if (statusInfo) {
        const activeFilters = [];
        if (state.activeAssignmentShiftFilter) {
            if (state.activeAssignmentShiftFilter === 'working') {
                activeFilters.push('出勤者');
            } else {
                const st = state.shiftTypes.find(s => s.id === state.activeAssignmentShiftFilter);
                if (st) activeFilters.push(`シフト: ${st.name}`);
            }
        }
        if (state.activeAssignmentStaffFilter) {
            const attr = state.staffAttributes.find(a => a.id === state.activeAssignmentStaffFilter);
            if (attr) activeFilters.push(`属性: ${attr.name}`);
        }

        if (activeFilters.length > 0) {
            statusInfo.innerHTML = `
                <span class="text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-2xs text-xs">
                    <span>絞込: <strong>${activeFilters.join(' ＋ ')}</strong></span>
                    <button onclick="clearAllAssignmentFilters()" class="text-rose-500 hover:text-rose-700 font-bold ml-1">✕ 解除</button>
                </span>
            `;
        } else {
            statusInfo.innerText = '';
        }
    }
}

function setAssignmentStaffFilter(attrId) {
    state.activeAssignmentStaffFilter = attrId;
    renderCourseAssignmentTab();
    renderAssignmentFilterToolbar();
}


function parseAssignmentDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return new Date();
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
        return new Date();
    }
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatAssignmentDate(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function onAssignmentDateChange(newDateStr) {
    if (!newDateStr) return;
    const parts = newDateStr.split('-').map(Number);
    if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) return;

    const newY = parts[0];
    const newM = parts[1];
    const oldMonthDocId = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
    const newMonthDocId = `${newY}-${String(newM).padStart(2, '0')}`;

    state.selectedAssignmentDate = newDateStr;
    state.courseHistoryTargetDate = newDateStr;

    if (oldMonthDocId !== newMonthDocId) {
        // 月をまたぐ場合：まず現在月（旧月）のメモリ内データをローカルストレージに確実に保存
        saveData();

        // 年月を更新
        state.currentYear = newY;
        state.currentMonth = newM;

        const monthDisplay = document.getElementById('current-month-display');
        if (monthDisplay) {
            monthDisplay.innerText = `${state.currentYear}年 ${state.currentMonth}月`;
        }

        // 移動先月のデータをlocalStorageからロード
        const cachedMonth = localStorage.getItem(`shift_app_month_${newMonthDocId}`);
        state.schedule = cachedMonth ? JSON.parse(cachedMonth) : {};
        const cachedCourses = localStorage.getItem(`shift_app_courses_${newMonthDocId}`);
        state.courseAssignments = cachedCourses ? JSON.parse(cachedCourses) : {};

        // 隣接月キャッシュをクリアして再取得
        if (state.adjacentSchedules) state.adjacentSchedules = {};
        if (state.adjacentCourseAssignments) state.adjacentCourseAssignments = {};
        fetchAdjacentMonthSchedules();

        if (typeof isCloudConnected !== 'undefined' && isCloudConnected && typeof listenToCurrentMonthShift === 'function') {
            listenToCurrentMonthShift();
        } else {
            renderAll();
        }
    } else {
        renderAll();
    }
}

function changeAssignmentDay(delta) {
    if (!state.selectedAssignmentDate) return;
    const dt = parseAssignmentDate(state.selectedAssignmentDate);
    dt.setDate(dt.getDate() + delta);
    const newDateStr = formatAssignmentDate(dt);
    onAssignmentDateChange(newDateStr);
}

function getAssignedCoursesMapForDate(dateStr) {
    const map = {};
    const dateCourses = typeof getCoursesForDate === 'function' ? getCoursesForDate(dateStr) : state.courses;
    dateCourses.forEach(c => {
        map[c.id] = { full: [], first: [], second: [] };
    });

    getActiveMembersForCurrentMonth().forEach(m => {
        const ca = getCourseAssignment(m.id, dateStr);
        if (!ca) return;
        if (!ca.isSplit) {
            if (ca.courseId && map[ca.courseId]) {
                map[ca.courseId].full.push({ memberId: m.id, memberName: m.name, isTrainee: ca.isTrainee });
            }
        } else {
            if (ca.firstHalf?.courseId && map[ca.firstHalf.courseId]) {
                map[ca.firstHalf.courseId].first.push({ memberId: m.id, memberName: m.name, isTrainee: ca.firstHalf.isTrainee });
            }
            if (ca.secondHalf?.courseId && map[ca.secondHalf.courseId]) {
                map[ca.secondHalf.courseId].second.push({ memberId: m.id, memberName: m.name, isTrainee: ca.secondHalf.isTrainee });
            }
        }
    });

    return map;
}

// --- ドラッグ＆ドロップ（DnD）配車ハンドラー ---
function handleCourseDragStart(event, courseId, sourceMemberId = null, sourceSlot = null) {
    const payload = {
        courseId: courseId,
        sourceMemberId: sourceMemberId,
        sourceSlot: sourceSlot
    };
    event.dataTransfer.setData('text/plain', JSON.stringify(payload));
    event.dataTransfer.effectAllowed = 'move';
}

function handleCourseDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    const target = event.currentTarget;
    if (target && !target.classList.contains('drag-over-active')) {
        target.classList.add('drag-over-active', 'ring-2', 'ring-indigo-500', 'bg-indigo-50/80');
    }
}

function handleCourseDragLeave(event) {
    const target = event.currentTarget;
    if (target) {
        target.classList.remove('drag-over-active', 'ring-2', 'ring-indigo-500', 'bg-indigo-50/80');
    }
}

function handleRouteDragStart(event, routeId, ownerCourseId = '', sourceMemberId = null, sourceSlot = null) {
    const payload = {
        type: 'route',
        routeId: routeId,
        courseId: ownerCourseId || '',
        sourceMemberId: sourceMemberId,
        sourceSlot: sourceSlot
    };
    event.dataTransfer.setData('text/plain', JSON.stringify(payload));
    event.dataTransfer.effectAllowed = 'move';
}
window.handleRouteDragStart = handleRouteDragStart;

function handleLockDragStart(event) {
    event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'lock_toggle' }));
    event.dataTransfer.effectAllowed = 'copyMove';
}

function handleBadgeDragStart(event, badgeId) {
    event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'badge_toggle', badgeId: badgeId }));
    event.dataTransfer.effectAllowed = 'copyMove';
}
window.handleBadgeDragStart = handleBadgeDragStart;

function clearCourseBadge(memberId) {
    const key = `${state.selectedAssignmentDate}_${memberId}`;
    const ca = getCourseAssignment(memberId, state.selectedAssignmentDate);
    if (!ca) return;
    if (isAnyCourseLocked(ca)) {
        if (typeof showMessageModal === 'function') {
            showMessageModal("🔒 ロック中のため予定バッジを解除できません。先にロックを解除してください。");
        }
        return;
    }
    ca.badgeId = '';
    state.courseAssignments[key] = ca;
    saveData();
    renderAll();
    if (typeof syncSingleCourseAssignmentToCloud === 'function') {
        syncSingleCourseAssignmentToCloud(key, ca);
    }
}
window.clearCourseBadge = clearCourseBadge;

function isCourseSlotLocked(ca, slot) {
    if (!ca) return false;
    if (slot === 'full') return !!ca.isLocked;
    if (slot === 'first') return !!ca.firstHalf?.isLocked;
    if (slot === 'second') return !!ca.secondHalf?.isLocked;
    return false;
}

function isAnyCourseLocked(ca) {
    if (!ca) return false;
    if (!ca.isSplit) return !!ca.isLocked;
    return !!(ca.firstHalf?.isLocked || ca.secondHalf?.isLocked);
}

function handleCourseDrop(event, targetMemberId, targetSlot) {
    event.preventDefault();
    const target = event.currentTarget;
    if (target) {
        target.classList.remove('drag-over-active', 'ring-2', 'ring-indigo-500', 'bg-indigo-50/80');
    }

    let payload;
    try {
        payload = JSON.parse(event.dataTransfer.getData('text/plain'));
    } catch(e) {
        return;
    }

    const targetCa = getCourseAssignment(targetMemberId, state.selectedAssignmentDate);
    const targetKey = `${state.selectedAssignmentDate}_${targetMemberId}`;

    // 鍵アイコンのドロップ: 対象スロットのロック／解錠をトグル
    if (payload && payload.type === 'lock_toggle') {
        if (targetSlot === 'full') {
            targetCa.isLocked = !targetCa.isLocked;
        } else if (targetSlot === 'first') {
            if (!targetCa.firstHalf) targetCa.firstHalf = { courseId: '', isTrainee: false, isLocked: false };
            targetCa.firstHalf.isLocked = !targetCa.firstHalf.isLocked;
        } else if (targetSlot === 'second') {
            if (!targetCa.secondHalf) targetCa.secondHalf = { courseId: '', isTrainee: false, isLocked: false };
            targetCa.secondHalf.isLocked = !targetCa.secondHalf.isLocked;
        }
        state.courseAssignments[targetKey] = targetCa;
        saveData();
        renderAll();
        if (typeof syncSingleCourseAssignmentToCloud === 'function') {
            syncSingleCourseAssignmentToCloud(targetKey, targetCa);
        }
        return;
    }

    // 予定バッジのドロップ: ロック中は変更不可、未ロック時はトグル／差し替え
    if (payload && payload.type === 'badge_toggle' && payload.badgeId) {
        if (isAnyCourseLocked(targetCa)) {
            if (typeof showMessageModal === 'function') {
                showMessageModal("🔒 ロック中のため予定バッジを変更できません。右側の「🔒 ロック / 解錠」をドロップして解除してください。");
            }
            return;
        }
        targetCa.badgeId = (targetCa.badgeId === payload.badgeId) ? '' : payload.badgeId;
        state.courseAssignments[targetKey] = targetCa;
        saveData();
        renderAll();
        if (typeof syncSingleCourseAssignmentToCloud === 'function') {
            syncSingleCourseAssignmentToCloud(targetKey, targetCa);
        }
        return;
    }

    const { type, routeId, courseId, sourceMemberId, sourceSlot } = payload;
    const isRouteDrop = (type === 'route' && !!routeId);
    if (!isRouteDrop && !courseId) return;

    // 同じスタッフの同じ枠へのドロップはスキップ
    if (sourceMemberId === targetMemberId && sourceSlot === targetSlot) return;

    // ロック中のスロットは上書き・移動不可
    if (isCourseSlotLocked(targetCa, targetSlot)) {
        if (typeof showMessageModal === 'function') {
            showMessageModal("🔒 このコースはロック中です。変更する場合は右側の「🔒 ロック / 解錠」をドロップして解除してください。");
        }
        return;
    }
    if (sourceMemberId) {
        const srcCaCheck = getCourseAssignment(sourceMemberId, state.selectedAssignmentDate);
        if (isCourseSlotLocked(srcCaCheck, sourceSlot)) {
            if (typeof showMessageModal === 'function') {
                showMessageModal("🔒 移動元のコースはロック中のため移動できません。右側の「🔒 ロック / 解錠」をドロップして解除してください。");
            }
            return;
        }
    }

    const targetMember = state.members.find(m => m.id === targetMemberId);
    if (!targetMember) return;

    // 教育フラグ
    let isTargetTrainee = false;
    if (targetSlot === 'full') isTargetTrainee = !!targetCa.isTrainee;
    else if (targetSlot === 'first') isTargetTrainee = !!targetCa.firstHalf?.isTrainee;
    else if (targetSlot === 'second') isTargetTrainee = !!targetCa.secondHalf?.isTrainee;

    // === 個別ルート（分割パレット）のドロップ処理 ===
    if (isRouteDrop) {
        if (targetSlot === 'full') {
            if (typeof showMessageModal === 'function') {
                showMessageModal("個別ルートは「分割」に切り替えて前半または後半へドロップしてください。");
            }
            return;
        }
        const routeObj = typeof getRouteById === 'function' ? getRouteById(routeId) : null;
        const routeLabel = routeObj ? routeObj.name : routeId;

        if (typeof isMemberRouteNG === 'function' && isMemberRouteNG(targetMember, routeId) && !isTargetTrainee) {
            if (typeof showMessageModal === 'function') {
                showMessageModal(`【担当不可（NGルート）】<br><strong>${targetMember.name}</strong> さんは「${routeLabel} (${routeId})」の担当不可に指定されています。<br><span class="text-xs text-slate-500 mt-1 block">※割り当てる場合は「🎓 同乗」にチェックを入れてください。</span>`);
            }
            return;
        }

        const prevTargetCourseId = targetSlot === 'first' ? (targetCa.firstHalf?.courseId || '') : (targetCa.secondHalf?.courseId || '');
        const prevTargetRouteId = targetSlot === 'first' ? (targetCa.firstHalf?.routeId || '') : (targetCa.secondHalf?.routeId || '');

        if (targetSlot === 'first') {
            if (!targetCa.firstHalf) targetCa.firstHalf = { courseId: '', routeId: '', isTrainee: false };
            targetCa.firstHalf.courseId = courseId || '';
            targetCa.firstHalf.routeId = routeId;
        } else {
            if (!targetCa.secondHalf) targetCa.secondHalf = { courseId: '', routeId: '', isTrainee: false };
            targetCa.secondHalf.courseId = courseId || '';
            targetCa.secondHalf.routeId = routeId;
        }

        if (sourceMemberId) {
            if (!isTargetTrainee) {
                const sourceCa = getCourseAssignment(sourceMemberId, state.selectedAssignmentDate);
                const sourceKey = `${state.selectedAssignmentDate}_${sourceMemberId}`;
                if (sourceSlot === 'first') {
                    if (!sourceCa.firstHalf) sourceCa.firstHalf = { courseId: '', routeId: '', isTrainee: false };
                    sourceCa.firstHalf.courseId = prevTargetCourseId;
                    sourceCa.firstHalf.routeId = prevTargetRouteId;
                } else if (sourceSlot === 'second') {
                    if (!sourceCa.secondHalf) sourceCa.secondHalf = { courseId: '', routeId: '', isTrainee: false };
                    sourceCa.secondHalf.courseId = prevTargetCourseId;
                    sourceCa.secondHalf.routeId = prevTargetRouteId;
                }
                state.courseAssignments[sourceKey] = sourceCa;
                if (typeof syncSingleCourseAssignmentToCloud === 'function') {
                    syncSingleCourseAssignmentToCloud(sourceKey, sourceCa);
                }
            }
        } else if (!isTargetTrainee) {
            // パレットからのドロップ時：他スタッフの同じ分割ルート（通常乗務）を解除
            state.members.forEach(m => {
                if (m.id === targetMemberId) return;
                const mCa = getCourseAssignment(m.id, state.selectedAssignmentDate);
                const mKey = `${state.selectedAssignmentDate}_${m.id}`;
                let changed = false;
                if (mCa && mCa.isSplit) {
                    if (mCa.firstHalf?.routeId === routeId && !mCa.firstHalf?.isTrainee && !mCa.firstHalf?.isLocked) {
                        mCa.firstHalf.courseId = '';
                        mCa.firstHalf.routeId = '';
                        changed = true;
                    }
                    if (mCa.secondHalf?.routeId === routeId && !mCa.secondHalf?.isTrainee && !mCa.secondHalf?.isLocked) {
                        mCa.secondHalf.courseId = '';
                        mCa.secondHalf.routeId = '';
                        changed = true;
                    }
                }
                if (changed) {
                    state.courseAssignments[mKey] = mCa;
                    if (typeof syncSingleCourseAssignmentToCloud === 'function') {
                        syncSingleCourseAssignmentToCloud(mKey, mCa);
                    }
                }
            });
        }

        state.courseAssignments[targetKey] = targetCa;
        if (typeof syncSingleCourseAssignmentToCloud === 'function') {
            syncSingleCourseAssignmentToCloud(targetKey, targetCa);
        }
        saveData();
        renderAll();
        return;
    }

    // === 通常コースのドロップ処理 ===
    const course = typeof findCourseForDate === 'function'
        ? findCourseForDate(courseId, state.selectedAssignmentDate)
        : state.courses.find(c => c.id === courseId);
    if (!course) return;

    // NGコース判定（裏ID基準・教育フラグがONなら許可）
    const ngStatus = typeof getMemberCourseNGStatus === 'function'
        ? getMemberCourseNGStatus(targetMember, course, state.selectedAssignmentDate)
        : { isNG: !!(targetMember.ngCourses && targetMember.ngCourses.includes(courseId)), firstNG: false, secondNG: false };
    let isTargetNG = false;
    if (targetSlot === 'full') isTargetNG = ngStatus.isNG;
    else if (targetSlot === 'first') isTargetNG = ngStatus.firstNG;
    else if (targetSlot === 'second') isTargetNG = ngStatus.secondNG;

    if (isTargetNG && !isTargetTrainee) {
        if (typeof showMessageModal === 'function') {
            showMessageModal(`【担当不可（NGコース）】<br><strong>${targetMember.name}</strong> さんは「${course.name}」の担当不可に指定されています。<br><span class="text-xs text-slate-500 mt-1 block">※このコースを割り当てる場合は「🎓 教育・同乗」にチェックを入れてください。</span>`);
        } else {
            alert(`${targetMember.name} さんは「${course.name}」の担当不可に設定されています。`);
        }
        return;
    }

    const courseRouteIds = typeof getCourseRouteIds === 'function' ? getCourseRouteIds(course, state.selectedAssignmentDate) : [];
    const slotRouteIdForTarget = targetSlot === 'first'
        ? (courseRouteIds[0] || '')
        : (targetSlot === 'second' ? (courseRouteIds.length > 1 ? courseRouteIds[1] : (courseRouteIds[0] || '')) : '');

    // ターゲットスロットの現在のコース・裏ID
    let targetCurrentCourseId = '';
    let targetCurrentRouteIds = [];
    let targetCurrentRouteId = '';
    if (targetSlot === 'full') {
        targetCurrentCourseId = targetCa.courseId || '';
        targetCurrentRouteIds = Array.isArray(targetCa.routeIds) ? [...targetCa.routeIds] : [];
    } else if (targetSlot === 'first') {
        targetCurrentCourseId = targetCa.firstHalf?.courseId || '';
        targetCurrentRouteId = targetCa.firstHalf?.routeId || '';
    } else if (targetSlot === 'second') {
        targetCurrentCourseId = targetCa.secondHalf?.courseId || '';
        targetCurrentRouteId = targetCa.secondHalf?.routeId || '';
    }

    // パターン1: スタッフ間でのドラッグ＆ドロップ（交換または同乗追加）
    if (sourceMemberId) {
        const sourceCa = getCourseAssignment(sourceMemberId, state.selectedAssignmentDate);
        const sourceKey = `${state.selectedAssignmentDate}_${sourceMemberId}`;

        // ターゲットへ配置
        if (targetSlot === 'full') {
            targetCa.courseId = courseId;
            targetCa.routeIds = [...courseRouteIds];
        } else if (targetSlot === 'first') {
            if (!targetCa.firstHalf) targetCa.firstHalf = { courseId: '', routeId: '', isTrainee: false };
            targetCa.firstHalf.courseId = courseId;
            targetCa.firstHalf.routeId = slotRouteIdForTarget;
        } else if (targetSlot === 'second') {
            if (!targetCa.secondHalf) targetCa.secondHalf = { courseId: '', routeId: '', isTrainee: false };
            targetCa.secondHalf.courseId = courseId;
            targetCa.secondHalf.routeId = slotRouteIdForTarget;
        }

        // ターゲットが教育・同乗（isTargetTrainee）でない場合のみ、ソース側をスワップ・移動処理
        // （ターゲットが教育生の場合は元の本乗務スタッフからコースを奪わず同乗追加とする）
        if (!isTargetTrainee) {
            if (sourceSlot === 'full') {
                sourceCa.courseId = targetCurrentCourseId;
                sourceCa.routeIds = targetCurrentCourseId
                    ? (targetCurrentRouteIds.length > 0 ? targetCurrentRouteIds : (typeof getCourseRouteIds === 'function' ? getCourseRouteIds(targetCurrentCourseId, state.selectedAssignmentDate) : []))
                    : [];
            } else if (sourceSlot === 'first') {
                if (!sourceCa.firstHalf) sourceCa.firstHalf = { courseId: '', routeId: '', isTrainee: false };
                sourceCa.firstHalf.courseId = targetCurrentCourseId;
                sourceCa.firstHalf.routeId = targetCurrentRouteId;
            } else if (sourceSlot === 'second') {
                if (!sourceCa.secondHalf) sourceCa.secondHalf = { courseId: '', routeId: '', isTrainee: false };
                sourceCa.secondHalf.courseId = targetCurrentCourseId;
                sourceCa.secondHalf.routeId = targetCurrentRouteId;
            }
            state.courseAssignments[sourceKey] = sourceCa;
            if (typeof syncSingleCourseAssignmentToCloud === 'function') {
                syncSingleCourseAssignmentToCloud(sourceKey, sourceCa);
            }
        }

        state.courseAssignments[targetKey] = targetCa;
        if (typeof syncSingleCourseAssignmentToCloud === 'function') {
            syncSingleCourseAssignmentToCloud(targetKey, targetCa);
        }
    } else {
        // パターン2: 上部コース一覧からのドラッグ＆ドロップ
        // ドロップ先が通常乗務（!isTargetTrainee）の場合のみ、既存の通常乗務スタッフを解除して移動
        // ドロップ先が教育・同乗（isTargetTrainee）の場合は、他スタッフを解除せずそのまま同乗として追加
        if (!isTargetTrainee) {
            state.members.forEach(m => {
                if (m.id === targetMemberId) return;
                const mCa = getCourseAssignment(m.id, state.selectedAssignmentDate);
                const mKey = `${state.selectedAssignmentDate}_${m.id}`;
                let changed = false;

                if (!mCa.isSplit) {
                    // 通常スタッフ（!mCa.isTrainee）の場合のみ解除（同乗教育生は解除しない）
                    if (mCa.courseId === courseId && !mCa.isTrainee && !mCa.isLocked) {
                        mCa.courseId = '';
                        mCa.routeIds = [];
                        changed = true;
                    }
                } else {
                    if (targetSlot === 'full' || targetSlot === 'first') {
                        if (mCa.firstHalf?.courseId === courseId && !mCa.firstHalf?.isTrainee && !mCa.firstHalf?.isLocked) {
                            mCa.firstHalf.courseId = '';
                            mCa.firstHalf.routeId = '';
                            changed = true;
                        }
                    }
                    if (targetSlot === 'full' || targetSlot === 'second') {
                        if (mCa.secondHalf?.courseId === courseId && !mCa.secondHalf?.isTrainee && !mCa.secondHalf?.isLocked) {
                            mCa.secondHalf.courseId = '';
                            mCa.secondHalf.routeId = '';
                            changed = true;
                        }
                    }
                }

                if (changed) {
                    state.courseAssignments[mKey] = mCa;
                    if (typeof syncSingleCourseAssignmentToCloud === 'function') {
                        syncSingleCourseAssignmentToCloud(mKey, mCa);
                    }
                }
            });
        }

        // ターゲットへ配置
        if (targetSlot === 'full') {
            targetCa.courseId = courseId;
            targetCa.routeIds = [...courseRouteIds];
        } else if (targetSlot === 'first') {
            if (!targetCa.firstHalf) targetCa.firstHalf = { courseId: '', routeId: '', isTrainee: false };
            targetCa.firstHalf.courseId = courseId;
            targetCa.firstHalf.routeId = slotRouteIdForTarget;
        } else if (targetSlot === 'second') {
            if (!targetCa.secondHalf) targetCa.secondHalf = { courseId: '', routeId: '', isTrainee: false };
            targetCa.secondHalf.courseId = courseId;
            targetCa.secondHalf.routeId = slotRouteIdForTarget;
        }

        state.courseAssignments[targetKey] = targetCa;
        if (typeof syncSingleCourseAssignmentToCloud === 'function') {
            syncSingleCourseAssignmentToCloud(targetKey, targetCa);
        }
    }

    saveData();
    renderAll();
}

function clearCourseSlot(memberId, slot) {
    const key = `${state.selectedAssignmentDate}_${memberId}`;
    const ca = getCourseAssignment(memberId, state.selectedAssignmentDate);
    if (!ca) return;
    if (isCourseSlotLocked(ca, slot)) {
        if (typeof showMessageModal === 'function') {
            showMessageModal("🔒 このコースはロック中のため解除できません。右側の「🔒 ロック / 解錠」をドロップして解除してください。");
        }
        return;
    }

    if (slot === 'full') {
        ca.courseId = '';
        ca.routeIds = [];
    } else if (slot === 'first') {
        if (ca.firstHalf) {
            ca.firstHalf.courseId = '';
            ca.firstHalf.routeId = '';
        }
    } else if (slot === 'second') {
        if (ca.secondHalf) {
            ca.secondHalf.courseId = '';
            ca.secondHalf.routeId = '';
        }
    }

    state.courseAssignments[key] = ca;
    saveData();
    renderAll();
    if (typeof syncSingleCourseAssignmentToCloud === 'function') {
        syncSingleCourseAssignmentToCloud(key, ca);
    }
}

function renderDraggableCourseChip(crs, assignedMap, isGroup = false) {
    const assigned = assignedMap[crs.id] || { full: [], first: [], second: [] };
    const isFullAssigned = assigned.full.length > 0;
    const isFirstAssigned = assigned.first.length > 0;
    const isSecondAssigned = assigned.second.length > 0;
    const isAnyAssigned = isFullAssigned || isFirstAssigned || isSecondAssigned;

    const focusedMember = state.activeFocusedMemberId ? state.members.find(m => m.id === state.activeFocusedMemberId) : null;
    const alertDays = state.courseHistoryAlertDays !== undefined ? Number(state.courseHistoryAlertDays) : 20;
    const alertColor = state.courseHistoryAlertColor || '#fef08a';

    let blankDaysBadge = '';
    let isNGForFocused = false;
    let partialNgLabel = '';

    if (focusedMember) {
        const ngSt = typeof getMemberCourseNGStatus === 'function'
            ? getMemberCourseNGStatus(focusedMember, crs, state.selectedAssignmentDate)
            : { mode: (focusedMember.ngCourses || []).includes(crs.id) ? 'both_ng' : 'ok', isNG: (focusedMember.ngCourses || []).includes(crs.id) };
        isNGForFocused = ngSt.isNG;
        if (ngSt.mode === 'first_ng') partialNgLabel = '前✕';
        else if (ngSt.mode === 'second_ng') partialNgLabel = '後✕';
        const info = getCourseBlankDisplayInfo(focusedMember.id, crs.id, state.selectedAssignmentDate, false);
        if (info.isAlert) {
            // 20日以上または90日以上/未経験（薄黄色バッジ）
            blankDaysBadge = `<span class="text-[10px] px-1.5 py-0.2 rounded font-black border border-amber-300 shadow-2xs shrink-0" style="background-color: ${alertColor}; color: #78350f;" title="${focusedMember.name}: ${info.text === '-' ? '90日以上/未経験' : info.text + '日ぶり'}">${info.text}</span>`;
        } else {
            // 20日未満（通常グレーバッジ）
            blankDaysBadge = `<span class="text-[10px] px-1.5 py-0.2 rounded font-black bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs shrink-0" title="${focusedMember.name}: ${info.text}日ぶり">${info.text}</span>`;
        }
    }

    let staffLabels = [];
    if (isFullAssigned) {
        staffLabels.push(assigned.full.map(a => `${a.memberName}${a.isTrainee ? '(🎓同乗)' : ''}`).join(', '));
    }
    if (isFirstAssigned) {
        staffLabels.push(assigned.first.map(a => `${a.memberName}[前]${a.isTrainee ? '(🎓同乗)' : ''}`).join(', '));
    }
    if (isSecondAssigned) {
        staffLabels.push(assigned.second.map(a => `${a.memberName}[後]${a.isTrainee ? '(🎓同乗)' : ''}`).join(', '));
    }
    const staffText = staffLabels.join(' / ');

    // NGコース時のグレーアウト用クラス
    const ngClass = isNGForFocused ? 'opacity-45 grayscale bg-slate-100 border-slate-300' : '';
    const ngBadge = partialNgLabel
        ? `<span class="text-[9px] px-1 ${partialNgLabel === '前✕' ? 'bg-rose-200 text-rose-900' : 'bg-sky-200 text-sky-900'} rounded font-black shrink-0">${partialNgLabel}</span>`
        : (isNGForFocused ? '<span class="text-[9px] px-1 bg-slate-300 text-slate-700 rounded font-black shrink-0">✕不可</span>' : '');

    if (isAnyAssigned) {
        return `
            <div draggable="true"
                 ondragstart="handleCourseDragStart(event, '${crs.id}')"
                 class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100/90 text-slate-500 border border-slate-200 shadow-2xs cursor-grab active:cursor-grabbing hover:bg-slate-200/90 hover:border-slate-300 transition select-none ${ngClass}"
                 title="${crs.name} (担当: ${staffText})${isNGForFocused ? ' - ⚠️選択中スタッフの走行不可コース' : ''}">
                <div class="flex items-center gap-1.5 min-w-0 truncate">
                    <span class="truncate line-through decoration-slate-400">${crs.name}</span>
                    ${blankDaysBadge}
                    ${ngBadge}
                </div>
                <span class="text-[10px] font-black text-indigo-700 bg-white px-1.5 py-0.5 rounded border border-indigo-200 shadow-2xs truncate max-w-[110px] text-right shrink-0" title="${staffText}">${staffText}</span>
            </div>
        `;
    } else {
        let badgeBorderClass = "bg-white text-slate-800 border-amber-300 hover:border-amber-500 hover:bg-amber-50/50";
        if (isGroup) {
            badgeBorderClass = "bg-white text-violet-800 border-violet-300 hover:border-violet-500 hover:bg-violet-50";
        } else if (crs.isRequired === false) {
            badgeBorderClass = "bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50";
        }
        return `
            <div draggable="true"
                 ondragstart="handleCourseDragStart(event, '${crs.id}')"
                 class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold border shadow-2xs cursor-grab active:cursor-grabbing hover:shadow-xs transition select-none ${ngClass || badgeBorderClass}"
                 title="${crs.name} - ドラッグしてスタッフ枠へドロップ${isNGForFocused ? ' (⚠️選択中スタッフの走行不可コース)' : ''}">
                <div class="flex items-center gap-1.5 min-w-0 truncate">
                    <span class="truncate">${crs.name}</span>
                    ${blankDaysBadge}
                    ${ngBadge}
                    ${crs.isRequired === false ? '<span class="text-[9px] px-1 bg-slate-100 text-slate-500 rounded font-normal shrink-0">任意</span>' : ''}
                </div>
                <span class="text-[10px] px-1.5 py-0.5 rounded font-black bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">未割当</span>
            </div>
        `;
    }
}

function renderCollapsedCell(memberId, dayInfo) {
    const cell = getCellDataForAnyDate(memberId, dayInfo.dateStr);
    const shiftId = cell.shiftId;
    const ca = getCourseAssignment(memberId, dayInfo.dateStr);

    const findName = (cid) => {
        if (!cid) return '';
        const c = typeof findCourseForDate === 'function'
            ? findCourseForDate(cid, dayInfo.dateStr)
            : state.courses.find(item => item.id === cid || item.name === cid);
        return c ? c.name.replace('コース', '') : cid.replace('コース', '');
    };

    let courseText = '';
    let isTrainee = false;
    let courseBadgeHtml = '';
    const recentColor = state.courseHistoryRecentColor || '#f97316';

    if (ca) {
        if (ca.isSplit) {
            const rawC1 = typeof getSplitSlotDisplayName === 'function' ? getSplitSlotDisplayName(ca.firstHalf, dayInfo.dateStr) : findName(ca.firstHalf?.courseId);
            const rawC2 = typeof getSplitSlotDisplayName === 'function' ? getSplitSlotDisplayName(ca.secondHalf, dayInfo.dateStr) : findName(ca.secondHalf?.courseId);
            const c1 = rawC1 ? rawC1.replace('コース', '') : '';
            const c2 = rawC2 ? rawC2.replace('コース', '') : '';
            if (ca.firstHalf?.isTrainee || ca.secondHalf?.isTrainee) isTrainee = true;

            if (c1 || c2) {
                courseText = `${c1 || '-'}/${c2 || '-'}`;
                const checkSlotRecent = (slotObj) => {
                    if (!slotObj) return { isRecent: false, days: null };
                    if (slotObj.routeId && typeof getRouteBlankDays === 'function') {
                        const d = getRouteBlankDays(memberId, slotObj.routeId, dayInfo.dateStr, false);
                        const th = state.courseHistoryRecentDays !== undefined ? Number(state.courseHistoryRecentDays) : 7;
                        return { isRecent: d !== null && d !== undefined && d <= th, days: d };
                    }
                    return slotObj.courseId ? isCourseRecentRun(memberId, slotObj.courseId, dayInfo.dateStr) : { isRecent: false, days: null };
                };
                const r1 = checkSlotRecent(ca.firstHalf);
                const r2 = checkSlotRecent(ca.secondHalf);

                const s1 = r1.isRecent ? `background-color: ${recentColor}; color: #000000; font-weight: 900; padding: 0.5px 2px; border-radius: 2px;` : '';
                const s2 = r2.isRecent ? `background-color: ${recentColor}; color: #000000; font-weight: 900; padding: 0.5px 2px; border-radius: 2px;` : '';

                const compat1 = c1 && typeof getCompatCourseLabelForName === 'function' ? getCompatCourseLabelForName(c1) : null;
                const compat2 = c2 && typeof getCompatCourseLabelForName === 'function' ? getCompatCourseLabelForName(c2) : null;

                courseBadgeHtml = `
                    <span class="w-full text-center text-[9px] font-black bg-slate-900/90 text-white py-0.5 rounded leading-tight shadow-2xs truncate flex items-center justify-center gap-0.5" title="前半対応: ${compat1 || '未設定'} / 後半対応: ${compat2 || '未設定'}">
                        ${isTrainee ? '<span class="text-[8px] text-amber-300">🎓</span>' : ''}
                        <span style="${s1}">${c1 || 'ー'}</span>/<span style="${s2}">${c2 || 'ー'}</span>
                    </span>
                `;
            }
        } else if (ca.courseId) {
            const c = findName(ca.courseId);
            if (ca.isTrainee) isTrainee = true;

            if (c) {
                courseText = c;
                const r = isCourseRecentRun(memberId, ca.courseId, dayInfo.dateStr);
                const compatLabel = typeof getCompatCourseLabelForName === 'function' ? getCompatCourseLabelForName(c) : null;
                let bStyle = 'background-color: #0f172a; color: #ffffff;';
                const bTitle = `翌日対応コース: ${compatLabel || '未設定'}`;
                if (r.isRecent) {
                    bStyle = `background-color: ${recentColor}; color: #000000; font-weight: 900;`;
                }

                courseBadgeHtml = `
                    <span class="w-full text-center text-[10px] font-black py-0.5 rounded leading-tight shadow-2xs truncate flex items-center justify-center gap-0.5" style="${bStyle}" title="${bTitle}">
                        ${isTrainee ? '<span class="text-[8px] text-amber-300">🎓</span>' : ''}
                        <span class="truncate">${c}</span>
                    </span>
                `;
            }
        }
    }

    const hType = getHolidayType(shiftId);
    if (hType) {
        return `
            <div class="w-full flex items-center justify-center p-1 cursor-pointer hover:bg-rose-50/50 transition rounded select-none min-h-[46px]"
                 onclick="onAssignmentDateChange('${dayInfo.dateStr}')"
                 title="${dayInfo.dateStr} (${dayInfo.dayOfWeek}) - ${hType.name} [クリックしてこの日を開く]">
                <span class="w-full py-1.5 text-center rounded-md font-black text-xs border shadow-2xs leading-tight"
                      style="background-color: ${hType.color}18; color: ${hType.color}; border-color: ${hType.color}40;">
                    ${hType.shortName}
                </span>
            </div>
        `;
    }

    const shift = state.shiftTypes.find(s => s.id === shiftId || s.name === shiftId || s.shortName === shiftId);
    const color = state.colorTypes.find(c => c.id === cell.colorId);
    const hasBadgeEarly = !!(ca && ca.badgeId && typeof getBadgeTypeById === 'function' && getBadgeTypeById(ca.badgeId));
    const isLockedEarly = isAnyCourseLocked(ca);

    if (!shift && !color && !cell.shiftId && !courseText && !courseBadgeHtml && !hasBadgeEarly && !isLockedEarly) {
        return `
            <div class="w-full flex items-center justify-center p-1 cursor-pointer hover:bg-slate-50 transition rounded select-none min-h-[46px]"
                 onclick="onAssignmentDateChange('${dayInfo.dateStr}')"
                 title="${dayInfo.dateStr} (${dayInfo.dayOfWeek}) [クリックしてこの日を開く]">
                <span class="text-slate-300 font-bold text-xs">ー</span>
            </div>
        `;
    }

    let bgStyle = '';
    let label = '';
    if (shift) {
        label = shift.shortName || shift.name;
    } else if (cell.shiftId) {
        label = cell.shiftId;
    } else if (color) {
        label = color.name;
    }

    if (color) {
        bgStyle = `background-color: ${color.color}`;
    } else if (shift) {
        bgStyle = `background-color: ${shift.color}`;
    } else {
        bgStyle = 'background-color: #64748b;';
    }

    const badgeTitle = `${shift ? shift.name : (cell.shiftId || '')}${shift && color ? ' [' + color.name + ']' : (!shift && color ? color.name : '')}`;
    const isCellLocked = isAnyCourseLocked(ca);
    const lockedBgCls = isCellLocked ? 'bg-orange-100/90 hover:bg-orange-200/70' : 'hover:bg-indigo-50/70';
    const badgeObj = ca && ca.badgeId && typeof getBadgeTypeById === 'function' ? getBadgeTypeById(ca.badgeId) : null;
    const badgeTxtColor = badgeObj && typeof getContrastTextColor === 'function' ? getContrastTextColor(badgeObj.color) : '#ffffff';

    return `
        <div class="w-full flex flex-col items-center justify-center gap-0.5 p-1 cursor-pointer ${lockedBgCls} transition rounded select-none min-h-[46px]"
             onclick="onAssignmentDateChange('${dayInfo.dateStr}')"
             title="${dayInfo.dateStr} (${dayInfo.dayOfWeek}) - ${badgeTitle}${courseText ? ' [コース: ' + courseText + ']' : ''}${badgeObj ? ' [バッジ: ' + badgeObj.name + ']' : ''}${isCellLocked ? ' [🔒ロック中]' : ''} [クリックしてこの日を開く]">
            ${(isCellLocked || badgeObj) ? `
                <div class="w-full flex items-center justify-center gap-0.5 leading-none">
                    ${isCellLocked ? '<span class="text-[8px] font-black text-orange-800 leading-none">🔒</span>' : ''}
                    ${badgeObj ? `<span class="px-1 py-0.2 rounded text-[8px] font-black leading-none truncate" style="background-color:${badgeObj.color}; color:${badgeTxtColor};">${badgeObj.shortName || badgeObj.name}</span>` : ''}
                </div>
            ` : ''}
            ${label ? `
                <span class="w-full text-center py-0.5 rounded text-[11px] font-black text-white shadow-2xs leading-tight truncate" style="${bgStyle}">
                    ${label}
                </span>
            ` : ''}
            ${courseBadgeHtml || (label ? `
                <span class="w-full text-center text-[9px] font-bold text-slate-300 py-0.5 leading-tight">未割当</span>
            ` : '')}
        </div>
    `;
}

function setFocusedAssignmentMember(memberId) {
    state.activeFocusedMemberId = (state.activeFocusedMemberId === memberId) ? null : memberId;
    renderCoursePalette();
    renderCourseAssignmentTab();
}
window.setFocusedAssignmentMember = setFocusedAssignmentMember;

function renderExpandedCell(member, dayInfo) {
    const cell = getCellDataForAnyDate(member.id, dayInfo.dateStr);
    const isHoliday = isHolidayValue(cell.shiftId);
    const shiftObj = state.shiftTypes.find(s => s.id === cell.shiftId || s.name === cell.shiftId || s.shortName === cell.shiftId);
    const colorObj = state.colorTypes.find(c => c.id === cell.colorId);

    const alertDays = state.courseHistoryAlertDays !== undefined ? Number(state.courseHistoryAlertDays) : 20;
    const alertColor = state.courseHistoryAlertColor || '#fef08a';
    const isFocused = state.activeFocusedMemberId === member.id;

    let shiftLabel = '未定';
    if (shiftObj) {
        shiftLabel = shiftObj.name;
    } else if (cell.shiftId) {
        shiftLabel = cell.shiftId;
    } else if (colorObj) {
        shiftLabel = colorObj.name;
    }

    let shiftBadgeBg = '#64748b';
    if (colorObj) {
        shiftBadgeBg = colorObj.color;
    } else if (shiftObj) {
        shiftBadgeBg = shiftObj.color;
    }

    const shiftBadgeTitle = `${shiftObj ? shiftObj.name : (cell.shiftId || '')}${shiftObj && colorObj ? ' [' + colorObj.name + ']' : (!shiftObj && colorObj ? colorObj.name : '')}`;
    const ca = getCourseAssignment(member.id, dayInfo.dateStr);

    if (isHoliday) {
        const hType = getHolidayType(cell.shiftId);
        const holidayShort = hType ? hType.shortName : cell.shiftId;
        const holidayName = hType ? hType.name : cell.shiftId;
        const holidayColor = hType ? hType.color : '#f43f5e';

        return `
            <div class="flex items-center justify-between gap-2 px-2 py-1 bg-white/95 rounded-lg border border-rose-200 shadow-2xs h-9 select-none">
                <span class="px-2 py-0.5 rounded font-black text-xs border shadow-2xs shrink-0" style="background-color: ${holidayColor}20; color: ${holidayColor}; border-color: ${holidayColor}50;" title="${holidayName}">
                    ${holidayShort} (${holidayName})
                </span>
                <span class="text-[11px] text-slate-400 font-bold shrink-0">配車対象外</span>
            </div>
        `;
    }

    const ngCourses = member.ngCourses || [];
    const assignedBadge = ca && ca.badgeId && typeof getBadgeTypeById === 'function' ? getBadgeTypeById(ca.badgeId) : null;
    const assignedBadgeTxtColor = assignedBadge && typeof getContrastTextColor === 'function' ? getContrastTextColor(assignedBadge.color) : '#ffffff';
    const isRowLockedAny = isAnyCourseLocked(ca);
    const assignedBadgePillHtml = assignedBadge ? `
        <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-black leading-none shrink-0 shadow-2xs"
              style="background-color:${assignedBadge.color}; color:${assignedBadgeTxtColor};"
              title="予定バッジ: ${assignedBadge.name}">
            <span>${assignedBadge.shortName || assignedBadge.name}</span>
            ${isRowLockedAny ? '' : `<button type="button" onclick="event.stopPropagation(); clearCourseBadge('${member.id}');" class="ml-0.5 opacity-75 hover:opacity-100 text-[9px] font-black leading-none" title="バッジを解除">✕</button>`}
        </span>
    ` : '';

    let slotHtml = '';
    if (!ca.isSplit) {
        const currentCrs = ca.courseId ? ((typeof findCourseForDate === 'function' ? findCourseForDate(ca.courseId, dayInfo.dateStr) : state.courses.find(c => c.id === ca.courseId || c.name === ca.courseId)) || { id: ca.courseId, name: ca.courseId }) : null;
        const isNG = currentCrs && (typeof getMemberCourseNGStatus === 'function' ? getMemberCourseNGStatus(member, currentCrs, dayInfo.dateStr).isNG : ngCourses.includes(currentCrs.id));

        let blankBadge = '';
        if (currentCrs) {
            const info = getCourseBlankDisplayInfo(member.id, currentCrs.id, dayInfo.dateStr, false);
            const bStyle = info.isAlert ? `background-color: ${alertColor}; color: #78350f;` : 'background-color: rgba(255,255,255,0.25); color: #ffffff;';
            blankBadge = `<span class="text-[9px] px-1 py-0.2 rounded font-black shadow-2xs shrink-0" style="${bStyle}" title="${info.text === '-' ? '90日以上/未経験' : info.text + '日ぶり'}">${info.text}</span>`;
        }

        const isFullLocked = !!ca.isLocked;
        slotHtml = `
            <div class="flex items-center gap-1.5 w-full rounded-lg p-0.5 ${isFullLocked ? 'bg-orange-100/90 ring-1 ring-orange-400' : ''}">
                <!-- シフト属性バッジ -->
                <span class="px-2 py-1 rounded text-xs font-black text-white shadow-2xs leading-none shrink-0" style="background-color: ${shiftBadgeBg}" title="${shiftBadgeTitle}">
                    ${shiftLabel}
                </span>
                ${assignedBadgePillHtml}

                <!-- 終日/分割 トグル -->
                <div class="inline-flex rounded border border-slate-300 p-0.5 bg-white text-[10px] font-bold shadow-2xs shrink-0 ${isFullLocked ? 'opacity-50' : ''}">
                    <button type="button" class="px-1.5 py-0.5 rounded bg-indigo-600 text-white font-black shadow-2xs leading-tight">終日</button>
                    <button type="button" ${isFullLocked ? 'disabled' : ''} onclick="updateCourseAssignment('${member.id}', 'isSplit', true)" class="px-1.5 py-0.5 rounded text-slate-500 hover:text-slate-800 transition leading-tight ${isFullLocked ? 'cursor-not-allowed' : ''}">分割</button>
                </div>

                <!-- ドロップ枠（伸縮・横長） -->
                <div ondragover="handleCourseDragOver(event)"
                     ondragleave="handleCourseDragLeave(event)"
                     ondrop="handleCourseDrop(event, '${member.id}', 'full')"
                     onclick="setFocusedAssignmentMember('${member.id}')"
                     class="flex-1 min-w-[130px] min-h-[30px] p-0.5 rounded-lg transition flex items-center cursor-pointer ${isFocused ? 'ring-2 ring-indigo-500 bg-indigo-100/50' : ''}">
                    ${currentCrs ? (() => {
                        const recentCheck = isCourseRecentRun(member.id, currentCrs.id, dayInfo.dateStr);
                        let fullSlotBg = isNG && !ca.isTrainee ? 'bg-rose-600 text-white' : (recentCheck.isRecent ? 'text-slate-950 font-black' : 'bg-indigo-600 text-white');
                        let fullSlotStyle = (!isNG || ca.isTrainee) && recentCheck.isRecent ? `background-color: ${state.courseHistoryRecentColor || '#f97316'};` : '';
                        return `
                        <div draggable="${isFullLocked ? 'false' : 'true'}"
                             ondragstart="handleCourseDragStart(event, '${currentCrs.id}', '${member.id}', 'full')"
                             class="w-full flex items-center justify-between px-2 py-1 rounded-md ${fullSlotBg} font-bold text-xs shadow-2xs ${isFullLocked ? 'cursor-not-allowed ring-2 ring-orange-400' : 'cursor-grab active:cursor-grabbing hover:opacity-95'} transition select-none"
                             style="${fullSlotStyle}"
                             title="${currentCrs.name}${recentCheck.days !== null ? ` (${recentCheck.days}日ぶり)` : ''}${isFullLocked ? ' [🔒ロック中]' : ''}">
                            <span class="flex items-center gap-1 min-w-0 truncate">
                                ${isFullLocked ? '<span class="text-[10px] shrink-0" title="ロック中">🔒</span>' : ''}
                                <span class="truncate">${currentCrs.name}</span>
                                ${blankBadge}
                                ${ca.isTrainee ? '<span class="text-[8px] px-0.5 bg-amber-400 text-slate-900 rounded font-black shrink-0">🎓</span>' : ''}
                                ${isNG ? '<span class="text-[8px] px-0.5 bg-rose-300 text-rose-950 rounded font-black shrink-0">⚠️NG</span>' : ''}
                            </span>
                            ${isFullLocked ? '' : `<button type="button" onclick="event.stopPropagation(); clearCourseSlot('${member.id}', 'full');" class="ml-1 text-slate-900/60 hover:text-slate-950 rounded px-0.5 text-xs font-black shrink-0" title="コース割当を解除">✕</button>`}
                        </div>
                        `;
                    })() : `
                        <div class="w-full text-center text-[11px] font-bold ${isFullLocked ? 'text-orange-800 bg-orange-50 border-orange-400' : (isFocused ? 'text-indigo-700 bg-indigo-100/90 border-indigo-400 ring-2 ring-indigo-400' : 'text-slate-400 bg-white/80 border-indigo-300 hover:bg-indigo-50/80 hover:border-indigo-400')} border border-dashed rounded-md py-1 transition select-none">
                            ${isFullLocked ? '🔒 ロック中' : '＋ ドロップ'}
                        </div>
                    `}
                </div>

                <!-- 🎓 同乗設定 -->
                <label class="flex items-center gap-0.5 px-1.5 py-1 rounded border text-[11px] font-bold ${isFullLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} transition select-none shrink-0 ${ca.isTrainee ? 'bg-amber-100 border-amber-300 text-amber-900 shadow-2xs ring-1 ring-amber-400' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}" title="教育・同乗設定（NGコース割当許可）">
                    <input type="checkbox" ${isFullLocked ? 'disabled' : ''} onchange="updateCourseAssignment('${member.id}', 'isTrainee', this.checked)" ${ca.isTrainee ? 'checked' : ''} class="w-3 h-3 text-amber-600 rounded">
                    <span>🎓</span>
                </label>

                <!-- クリアボタン -->
                <button type="button" ${isFullLocked ? 'disabled' : ''} onclick="clearCourseAssignment('${member.id}')" class="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition text-xs font-black shrink-0 ${isFullLocked ? 'opacity-35 cursor-not-allowed' : ''}" title="この日の割当をクリア">
                    ✕
                </button>
            </div>
        `;
    } else {
        const buildSplitSlotMeta = (slotObj, slotKind) => {
            if (!slotObj || (!slotObj.routeId && !slotObj.courseId)) return null;
            const routeId = slotObj.routeId || '';
            const courseId = slotObj.courseId || '';
            const name = typeof getSplitSlotDisplayName === 'function'
                ? getSplitSlotDisplayName(slotObj, dayInfo.dateStr)
                : (courseId || routeId);
            let isNG = false;
            if (routeId && typeof isMemberRouteNG === 'function') {
                isNG = isMemberRouteNG(member, routeId);
            } else if (courseId) {
                const st = typeof getMemberCourseNGStatus === 'function' ? getMemberCourseNGStatus(member, courseId, dayInfo.dateStr) : { isNG: ngCourses.includes(courseId), firstNG: ngCourses.includes(courseId), secondNG: ngCourses.includes(courseId) };
                isNG = slotKind === 'first' ? st.firstNG : st.secondNG;
            }
            let days = 999;
            if (routeId && typeof getRouteBlankDays === 'function') {
                days = getRouteBlankDays(member.id, routeId, dayInfo.dateStr, false);
            } else if (courseId) {
                days = getCourseBlankDays(member.id, courseId, dayInfo.dateStr, false);
            }
            const text = (days === null || days === undefined || days >= 90) ? '-' : String(Number(days));
            const isAlert = (days === null || days === undefined || days >= 90 || Number(days) >= alertDays);
            const recentThreshold = state.courseHistoryRecentDays !== undefined ? Number(state.courseHistoryRecentDays) : 7;
            const isRecent = (days !== null && days !== undefined && Number(days) <= recentThreshold);
            const bStyle = isAlert ? `background-color: ${alertColor}; color: #78350f;` : 'background-color: rgba(255,255,255,0.25); color: #ffffff;';
            const blankBadge = `<span class="text-[8px] px-0.8 py-0.2 rounded font-black shadow-2xs shrink-0" style="${bStyle}" title="${text === '-' ? '90日以上/未経験' : text + '日ぶり'}">${text}</span>`;
            const dragCall = routeId
                ? `handleRouteDragStart(event, '${routeId}', '${courseId}', '${member.id}', '${slotKind}')`
                : `handleCourseDragStart(event, '${courseId}', '${member.id}', '${slotKind}')`;
            return { name, routeId, courseId, isNG, isRecent, days: (days !== null && days !== undefined && days < 999) ? Number(days) : null, blankBadge, dragCall };
        };

        const firstMeta = buildSplitSlotMeta(ca.firstHalf, 'first');
        const secondMeta = buildSplitSlotMeta(ca.secondHalf, 'second');

        const isFirstLocked = !!ca.firstHalf?.isLocked;
        const isSecondLocked = !!ca.secondHalf?.isLocked;
        const isAnySplitLocked = isFirstLocked || isSecondLocked;

        slotHtml = `
            <div class="space-y-1 w-full rounded-lg p-0.5 ${isFirstLocked && isSecondLocked ? 'bg-orange-100/90 ring-1 ring-orange-400' : (isAnySplitLocked ? 'bg-orange-50/70 ring-1 ring-orange-300' : '')}">
                <!-- 上段: シフト属性 ＆ 終日/分割切替 ＆ クリア -->
                <div class="flex items-center justify-between gap-1 pb-0.5 border-b ${isAnySplitLocked ? 'border-orange-300/70' : 'border-indigo-200/60'}">
                    <div class="flex items-center gap-1.5">
                        <span class="px-1.5 py-0.5 rounded text-[11px] font-black text-white shadow-2xs leading-none shrink-0" style="background-color: ${shiftBadgeBg}" title="${shiftBadgeTitle}">
                            ${shiftLabel}
                        </span>
                        ${assignedBadgePillHtml}
                        <div class="inline-flex rounded border border-slate-300 p-0.2 bg-white text-[9px] font-bold shadow-2xs shrink-0 ${isAnySplitLocked ? 'opacity-50' : ''}">
                            <button type="button" ${isAnySplitLocked ? 'disabled' : ''} onclick="updateCourseAssignment('${member.id}', 'isSplit', false)" class="px-1 py-0.2 rounded text-slate-500 hover:text-slate-800 transition leading-tight ${isAnySplitLocked ? 'cursor-not-allowed' : ''}">終日</button>
                            <button type="button" class="px-1 py-0.2 rounded bg-indigo-600 text-white font-black shadow-2xs leading-tight">分割</button>
                        </div>
                    </div>
                    <button type="button" ${isAnySplitLocked ? 'disabled' : ''} onclick="clearCourseAssignment('${member.id}')" class="text-[10px] text-slate-400 hover:text-rose-600 font-bold transition px-1 ${isAnySplitLocked ? 'opacity-35 cursor-not-allowed' : ''}" title="${isAnySplitLocked ? 'ロック中のコースが含まれているためクリアできません' : 'この日の割当をクリア'}">✕ クリア</button>
                </div>
                <!-- 下段: 前半と後半を横2列並び -->
                <div class="grid grid-cols-2 gap-1.5 items-center">
                    <!-- 前半 -->
                    <div class="flex items-center gap-1 min-w-0 rounded p-0.5 ${isFirstLocked ? 'bg-orange-100/90 ring-1 ring-orange-400' : ''}">
                        <span class="text-[9px] font-black px-1 py-0.2 rounded bg-sky-100 text-sky-800 border border-sky-300 shrink-0">前</span>
                        <div ondragover="handleCourseDragOver(event)"
                             ondragleave="handleCourseDragLeave(event)"
                             ondrop="handleCourseDrop(event, '${member.id}', 'first')"
                             onclick="setFocusedAssignmentMember('${member.id}')"
                             class="flex-1 min-w-0 min-h-[26px] p-0.2 rounded transition flex items-center cursor-pointer ${isFocused ? 'ring-2 ring-indigo-400 bg-indigo-50/50' : ''}">
                            ${firstMeta ? (() => {
                                let slot1Bg = firstMeta.isNG && !ca.firstHalf?.isTrainee ? 'bg-rose-600 text-white' : (firstMeta.isRecent ? 'text-slate-950 font-black' : 'bg-sky-700 text-white');
                                let slot1Style = (!firstMeta.isNG || ca.firstHalf?.isTrainee) && firstMeta.isRecent ? `background-color: ${state.courseHistoryRecentColor || '#f97316'};` : '';
                                return `
                                <div draggable="${isFirstLocked ? 'false' : 'true'}"
                                     ondragstart="${firstMeta.dragCall}"
                                     class="w-full flex items-center justify-between px-1 py-0.5 rounded ${slot1Bg} font-bold text-[10px] shadow-2xs ${isFirstLocked ? 'cursor-not-allowed ring-2 ring-orange-400' : 'cursor-grab'} select-none truncate"
                                     style="${slot1Style}"
                                     title="${firstMeta.name}${firstMeta.routeId ? ` [${firstMeta.routeId}]` : ''}${firstMeta.days !== null ? ` (${firstMeta.days}日ぶり)` : ''}${isFirstLocked ? ' [🔒ロック中]' : ''}">
                                    <span class="truncate flex items-center gap-0.5">
                                        ${isFirstLocked ? '<span class="text-[9px] shrink-0" title="ロック中">🔒</span>' : ''}
                                        <span>${firstMeta.name}</span>
                                        ${firstMeta.blankBadge}
                                    </span>
                                    ${isFirstLocked ? '' : `<button type="button" onclick="event.stopPropagation(); clearCourseSlot('${member.id}', 'first');" class="ml-0.5 text-slate-900/60 hover:text-slate-950 rounded text-[10px] font-black shrink-0" title="前半のコース割当を解除">✕</button>`}
                                </div>
                                `;
                            })() : `
                                <div class="w-full text-center text-[10px] font-bold ${isFirstLocked ? 'text-orange-800 bg-orange-50 border-orange-400' : (isFocused ? 'text-indigo-700 bg-indigo-100/80 border-indigo-400' : 'text-slate-400 bg-sky-50/50 border-sky-300 hover:bg-sky-100/60')} border border-dashed rounded py-0.5 transition ${isFirstLocked ? 'cursor-not-allowed' : 'cursor-pointer'} select-none truncate">
                                    ${isFirstLocked ? '🔒 ロック中' : '＋前半'}
                                </div>
                            `}
                        </div>
                        <label class="flex items-center px-0.5 py-0.5 rounded border text-[9px] font-bold ${isFirstLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} select-none shrink-0 ${ca.firstHalf?.isTrainee ? 'bg-amber-100 border-amber-300 text-amber-900 ring-1 ring-amber-400' : 'bg-white border-slate-200 text-slate-500'}" title="前半同乗">
                            <input type="checkbox" ${isFirstLocked ? 'disabled' : ''} onchange="updateCourseAssignment('${member.id}', 'firstHalf.isTrainee', this.checked)" ${ca.firstHalf?.isTrainee ? 'checked' : ''} class="w-2.5 h-2.5 text-amber-600 rounded">
                            <span class="text-[8px]">🎓</span>
                        </label>
                    </div>
                    <!-- 後半 -->
                    <div class="flex items-center gap-1 min-w-0 rounded p-0.5 ${isSecondLocked ? 'bg-orange-100/90 ring-1 ring-orange-400' : ''}">
                        <span class="text-[9px] font-black px-1 py-0.2 rounded bg-indigo-100 text-indigo-800 border border-indigo-300 shrink-0">後</span>
                        <div ondragover="handleCourseDragOver(event)"
                             ondragleave="handleCourseDragLeave(event)"
                             ondrop="handleCourseDrop(event, '${member.id}', 'second')"
                             onclick="setFocusedAssignmentMember('${member.id}')"
                             class="flex-1 min-w-0 min-h-[26px] p-0.2 rounded transition flex items-center cursor-pointer ${isFocused ? 'ring-2 ring-indigo-400 bg-indigo-50/50' : ''}">
                            ${secondMeta ? (() => {
                                let slot2Bg = secondMeta.isNG && !ca.secondHalf?.isTrainee ? 'bg-rose-600 text-white' : (secondMeta.isRecent ? 'text-slate-950 font-black' : 'bg-indigo-700 text-white');
                                let slot2Style = (!secondMeta.isNG || ca.secondHalf?.isTrainee) && secondMeta.isRecent ? `background-color: ${state.courseHistoryRecentColor || '#f97316'};` : '';
                                return `
                                <div draggable="${isSecondLocked ? 'false' : 'true'}"
                                     ondragstart="${secondMeta.dragCall}"
                                     class="w-full flex items-center justify-between px-1 py-0.5 rounded ${slot2Bg} font-bold text-[10px] shadow-2xs ${isSecondLocked ? 'cursor-not-allowed ring-2 ring-orange-400' : 'cursor-grab'} select-none truncate"
                                     style="${slot2Style}"
                                     title="${secondMeta.name}${secondMeta.routeId ? ` [${secondMeta.routeId}]` : ''}${secondMeta.days !== null ? ` (${secondMeta.days}日ぶり)` : ''}${isSecondLocked ? ' [🔒ロック中]' : ''}">
                                    <span class="truncate flex items-center gap-0.5">
                                        ${isSecondLocked ? '<span class="text-[9px] shrink-0" title="ロック中">🔒</span>' : ''}
                                        <span>${secondMeta.name}</span>
                                        ${secondMeta.blankBadge}
                                    </span>
                                    ${isSecondLocked ? '' : `<button type="button" onclick="event.stopPropagation(); clearCourseSlot('${member.id}', 'second');" class="ml-0.5 text-slate-900/60 hover:text-slate-950 rounded text-[10px] font-black shrink-0" title="後半のコース割当を解除">✕</button>`}
                                </div>
                                `;
                            })() : `
                                <div class="w-full text-center text-[10px] font-bold ${isSecondLocked ? 'text-orange-800 bg-orange-50 border-orange-400' : (isFocused ? 'text-indigo-700 bg-indigo-100/80 border-indigo-400' : 'text-slate-400 bg-indigo-50/50 border-indigo-300 hover:bg-indigo-100/60')} border border-dashed rounded py-0.5 transition ${isSecondLocked ? 'cursor-not-allowed' : 'cursor-pointer'} select-none truncate">
                                    ${isSecondLocked ? '🔒 ロック中' : '＋後半'}
                                </div>
                            `}
                        </div>
                        <label class="flex items-center px-0.5 py-0.5 rounded border text-[9px] font-bold ${isSecondLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} select-none shrink-0 ${ca.secondHalf?.isTrainee ? 'bg-amber-100 border-amber-300 text-amber-900 ring-1 ring-amber-400' : 'bg-white border-slate-200 text-slate-500'}" title="後半同乗">
                            <input type="checkbox" ${isSecondLocked ? 'disabled' : ''} onchange="updateCourseAssignment('${member.id}', 'secondHalf.isTrainee', this.checked)" ${ca.secondHalf?.isTrainee ? 'checked' : ''} class="w-2.5 h-2.5 text-amber-600 rounded">
                            <span class="text-[8px]">🎓</span>
                        </label>
                    </div>
                </div>
            </div>
        `;
    }

    return `
        <div class="p-1 sm:p-1.5 rounded-xl border transition-all duration-150 flex items-center min-h-[42px] ${isFocused ? 'bg-indigo-100/90 border-indigo-500 ring-2 ring-indigo-400 shadow-sm' : 'bg-indigo-50/90 border-indigo-300 shadow-2xs'}">
            ${slotHtml}
        </div>
    `;
}

function renderCoursePalette() {
    const statsContainer = document.getElementById('daily-course-stats');
    const unassignedContainer = document.getElementById('unassigned-courses-container');
    if (!unassignedContainer) return;

    updateCourseFilterButtons();

    // 予定バッジパレット描画（D&DでON/OFF）
    const badgePaletteEl = document.getElementById('tab3-badge-palette');
    if (badgePaletteEl) {
        const badges = state.badgeTypes || [];
        if (badges.length === 0) {
            badgePaletteEl.innerHTML = '';
        } else {
            badgePaletteEl.innerHTML = badges.map(bt => {
                const txtColor = typeof getContrastTextColor === 'function' ? getContrastTextColor(bt.color) : '#ffffff';
                return `
                    <div draggable="true"
                         ondragstart="handleBadgeDragStart(event, '${bt.id}')"
                         class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-black cursor-grab active:cursor-grabbing select-none shadow-2xs hover:opacity-90 transition border border-black/10"
                         style="background-color:${bt.color}; color:${txtColor};"
                         title="「${bt.name}」をマスへドラッグ＆ドロップでON/OFF（ロック中は変更不可）">
                        <span>🏷️</span>
                        <span>${bt.shortName || bt.name}</span>
                    </div>
                `;
            }).join('');
        }
    }

    const assignedMap = getAssignedCoursesMapForDate(state.selectedAssignmentDate);
    const isCourseAssigned = (cid) => {
        const assigned = assignedMap[cid];
        if (!assigned) return false;
        return (assigned.full && assigned.full.length > 0) || 
               (assigned.first && assigned.first.length > 0) || 
               (assigned.second && assigned.second.length > 0);
    };

    // コース選択グループの集計判定
    const groups = state.courseGroups || [];
    const allGroupCourseIds = new Set();
    groups.forEach(g => {
        (g.courseIds || []).forEach(cid => allGroupCourseIds.add(cid));
    });

    const groupStatusList = groups.map(g => {
        const totalInGroup = (g.courseIds || []).length;
        const assignedInGroup = (g.courseIds || []).filter(cid => isCourseAssigned(cid));
        const unassignedInGroup = (g.courseIds || []).filter(cid => !isCourseAssigned(cid));
        const reqCount = g.requiredCount || 1;
        const shortage = Math.max(0, reqCount - assignedInGroup.length);
        const isSatisfied = assignedInGroup.length >= reqCount;

        const dateCoursesForPalette = typeof getCoursesForDate === 'function' ? getCoursesForDate(state.selectedAssignmentDate) : state.courses;
        return {
            id: g.id,
            name: g.name,
            courseIds: g.courseIds || [],
            allCourses: (g.courseIds || []).map(cid => dateCoursesForPalette.find(c => c.id === cid)).filter(Boolean),
            requiredCount: reqCount,
            assignedCourses: assignedInGroup.map(cid => dateCoursesForPalette.find(c => c.id === cid)).filter(Boolean),
            unassignedCourses: unassignedInGroup.map(cid => dateCoursesForPalette.find(c => c.id === cid)).filter(Boolean),
            shortage: shortage,
            isSatisfied: isSatisfied
        };
    });

    const dateCourses = typeof getCoursesForDate === 'function' ? getCoursesForDate(state.selectedAssignmentDate) : state.courses;

    // 単独の必須コース（どのグループにも属していない必須コース）
    const unassignedSingleRequiredList = dateCourses.filter(c => 
        c.isRequired !== false && 
        !allGroupCourseIds.has(c.id) && 
        !isCourseAssigned(c.id)
    );

    // 任意コース（グループに属さない任意コース）
    const unassignedOptionalList = dateCourses.filter(c => 
        c.isRequired === false && 
        !allGroupCourseIds.has(c.id) && 
        !isCourseAssigned(c.id)
    );

    // 不足枠数の合算（単独必須コースの未割当数 + 各グループの不足枠数）
    const groupShortageTotal = groupStatusList.reduce((sum, g) => sum + g.shortage, 0);
    const unassignedReqCount = unassignedSingleRequiredList.length + groupShortageTotal;

    if (statsContainer) {
        statsContainer.innerHTML = `
            <span class="${unassignedReqCount > 0 ? 'text-amber-700 bg-amber-50 border border-amber-200' : 'text-emerald-700 bg-emerald-50 border border-emerald-200'} px-2 py-0.5 rounded-md text-[11px] font-black">
                ${unassignedReqCount > 0 ? `未割当: ${unassignedReqCount}枠` : '全割当済 ✅'}
            </span>
        `;
    }

    let htmlList = `<div class="space-y-3">`;

    if (typeof getCourseVersionForDate === 'function' && (state.courseVersions || []).length > 1) {
        const activeVer = getCourseVersionForDate(state.selectedAssignmentDate);
        htmlList += `
            <div class="px-2.5 py-1 bg-sky-50 border border-sky-200 rounded-lg text-[11px] font-bold text-sky-900 flex items-center justify-between">
                <span>📅 適用版: ${activeVer.name}</span>
                <span class="font-mono text-[10px] text-sky-700">${getCourseVersionPeriodLabel(activeVer)}</span>
            </div>
        `;
    }

    // 選択中スタッフの表示バナー（クリックで連動解除も可能）
    const focusedMember = state.activeFocusedMemberId ? state.members.find(m => m.id === state.activeFocusedMemberId) : null;
    const focusedCa = focusedMember ? getCourseAssignment(focusedMember.id, state.selectedAssignmentDate) : null;
    const activeRoutes = (state.routes || []).filter(r => r.active !== false);

    // 選択中スタッフが「分割」モードかつルートIDマスタがある場合は、右側パレットも個別ルート一覧へ自動切替
    if (focusedMember && focusedCa && focusedCa.isSplit && activeRoutes.length > 0) {
        const alertDays = state.courseHistoryAlertDays !== undefined ? Number(state.courseHistoryAlertDays) : 20;
        const alertColor = state.courseHistoryAlertColor || '#fef08a';

        // 当日すでに割り当てられているルートIDのマップ（終日コース経由＋分割スロット経由）
        const assignedRouteStaffMap = {};
        getActiveMembersForCurrentMonth().forEach(m => {
            const mCa = getCourseAssignment(m.id, state.selectedAssignmentDate);
            if (!mCa) return;
            if (!mCa.isSplit) {
                const rIds = (Array.isArray(mCa.routeIds) && mCa.routeIds.length > 0)
                    ? mCa.routeIds
                    : (mCa.courseId ? getCourseRouteIds(mCa.courseId, state.selectedAssignmentDate) : []);
                rIds.forEach(rid => {
                    if (!assignedRouteStaffMap[rid]) assignedRouteStaffMap[rid] = [];
                    assignedRouteStaffMap[rid].push(`${m.name}${mCa.isTrainee ? '(🎓)' : ''}`);
                });
            } else {
                const addSplit = (slotObj, tag) => {
                    if (!slotObj) return;
                    const rid = slotObj.routeId || (slotObj.courseId ? (getCourseRouteIds(slotObj.courseId, state.selectedAssignmentDate)[tag === '後' ? 1 : 0] || getCourseRouteIds(slotObj.courseId, state.selectedAssignmentDate)[0]) : '');
                    if (!rid) return;
                    if (!assignedRouteStaffMap[rid]) assignedRouteStaffMap[rid] = [];
                    assignedRouteStaffMap[rid].push(`${m.name}[${tag}]${slotObj.isTrainee ? '(🎓)' : ''}`);
                };
                addSplit(mCa.firstHalf, '前');
                addSplit(mCa.secondHalf, '後');
            }
        });

        // 表示順：当日のコース順番に紐づくルートを並べ、最後に未所属・スポット系ルートを並べる
        const orderedRouteEntries = [];
        const seenRouteIds = new Set();
        const sortedDateCourses = [...dateCourses].sort((a, b) => (a.order || 0) - (b.order || 0));
        sortedDateCourses.forEach(crs => {
            getCourseRouteIds(crs, state.selectedAssignmentDate).forEach(rid => {
                if (seenRouteIds.has(rid)) return;
                const r = activeRoutes.find(x => x.id === rid);
                if (r) {
                    orderedRouteEntries.push({ route: r, ownerCourseId: crs.id, ownerCourseName: crs.name });
                    seenRouteIds.add(rid);
                }
            });
        });
        activeRoutes.forEach(r => {
            if (!seenRouteIds.has(r.id)) {
                orderedRouteEntries.push({ route: r, ownerCourseId: '', ownerCourseName: '' });
                seenRouteIds.add(r.id);
            }
        });

        const visibleRouteEntries = courseFilterMode === 'unassigned'
            ? orderedRouteEntries.filter(e => !(assignedRouteStaffMap[e.route.id]?.length > 0))
            : orderedRouteEntries;

        htmlList += `
            <div class="px-2.5 py-2 bg-teal-50 border border-teal-300 rounded-xl text-xs font-bold text-teal-950 space-y-1.5 shadow-2xs">
                <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-1.5 min-w-0 truncate">
                        <span>🔀</span>
                        <span class="truncate">分割ルート選択: <strong>${focusedMember.name}</strong></span>
                    </div>
                    <button type="button" onclick="setFocusedAssignmentMember(null)" class="text-[10px] text-teal-700 hover:text-teal-950 bg-white px-1.5 py-0.5 rounded border border-teal-200 font-bold shrink-0">
                        通常一覧へ
                    </button>
                </div>
                <div class="text-[10px] text-teal-700 font-medium">前半・後半どちらへも好きなルートをドラッグ＆ドロップできます</div>
            </div>
            <div class="space-y-1">
                ${visibleRouteEntries.length > 0 ? visibleRouteEntries.map(({ route, ownerCourseId, ownerCourseName }) => {
                    const isNG = isMemberRouteNG(focusedMember, route.id);
                    const days = getRouteBlankDays(focusedMember.id, route.id, state.selectedAssignmentDate, false);
                    const dText = (days === null || days === undefined || days >= 90) ? '-' : String(Number(days));
                    const isAlert = (days === null || days === undefined || days >= 90 || Number(days) >= alertDays);
                    const blankBadge = isAlert
                        ? `<span class="text-[10px] px-1.5 py-0.2 rounded font-black border border-amber-300 shrink-0" style="background-color:${alertColor}; color:#78350f;">${dText}</span>`
                        : `<span class="text-[10px] px-1.5 py-0.2 rounded font-black bg-slate-100 text-slate-700 border border-slate-200 shrink-0">${dText}</span>`;
                    const staffList = assignedRouteStaffMap[route.id] || [];
                    const isAssigned = staffList.length > 0;
                    const staffText = staffList.join(', ');
                    const ngCls = isNG ? 'opacity-45 grayscale bg-slate-100 border-slate-300' : (isAssigned ? 'bg-slate-100/90 text-slate-500 border-slate-200' : 'bg-white text-slate-800 border-teal-300 hover:border-teal-500 hover:bg-teal-50/50');
                    return `
                        <div draggable="true"
                             ondragstart="handleRouteDragStart(event, '${route.id}', '${ownerCourseId}')"
                             class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold border shadow-2xs cursor-grab active:cursor-grabbing transition select-none ${ngCls}"
                             title="${route.name} (${route.id})${ownerCourseName ? ` [所属: ${ownerCourseName}]` : ''}${isNG ? ' ⚠️走行不可' : ''}">
                            <div class="flex items-center gap-1.5 min-w-0 truncate">
                                <span class="font-mono text-[9px] text-teal-700 shrink-0">${route.id}</span>
                                <span class="truncate ${isAssigned ? 'line-through decoration-slate-400' : ''}">${route.name}</span>
                                ${blankBadge}
                                ${isNG ? '<span class="text-[9px] px-1 bg-slate-300 text-slate-700 rounded font-black shrink-0">✕不可</span>' : ''}
                            </div>
                            ${isAssigned
                                ? `<span class="text-[10px] font-black text-indigo-700 bg-white px-1.5 py-0.5 rounded border border-indigo-200 truncate max-w-[100px] shrink-0" title="${staffText}">${staffText}</span>`
                                : `<span class="text-[10px] px-1.5 py-0.5 rounded font-black bg-teal-50 text-teal-700 border border-teal-200 shrink-0">未割当</span>`
                            }
                        </div>
                    `;
                }).join('') : `
                    <div class="text-center text-xs text-slate-400 py-4 bg-slate-50 rounded-lg border border-slate-200 font-bold">
                        未割当の個別ルートはありません
                    </div>
                `}
            </div>
        `;
        htmlList += `</div>`;
        unassignedContainer.innerHTML = htmlList;
        return;
    }

    if (focusedMember) {
        htmlList += `
            <div class="px-2.5 py-1.5 bg-indigo-50 border border-indigo-300 rounded-xl text-xs font-bold text-indigo-950 flex items-center justify-between shadow-2xs animate-fade-in">
                <div class="flex items-center gap-1.5 min-w-0 truncate">
                    <span class="text-sm">👤</span>
                    <span class="truncate">選択中: <strong>${focusedMember.name}</strong></span>
                </div>
                <button type="button" onclick="setFocusedAssignmentMember(null)" class="text-[10px] text-indigo-600 hover:text-indigo-900 font-bold ml-1 px-1.5 py-0.5 rounded hover:bg-indigo-100 transition shrink-0" title="選択を解除">
                    ✕ 解除
                </button>
            </div>
        `;
    } else {
        htmlList += `
            <div class="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-medium text-slate-500 flex items-center gap-1.5 shadow-2xs">
                <span>💡</span>
                <span>「＋ドロップ」をクリックすると何日ぶりかが表示されます</span>
            </div>
        `;
    }

    // 全充足時の完了バナー
    if (unassignedReqCount === 0) {
        htmlList += `
            <div class="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 p-2 rounded-xl shadow-2xs text-center space-y-0.5">
                <div class="flex items-center justify-center gap-1">
                    <span>✅</span>
                    <span>すべての必須枠が割当済です</span>
                </div>
                <div class="text-[10px] text-emerald-600 font-normal">※ドラッグして他スタッフへ移動・交代可能</div>
            </div>
        `;
    }

    // 1. コース選択グループ枠の表示
    if (groupStatusList.length > 0) {
        htmlList += `
            <div class="space-y-1.5">
                <div class="flex items-center justify-between text-xs font-bold text-violet-900">
                    <span class="flex items-center gap-1">
                        <span>🔀</span>
                        <span>選択グループ (${groupStatusList.length})</span>
                    </span>
                    <button type="button" onclick="openCourseGroupModal()" class="px-1.5 py-0.5 bg-violet-100 hover:bg-violet-200 text-violet-800 rounded font-bold transition flex items-center gap-0.5 text-[10px]">
                        <span>＋ 追加</span>
                    </button>
                </div>
                <div class="space-y-2">
                    ${groupStatusList.map(g => {
                        const groupCourses = courseFilterMode === 'unassigned' ? g.unassignedCourses : g.allCourses;
                        const isSat = g.isSatisfied;
                        return `
                            <div class="p-2 rounded-xl border text-xs space-y-1.5 ${isSat ? 'bg-emerald-50/50 border-emerald-200' : 'bg-violet-50/50 border-violet-200'}">
                                <div class="flex items-center justify-between font-bold">
                                    <span class="flex items-center gap-1 ${isSat ? 'text-emerald-800' : 'text-violet-900'} truncate">
                                        <span>${isSat ? '✅' : '⚠️'}</span>
                                        <span class="truncate">${g.name}</span>
                                    </span>
                                    <div class="flex items-center gap-1 shrink-0">
                                        <span class="text-[9px] px-1.5 py-0.2 rounded font-black ${isSat ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-100 text-rose-700 border border-rose-300'}">
                                            ${isSat ? `充足済 (${g.assignedCourses.length}/${g.requiredCount})` : `あと${g.shortage}枠 (${g.assignedCourses.length}/${g.requiredCount})`}
                                        </span>
                                        <button type="button" onclick="openCourseGroupModal('${g.id}')" class="text-slate-400 hover:text-violet-700 text-xs font-bold px-1 py-0.2 rounded hover:bg-black/5" title="グループ設定を編集">✏️</button>
                                    </div>
                                </div>
                                <div class="space-y-1 pt-0.5">
                                    ${groupCourses.length > 0 ? groupCourses.map(crs => renderDraggableCourseChip(crs, assignedMap, true)).join('') : `
                                        <div class="text-[11px] text-emerald-700 font-bold py-0.5 text-center">必要枠充足済み</div>
                                    `}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    } else {
        htmlList += `
            <div class="p-2 border border-dashed border-violet-200 bg-violet-50/30 rounded-xl flex items-center justify-between gap-1.5 text-xs text-violet-700">
                <span class="text-[11px] font-medium">コース選択グループ枠なし</span>
                <button type="button" onclick="openCourseGroupModal()" class="px-2 py-0.5 bg-violet-600 hover:bg-violet-700 text-white rounded font-bold text-[10px] transition shrink-0">
                    ＋ 追加
                </button>
            </div>
        `;
    }

    // 2. 単独必須コース一覧
    const allSingleRequiredList = dateCourses.filter(c => c.isRequired !== false && !allGroupCourseIds.has(c.id));
    const displaySingleRequired = courseFilterMode === 'unassigned'
        ? unassignedSingleRequiredList
        : allSingleRequiredList;

    htmlList += `
        <div class="space-y-1 pt-1">
            <div class="flex items-center justify-between text-xs font-bold text-amber-900">
                <span class="flex items-center gap-1">
                    <span>📋</span>
                    <span>通常コース (${displaySingleRequired.length}件)</span>
                </span>
                <span class="text-[10px] font-bold ${unassignedSingleRequiredList.length > 0 ? 'text-rose-600' : 'text-emerald-600'}">
                    未配車: ${unassignedSingleRequiredList.length}
                </span>
            </div>
            ${displaySingleRequired.length > 0 ? `
                <div class="space-y-1">
                    ${displaySingleRequired.map(crs => renderDraggableCourseChip(crs, assignedMap, false)).join('')}
                </div>
            ` : `
                <div class="text-center text-xs text-slate-400 py-3 bg-slate-50 rounded-lg border border-slate-200 font-bold">
                    ${courseFilterMode === 'unassigned' ? '未配車の通常コースはありません' : '登録された通常コースはありません'}
                </div>
            `}
        </div>
    `;

    // 3. 任意コース一覧
    const allOptionalList = dateCourses.filter(c => c.isRequired === false && !allGroupCourseIds.has(c.id));
    const displayOptional = courseFilterMode === 'unassigned'
        ? unassignedOptionalList
        : allOptionalList;

    if (allOptionalList.length > 0) {
        htmlList += `
            <div class="space-y-1 pt-1">
                <div class="text-xs font-bold text-slate-500 flex items-center justify-between">
                    <span class="flex items-center gap-1">
                        <span>📦</span>
                        <span>任意便 (${displayOptional.length}件)</span>
                    </span>
                    <span class="text-[10px] text-slate-500">未配車: ${unassignedOptionalList.length}</span>
                </div>
                ${displayOptional.length > 0 ? `
                    <div class="space-y-1">
                        ${displayOptional.map(crs => renderDraggableCourseChip(crs, assignedMap, false)).join('')}
                    </div>
                ` : `
                    <div class="text-center text-[11px] text-slate-400 py-2 bg-slate-50 rounded-lg border border-slate-200">
                        未配車の任意便はありません
                    </div>
                `}
            </div>
        `;
    }

    htmlList += `</div>`;
    unassignedContainer.innerHTML = htmlList;
}

window.renderUnassignedCoursesPalette = renderCoursePalette;

function renderCourseAssignmentTab() {
    const targetDateInput = document.getElementById('assignment-target-date');
    const dayBadge = document.getElementById('assignment-day-badge');
    const tableHead = document.getElementById('course-assignment-table-head');
    const tableBody = document.getElementById('course-assignment-table-body');

    if (!tableBody) return;

    if (targetDateInput) {
        targetDateInput.value = state.selectedAssignmentDate;
    }

    const dateObj = parseAssignmentDate(state.selectedAssignmentDate);
    const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
    const dayOfWeek = dayNames[dateObj.getDay()] || '';
    if (dayBadge) {
        const monthNum = dateObj.getMonth() + 1;
        const dayNum = dateObj.getDate();
        dayBadge.innerText = `${monthNum}/${dayNum} (${dayOfWeek})`;
        if (dateObj.getDay() === 0) {
            dayBadge.className = "px-2.5 py-1 rounded-lg text-xs font-black bg-rose-50 text-rose-700 border border-rose-200";
        } else if (dateObj.getDay() === 6) {
            dayBadge.className = "px-2.5 py-1 rounded-lg text-xs font-black bg-sky-50 text-sky-700 border border-sky-200";
        } else {
            dayBadge.className = "px-2.5 py-1 rounded-lg text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200";
        }
    }

    const todayEvent = state.dailyEvents?.[state.selectedAssignmentDate] || '';
    const dayEventBadge = document.getElementById('assignment-day-event-badge');
    if (dayEventBadge) {
        if (todayEvent) {
            dayEventBadge.innerHTML = `<span class="text-[10px]">📌</span><span>${todayEvent}</span>`;
            dayEventBadge.className = "px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 flex items-center gap-1 shadow-2xs";
            dayEventBadge.title = `特別イベント: ${todayEvent}`;
        } else {
            dayEventBadge.className = "hidden";
        }
    }

    const activeMembers = getActiveMembersForCurrentMonth();

    // 日付別の人数の余り・不足（タブ1、タブ2と同じ計算）
    const getSurplusShortageForDate = (dateStr) => {
        const required = state.dailyRequired?.[dateStr] ?? 31;
        let holidayCount = 0;
        activeMembers.forEach(m => {
            const cell = getCellData(`${m.id}_${dateStr}`);
            if (isHolidayValue(cell.shiftId)) holidayCount++;
        });

        const availableCount = activeMembers.length - holidayCount;
        const diff = availableCount - required;

        let badgeClass = "bg-emerald-100 text-emerald-800 border-emerald-300";
        let badgeText = "±0";
        if (diff < 0) {
            badgeClass = "bg-rose-100 text-rose-800 border-rose-300";
            badgeText = `${Math.abs(diff)}不足`;
        } else if (diff > 0) {
            badgeClass = "bg-sky-100 text-sky-800 border-sky-300";
            badgeText = `+${diff}余り`;
        }

        return {
            required,
            availableCount,
            diff,
            badgeClass,
            badgeText
        };
    };

    const dayDiffBadge = document.getElementById('assignment-day-diff-badge');
    if (dayDiffBadge) {
        const todaySurplus = getSurplusShortageForDate(state.selectedAssignmentDate);
        dayDiffBadge.innerText = todaySurplus.badgeText;
        dayDiffBadge.className = `px-2.5 py-1 rounded-lg text-xs font-black border shadow-2xs ${todaySurplus.badgeClass}`;
        dayDiffBadge.title = `出勤可能: ${todaySurplus.availableCount}名 / 目標必要: ${todaySurplus.required}名`;
    }

    // 上部ツールバー（シフト絞り込み・スタッフ属性絞り込み）の更新
    renderAssignmentFilterToolbar();

    // 右側コースパレットの描画
    renderCoursePalette();

    const days = getMonthDays();

    // 日付別進捗（未割当人数）の計算関数
    const getProgressForDate = (dateStr) => {
        const workingMembers = activeMembers.filter(m => {
            const cell = getCellData(`${m.id}_${dateStr}`);
            return !isHolidayValue(cell.shiftId);
        });
        if (workingMembers.length === 0) {
            return { workingCount: 0, remainingCount: 0, fullyAssignedCount: 0 };
        }
        let fullyAssignedCount = 0;
        workingMembers.forEach(m => {
            const ca = getCourseAssignment(m.id, dateStr);
            if (!ca) return;
            if (!ca.isSplit) {
                if (ca.courseId) fullyAssignedCount++;
            } else {
                if (ca.firstHalf?.courseId && ca.secondHalf?.courseId) fullyAssignedCount++;
            }
        });
        return {
            workingCount: workingMembers.length,
            remainingCount: workingMembers.length - fullyAssignedCount,
            fullyAssignedCount
        };
    };

    // 1. ヘッダー行の生成（全日に「余り/不足」および「あと何人」バッジ表示）
    if (tableHead) {
        let theadHtml = `
            <tr class="border-b border-slate-200 text-slate-700 bg-slate-50 sticky top-0 z-20">
                <th class="p-3 font-extrabold sticky-col-left z-30 bg-slate-100 border-r border-slate-200 w-36 min-w-[140px] text-xs shadow-2xs">
                    担当スタッフ
                </th>
        `;

        days.forEach(d => {
            const isSelected = d.dateStr === state.selectedAssignmentDate;
            const [ev1, ev2] = getDailyEventLines(d.dateStr);
            const eventSummary = [ev1, ev2].filter(Boolean).join(' / ');
            const eventTag = eventSummary
                ? `<span class="max-w-[140px] truncate px-1 py-0.2 rounded text-[8px] font-black bg-amber-100 text-amber-900 border border-amber-300 block text-center leading-tight mb-0.5 shadow-2xs" title="特別イベント: ${eventSummary}">📌${eventSummary}</span>`
                : '';

            const progress = getProgressForDate(d.dateStr);
            const surplusInfo = getSurplusShortageForDate(d.dateStr);

            if (isSelected) {
                let badgeHtml = '';
                if (progress.workingCount === 0) {
                    badgeHtml = `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">出勤なし</span>`;
                } else if (progress.remainingCount === 0) {
                    badgeHtml = `<span class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                        <span>✅ 全員割当済</span>
                        <span class="text-[9px] text-emerald-600 font-bold">(${progress.workingCount}人)</span>
                    </span>`;
                } else {
                    badgeHtml = `<span class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs" title="出勤${progress.workingCount}人中、${progress.fullyAssignedCount}人割当済">
                        <span>あと<strong>${progress.remainingCount}人</strong></span>
                        <span class="text-[9px] text-rose-600 font-bold">(${progress.fullyAssignedCount}/${progress.workingCount})</span>
                    </span>`;
                }

                let dayColor = "text-indigo-950";
                if (d.isSunday) dayColor = "text-rose-600";
                else if (d.isSaturday) dayColor = "text-sky-600";

                theadHtml += `
                    <th id="th-day-${d.dateStr}" class="p-2 bg-indigo-100/90 text-slate-800 border-x-2 border-indigo-400 w-[350px] min-w-[350px] max-w-[350px] align-top shadow-2xs">
                        <div class="flex items-center justify-between gap-1 mb-1.5">
                            <span class="px-1.5 py-0.5 border rounded text-[10px] font-black ${surplusInfo.badgeClass} shadow-2xs" title="出勤可能: ${surplusInfo.availableCount}名 / 目標必要: ${surplusInfo.required}名">
                                ${surplusInfo.badgeText}
                            </span>
                            ${badgeHtml}
                        </div>
                        <div class="flex items-center justify-between gap-1 mb-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="text-xs font-black ${dayColor}">${d.day}日 (${d.dayOfWeek})</span>
                                ${eventTag}
                            </div>
                            <div class="text-[10px] text-indigo-700 font-extrabold bg-white/80 py-0.5 px-2 rounded border border-indigo-200 text-center shadow-2xs">
                                ⚡ 割当編集中
                            </div>
                        </div>
                    </th>
                `;
            } else {
                let dayColor = "text-slate-700";
                if (d.isSunday) dayColor = "text-rose-600 font-black";
                else if (d.isSaturday) dayColor = "text-sky-600 font-black";

                let miniProgressBadge = '';
                if (progress.workingCount === 0) {
                    miniProgressBadge = `<span class="text-[9px] text-slate-300 font-bold block leading-tight">-</span>`;
                } else if (progress.remainingCount === 0) {
                    miniProgressBadge = `<span class="px-1 py-0.2 rounded text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs leading-tight inline-block">✅済</span>`;
                } else {
                    miniProgressBadge = `<span class="px-1 py-0.2 rounded text-[9px] font-black bg-rose-100 text-rose-700 border border-rose-300 shadow-2xs leading-tight inline-block">あと${progress.remainingCount}人</span>`;
                }

                theadHtml += `
                    <th id="th-day-${d.dateStr}" class="p-1 text-center cursor-pointer hover:bg-indigo-50/60 transition border-r border-slate-200 w-[62px] min-w-[62px] max-w-[62px] align-top"
                        onclick="onAssignmentDateChange('${d.dateStr}')"
                        title="${d.dateStr} (${d.dayOfWeek})${eventSummary ? ' ' + eventSummary : ''} (${surplusInfo.badgeText} [出勤可能${surplusInfo.availableCount}名/必要${surplusInfo.required}名]) [クリックしてこの日を開く]">
                        <div class="mb-1">
                            <span class="px-1 py-0.5 border rounded text-[9px] font-black ${surplusInfo.badgeClass} inline-block leading-tight shadow-2xs">
                                ${surplusInfo.badgeText}
                            </span>
                        </div>
                        ${eventTag}
                        <div class="text-xs font-black ${dayColor} leading-tight">${d.day}</div>
                        <div class="text-[10px] font-bold ${d.isSunday ? 'text-rose-600' : (d.isSaturday ? 'text-sky-600' : 'text-slate-400')} leading-tight">(${d.dayOfWeek})</div>
                        <div class="mt-1">
                            ${miniProgressBadge}
                        </div>
                    </th>
                `;
            }
        });
        theadHtml += `</tr>`;
        tableHead.innerHTML = theadHtml;
    }

    // 2. スタッフ一覧のフィルタリング（基本属性 ＆ 当日シフト）
    const displayMembers = activeMembers.filter(m => {
        // 基本属性フィルタ（1t等）
        if (state.activeAssignmentStaffFilter) {
            if (!m.attributes || !m.attributes.includes(state.activeAssignmentStaffFilter)) {
                return false;
            }
        }
        // 当日シフトフィルタ（通し・単独・出勤等）
        if (state.activeAssignmentShiftFilter) {
            const cell = getCellData(`${m.id}_${state.selectedAssignmentDate}`);
            if (state.activeAssignmentShiftFilter === 'working') {
                if (isHolidayValue(cell.shiftId)) return false;
            } else {
                if (cell.shiftId !== state.activeAssignmentShiftFilter) return false;
            }
        }
        return true;
    });

    if (displayMembers.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="${days.length + 1}" class="p-8 text-center text-slate-400 font-bold bg-slate-50">
                    選択された条件に該当するスタッフがいません。<br>
                    <button onclick="clearAllAssignmentFilters()" class="mt-2 text-xs text-indigo-600 underline font-bold">絞り込みをすべて解除</button>
                </td>
            </tr>
        `;
        return;
    }

    // 3. テーブルボディ行の生成
    let tbodyHtml = '';
    displayMembers.forEach(member => {
        const memberBadges = getMemberBadgesHTML(member);
        const isOverRestraint = typeof isMemberOverRestraintLimit === 'function' && isMemberOverRestraintLimit(member.id);
        tbodyHtml += `
            <tr class="border-b border-slate-200 hover:bg-slate-50 transition">
                <td class="px-2.5 py-1.5 font-bold sticky-col-left shadow-2xs border-r border-slate-200 ${isOverRestraint ? 'member-over-restraint-cell' : 'text-slate-800 bg-white'}">
                    <div class="flex flex-col cursor-pointer" onclick="openMemberEditModal('${member.id}')" title="クリックして属性・NGコースを編集">
                        <div class="flex items-center gap-1 min-w-0">
                            <span class="truncate text-xs sm:text-sm hover:text-indigo-600 font-extrabold leading-tight ${isOverRestraint ? 'text-rose-700' : ''}">${member.name}</span>
                        </div>
                        <div class="flex items-center gap-1 mt-0.5 overflow-hidden">
                            ${memberBadges || '<span class="text-[9px] text-slate-300 font-normal">属性なし</span>'}
                        </div>
                    </div>
                </td>
        `;

        days.forEach(d => {
            const isSelected = d.dateStr === state.selectedAssignmentDate;
            if (isSelected) {
                tbodyHtml += `
                    <td class="p-1 bg-indigo-50/50 border-x-2 border-indigo-300 align-middle">
                        ${renderExpandedCell(member, d)}
                    </td>
                `;
            } else {
                tbodyHtml += `
                    <td class="p-0 border-r border-slate-200 align-middle">
                        ${renderCollapsedCell(member.id, d)}
                    </td>
                `;
            }
        });

        tbodyHtml += `</tr>`;
    });

    tableBody.innerHTML = tbodyHtml;

    // 4. 展開列への自動スムーズスクロール
    requestAnimationFrame(() => {
        const targetTh = document.getElementById(`th-day-${state.selectedAssignmentDate}`);
        const container = document.getElementById('assignment-table-container');
        if (targetTh && container) {
            const thLeft = targetTh.offsetLeft;
            const thWidth = targetTh.offsetWidth;
            const containerWidth = container.offsetWidth;
            const targetScrollLeft = thLeft - (containerWidth / 2) + (thWidth / 2);
            container.scrollTo({
                left: Math.max(0, targetScrollLeft),
                behavior: 'smooth'
            });
        }
    });
}

function updateCourseAssignment(memberId, fieldPath, value) {
    const key = `${state.selectedAssignmentDate}_${memberId}`;
    const current = getCourseAssignment(memberId, state.selectedAssignmentDate);

    if (fieldPath === 'isSplit' && isAnyCourseLocked(current)) {
        if (typeof showMessageModal === 'function') {
            showMessageModal("🔒 ロック中のため終日/分割を切り替えできません。右側の「🔒 ロック / 解錠」をドロップして解除してください。");
        }
        renderAll();
        return;
    }
    if ((fieldPath === 'courseId' || fieldPath === 'isTrainee') && current.isLocked) {
        renderAll();
        return;
    }
    if ((fieldPath === 'firstHalf.courseId' || fieldPath === 'firstHalf.isTrainee') && current.firstHalf?.isLocked) {
        renderAll();
        return;
    }
    if ((fieldPath === 'secondHalf.courseId' || fieldPath === 'secondHalf.isTrainee') && current.secondHalf?.isLocked) {
        renderAll();
        return;
    }

    if (fieldPath === 'isSplit') {
        current.isSplit = value;
        if (value === true) {
            state.activeFocusedMemberId = memberId;
        }
    } else if (fieldPath === 'courseId') {
        current.courseId = value;
    } else if (fieldPath === 'isTrainee') {
        current.isTrainee = value;
    } else if (fieldPath === 'firstHalf.courseId') {
        current.firstHalf.courseId = value;
    } else if (fieldPath === 'firstHalf.isTrainee') {
        current.firstHalf.isTrainee = value;
    } else if (fieldPath === 'secondHalf.courseId') {
        current.secondHalf.courseId = value;
    } else if (fieldPath === 'secondHalf.isTrainee') {
        current.secondHalf.isTrainee = value;
    }

    state.courseAssignments[key] = current;
    saveData();
    renderAll();
    syncSingleCourseAssignmentToCloud(key, current);
}

function clearCourseAssignment(memberId) {
    const key = `${state.selectedAssignmentDate}_${memberId}`;
    const current = getCourseAssignment(memberId, state.selectedAssignmentDate);
    if (isAnyCourseLocked(current)) {
        if (typeof showMessageModal === 'function') {
            showMessageModal("🔒 ロック中のコースが含まれているためクリアできません。右側の「🔒 ロック / 解錠」をドロップして解除してください。");
        }
        return;
    }
    delete state.courseAssignments[key];
    saveData();
    renderAll();
    syncSingleCourseAssignmentToCloud(key, null);
}
