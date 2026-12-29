// js/tab5_history.js
// タブ5: コース乗務履歴・適性管理（ブランク日数マトリクス、スプレッドシート取込、可否トグル、印刷）

let tab5IsLocked = true;

function toggleTab5Lock() {
    tab5IsLocked = !tab5IsLocked;
    renderCourseHistoryTab();
}

function lockTab5() {
    tab5IsLocked = true;
}

function updateTab5LockUI() {
    const lockBtn = document.getElementById('tab5-lock-btn');
    if (lockBtn) {
        if (tab5IsLocked) {
            lockBtn.className = "px-3 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1.5 shadow-xs shrink-0 bg-amber-100 text-amber-900 border-amber-400 hover:bg-amber-200";
            lockBtn.innerHTML = '<span>🔒</span><span>ロック中（解除する）</span>';
        } else {
            lockBtn.className = "px-3 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1.5 shadow-xs shrink-0 bg-emerald-100 text-emerald-900 border-emerald-400 hover:bg-emerald-200";
            lockBtn.innerHTML = '<span>🔓</span><span>編集可能（ロックする）</span>';
        }
    }

    const disableIds = [
        'history-alert-days-input',
        'history-alert-color-input',
        'history-recent-days-input',
        'history-recent-color-input',
        'history-print-row-height-input',
        'tab5-import-btn'
    ];
    disableIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.disabled = tab5IsLocked;
            el.classList.toggle('opacity-50', tab5IsLocked);
            el.classList.toggle('cursor-not-allowed', tab5IsLocked);
        }
    });
}

function renderCourseHistoryTab() {
    updateTab5LockUI();
    const container = document.getElementById('course-history-table-container');
    if (!container) return;

    const targetDateInput = document.getElementById('history-target-date-input');
    const baseDateInput = document.getElementById('history-base-date-input');
    const alertDaysInput = document.getElementById('history-alert-days-input');
    const alertColorInput = document.getElementById('history-alert-color-input');
    const recentDaysInput = document.getElementById('history-recent-days-input');
    const recentColorInput = document.getElementById('history-recent-color-input');
    const printRowHeightInput = document.getElementById('history-print-row-height-input');
    const searchInput = document.getElementById('history-search-input');

    const baseDateStr = state.courseHistoryBase?.baseDate || '2026-10-15';
    const targetDateStr = state.courseHistoryTargetDate || state.selectedAssignmentDate || baseDateStr;
    const alertDays = state.courseHistoryAlertDays !== undefined ? Number(state.courseHistoryAlertDays) : 20;
    const alertColor = state.courseHistoryAlertColor || '#fef08a';
    const recentDays = state.courseHistoryRecentDays !== undefined ? Number(state.courseHistoryRecentDays) : 7;
    const recentColor = state.courseHistoryRecentColor || '#f97316';
    const printRowHeight = (state.courseHistoryPrintRowHeight !== undefined && state.courseHistoryPrintRowHeight !== null) ? Number(state.courseHistoryPrintRowHeight) : 5.0;
    const searchKeyword = searchInput ? searchInput.value.trim().toLowerCase() : '';

    if (targetDateInput && targetDateInput.value !== targetDateStr) {
        targetDateInput.value = targetDateStr;
    }
    if (baseDateInput && baseDateInput.value !== baseDateStr) {
        baseDateInput.value = baseDateStr;
    }
    if (alertDaysInput && Number(alertDaysInput.value) !== alertDays) {
        alertDaysInput.value = alertDays;
    }
    if (alertColorInput && alertColorInput.value !== alertColor) {
        alertColorInput.value = alertColor;
    }
    if (recentDaysInput && Number(recentDaysInput.value) !== recentDays) {
        recentDaysInput.value = recentDays;
    }
    if (recentColorInput && recentColorInput.value !== recentColor) {
        recentColorInput.value = recentColor;
    }
    if (printRowHeightInput && Number(printRowHeightInput.value) !== printRowHeight) {
        printRowHeightInput.value = printRowHeight.toFixed(1);
    }

    // コース一覧（対象日のバージョンから取得・任意区分を除外、順番通り）
    const versionCourses = typeof getCoursesForDate === 'function' ? getCoursesForDate(targetDateStr) : state.courses;
    const sortedCourses = [...versionCourses]
        .filter(c => c.isRequired !== false)
        .sort((a, b) => (a.order || 0) - (b.order || 0));

    // スタッフ絞り込み（同乗・待機区分および表示中年月で未在籍は非表示・集計外）
    const targetMembers = (state.members || []).filter(m => {
        if (!isMemberActiveInMonth(m)) return false;
        const role = getMemberRole(m);
        return role !== 'training_only' && role !== 'standby';
    });
    let displayMembers = targetMembers;
    if (searchKeyword) {
        displayMembers = targetMembers.filter(m => (m.name || '').toLowerCase().includes(searchKeyword));
    }

    // コース別・メンバー別の走行不可数集計（裏ID基準・表示対象スタッフ・必須コースが対象）
    const courseNgCounts = {};
    const coursePartialNgCounts = {};
    sortedCourses.forEach(crs => {
        let fullNg = 0;
        let partialNg = 0;
        targetMembers.forEach(m => {
            const st = getMemberCourseNGStatus(m, crs, targetDateStr);
            if (st.mode === 'both_ng') fullNg++;
            else if (st.mode === 'first_ng' || st.mode === 'second_ng') partialNg++;
        });
        courseNgCounts[crs.id] = fullNg + partialNg;
        coursePartialNgCounts[crs.id] = partialNg;
    });

    const hasSplitCourse = sortedCourses.some(c => getCourseRouteIds(c, targetDateStr).length >= 2);
    const activeVer = typeof getCourseVersionForDate === 'function' ? getCourseVersionForDate(targetDateStr) : null;
    const showVersionBadge = activeVer && (state.courseVersions || []).length > 1;

    let legendBarHtml = '';
    if (hasSplitCourse || showVersionBadge) {
        legendBarHtml = `
            <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] print:hidden">
                <div class="flex items-center gap-2 flex-wrap">
                    ${showVersionBadge ? `<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-200 font-black">📅 適用版: ${activeVer.name} (${getCourseVersionPeriodLabel(activeVer)})</span>` : ''}
                    ${hasSplitCourse ? `
                        <span class="font-bold text-slate-600">NG色分け（クリックで4段階切替）：</span>
                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-black text-slate-700" style="background-color:#cbd5e1;">✕ 両方NG</span>
                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-black text-rose-900" style="background-color:#fecdd3; border-top:2px solid #e11d48;">前✕ 朝NG・昼OK</span>
                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-black text-sky-900" style="background-color:#bae6fd; border-bottom:2px solid #0284c7;">後✕ 朝OK・昼NG</span>
                    ` : ''}
                </div>
            </div>
        `;
    }

    let html = `
        ${legendBarHtml}
        <div id="course-history-scroll-wrapper" class="force-horizontal-scroll w-full flex-1 min-h-0 overflow-auto rounded-lg border border-slate-200 print:max-h-none print:overflow-visible print:rounded-none print:border-none">
            <table class="w-full text-center border-collapse text-xs history-matrix-table shadow-xs" style="--history-row-height: ${printRowHeight.toFixed(1)}mm;">
                <thead class="sticky top-0 z-20">
                    <tr class="bg-slate-100 text-slate-700 border-b border-slate-300">
                        <th class="p-1.5 px-2 border border-slate-300 w-[88px] min-w-[88px] max-w-[88px] text-left font-extrabold sticky left-0 bg-slate-100 z-30 history-col-name"></th>
                        <th class="p-1 border border-slate-300 w-[40px] min-w-[40px] max-w-[40px] text-center font-extrabold sticky left-[88px] bg-slate-100 z-30 shadow-r history-col-ng"></th>
                        ${sortedCourses.map(crs => `
                            <th class="p-1.5 border border-slate-300 min-w-[44px] text-center font-extrabold text-slate-800 bg-slate-100" title="${crs.name}">
                                ${crs.name}
                            </th>
                        `).join('')}
                    </tr>
                    <tr class="bg-rose-50 text-rose-800 border-b-2 border-slate-300 history-ng-count-row">
                        <th class="p-1 px-2 border border-slate-300 w-[88px] min-w-[88px] max-w-[88px] text-left font-extrabold sticky left-0 bg-rose-50 z-30 history-col-name"></th>
                        <th class="p-1 border border-slate-300 w-[40px] min-w-[40px] max-w-[40px] text-center font-extrabold text-[11px] text-rose-800 sticky left-[88px] bg-rose-50 z-30 shadow-r history-col-ng" title="各コース・各スタッフの走行不可数（片方NG含む）">不可</th>
                        ${sortedCourses.map(crs => `
                            <th class="p-1 border border-slate-300 text-center font-black text-[11px] bg-rose-50 ${courseNgCounts[crs.id] > 0 ? 'text-rose-700' : 'text-slate-400'}" title="${crs.name} 走行不可: ${courseNgCounts[crs.id]}名${coursePartialNgCounts[crs.id] > 0 ? `（うち片方NG: ${coursePartialNgCounts[crs.id]}名）` : ''}">
                                ${courseNgCounts[crs.id]}
                            </th>
                        `).join('')}
                    </tr>
                </thead>
                <tbody>
    `;

    // 印刷時用の中間コース名ヘッダー行（上から4人目のリーダーの上に挿入、4人未満なら非表示）
    const midHeaderHtml = `
        <tr class="hidden print:table-row bg-slate-100 text-slate-700 font-extrabold border-y-2 border-slate-400 break-after-avoid">
            <th class="p-1 px-2 border border-slate-300 text-left font-extrabold text-slate-800 history-col-name"></th>
            <th class="p-1 border border-slate-300 text-center font-extrabold text-slate-800 history-col-ng"></th>
            ${sortedCourses.map(crs => `
                <th class="p-1 border border-slate-300 min-w-[44px] text-center font-extrabold text-slate-800" title="${crs.name}">
                    ${crs.name}
                </th>
            `).join('')}
        </tr>
    `;

    if (displayMembers.length === 0) {
        html += `
            <tr>
                <td colspan="${2 + sortedCourses.length}" class="p-8 text-center text-slate-400 font-bold">
                    表示対象のスタッフデータがありません
                </td>
            </tr>
        `;
    } else {
        let leaderCount = 0;
        let hasInsertedMidHeader = false;

        displayMembers.forEach((member) => {
            const role = getMemberRole(member);
            if (role === 'leader') {
                leaderCount++;
                if (leaderCount === 4 && !hasInsertedMidHeader) {
                    html += midHeaderHtml;
                    hasInsertedMidHeader = true;
                }
            }

            const memberNgCount = sortedCourses.filter(crs => getMemberCourseNGStatus(member, crs, targetDateStr).isNG).length;

            html += `
                <tr class="border-b border-slate-200 hover:bg-slate-50/80 transition">
                    <td class="p-1.5 px-2 border border-slate-200 w-[88px] min-w-[88px] max-w-[88px] text-left font-bold text-slate-900 whitespace-nowrap overflow-hidden text-ellipsis sticky left-0 bg-white z-10 history-col-name" title="${member.name}">
                        ${member.name}
                    </td>
                    <td class="p-1 border border-slate-200 w-[40px] min-w-[40px] max-w-[40px] text-center font-black text-xs sticky left-[88px] bg-rose-50/70 z-10 shadow-r history-col-ng ${memberNgCount > 0 ? 'text-rose-700' : 'text-slate-400'}" title="${member.name} 走行不可: ${memberNgCount}コース">
                        ${memberNgCount}
                    </td>
            `;

            sortedCourses.forEach(crs => {
                const ngStatus = getMemberCourseNGStatus(member, crs, targetDateStr);
                // includeTargetDate = true で、表示対象日時点（当日に走ったシフトも含む）の経過日数を取得
                const info = getCourseBlankDisplayInfo(member.id, crs.id, targetDateStr, true);

                // 分割コース時の詳細ツールチップ（各ルートの経過日数）
                let routeDetailStr = '';
                if (ngStatus.routeIds.length >= 2) {
                    const r1 = getRouteById(ngStatus.routeIds[0]);
                    const r2 = getRouteById(ngStatus.routeIds[1]);
                    const d1 = getRouteBlankDays(member.id, ngStatus.routeIds[0], targetDateStr, true);
                    const d2 = getRouteBlankDays(member.id, ngStatus.routeIds[1], targetDateStr, true);
                    const fmtD = (d) => (d === null || d === undefined || d >= 90) ? '-' : `${d}日ぶり`;
                    routeDetailStr = ` [${r1 ? r1.name : ngStatus.routeIds[0]}: ${ngStatus.firstNG ? 'NG' : fmtD(d1)} / ${r2 ? r2.name : ngStatus.routeIds[1]}: ${ngStatus.secondNG ? 'NG' : fmtD(d2)}]`;
                }

                let cellBg = '';
                let cellText = '';
                let cellTitle = '';

                if (ngStatus.mode === 'both_ng') {
                    // 両方NG（または単独NG）: グレー塗りつぶし
                    cellBg = 'background-color: #cbd5e1;';
                    cellText = '<span class="text-slate-600 font-black text-xs select-none">✕</span>';
                    cellTitle = `${member.name} - ${crs.name}: 走行不可${routeDetailStr}（クリックで切替）`;
                } else if (ngStatus.mode === 'first_ng') {
                    // 前半（朝）NG・後半（昼）OK
                    cellBg = 'background-color: #fecdd3; border-top: 3px solid #e11d48;';
                    cellText = `<div class="leading-tight select-none"><span class="text-rose-900 font-black text-[10px] block">前✕</span>${info.text !== '-' ? `<span class="text-[9px] font-bold text-rose-800/80 block">${info.text}</span>` : ''}</div>`;
                    cellTitle = `${member.name} - ${crs.name}: 朝(前半)NG・昼(後半)OK${routeDetailStr}（クリックで切替）`;
                } else if (ngStatus.mode === 'second_ng') {
                    // 前半（朝）OK・後半（昼）NG
                    cellBg = 'background-color: #bae6fd; border-bottom: 3px solid #0284c7;';
                    cellText = `<div class="leading-tight select-none"><span class="text-sky-900 font-black text-[10px] block">後✕</span>${info.text !== '-' ? `<span class="text-[9px] font-bold text-sky-800/80 block">${info.text}</span>` : ''}</div>`;
                    cellTitle = `${member.name} - ${crs.name}: 朝(前半)OK・昼(後半)NG${routeDetailStr}（クリックで切替）`;
                } else if (info.isAlert) {
                    // 20日以上または90日以上ブランク（薄黄色警告）
                    cellBg = `background-color: ${alertColor};`;
                    cellText = `<span class="font-black text-xs text-amber-950">${info.text}</span>`;
                    cellTitle = `${member.name} - ${crs.name}: ${info.text === '-' ? '90日以上/未経験' : info.text + '日ぶり'} [${targetDateStr}時点]${routeDetailStr}（クリックでNG切替）`;
                } else {
                    // 20日未満（通常）
                    cellText = `<span class="font-bold text-xs text-slate-700">${info.text}</span>`;
                    cellTitle = `${member.name} - ${crs.name}: ${info.text}日ぶり [${targetDateStr}時点]${routeDetailStr}（クリックでNG切替）`;
                }

                html += `
                    <td onclick="toggleCourseNG('${member.id}', '${crs.id}')"
                        class="p-1 border border-slate-300 text-center align-middle ${tab5IsLocked ? 'cursor-default' : 'cursor-pointer hover:ring-2 hover:ring-indigo-400 hover:ring-inset'} transition select-none"
                        style="${cellBg}"
                        title="${cellTitle}">
                        ${cellText}
                    </td>
                `;
            });

            html += `</tr>`;
        });
    }

    html += `
                </tbody>
            </table>
        </div>
    `;

    // スクロール位置の記憶（更新前の縦・横スクロール位置を保持）
    const prevScrollDiv = container.querySelector('#course-history-scroll-wrapper');
    const prevScrollTop = prevScrollDiv ? prevScrollDiv.scrollTop : 0;
    const prevScrollLeft = prevScrollDiv ? prevScrollDiv.scrollLeft : 0;
    const containerScrollLeft = container.scrollLeft;

    container.innerHTML = html;

    // スクロール位置の即時復元
    const newScrollDiv = container.querySelector('#course-history-scroll-wrapper');
    if (newScrollDiv) {
        newScrollDiv.scrollTop = prevScrollTop;
        newScrollDiv.scrollLeft = prevScrollLeft;
    }
    if (container) {
        container.scrollLeft = containerScrollLeft;
    }
    requestAnimationFrame(() => {
        if (newScrollDiv) {
            newScrollDiv.scrollTop = prevScrollTop;
            newScrollDiv.scrollLeft = prevScrollLeft;
        }
    });
}

// コースの走行可否（NG）をワンクリックで切替（裏ID連動：分割コースは4段階、単独コースは2段階）
function toggleCourseNG(memberId, courseId) {
    if (tab5IsLocked) return;
    const member = state.members.find(m => m.id === memberId);
    if (!member) return;

    if (!member.ngCourses) member.ngCourses = [];
    const targetDateStr = state.courseHistoryTargetDate || state.selectedAssignmentDate;
    const crs = typeof findCourseForDate === 'function' ? findCourseForDate(courseId, targetDateStr) : state.courses.find(c => c.id === courseId);
    const courseName = crs ? crs.name : courseId;
    const routeIds = getCourseRouteIds(crs || courseId, targetDateStr);

    // 初回操作時に ngRoutes が未作成なら既存の ngCourses から初期化して引き継ぐ
    if (!Array.isArray(member.ngRoutes)) {
        const initSet = new Set();
        (member.ngCourses || []).forEach(cid => {
            getCourseRouteIds(cid, targetDateStr).forEach(rid => initSet.add(rid));
        });
        member.ngRoutes = Array.from(initSet);
    }

    const setRouteNg = (rid, flag) => {
        const i = member.ngRoutes.indexOf(rid);
        if (flag && i < 0) member.ngRoutes.push(rid);
        if (!flag && i >= 0) member.ngRoutes.splice(i, 1);
    };
    const setLegacyCourseNg = (cid, flag) => {
        const i = member.ngCourses.indexOf(cid);
        if (flag && i < 0) member.ngCourses.push(cid);
        if (!flag && i >= 0) member.ngCourses.splice(i, 1);
    };

    const status = getMemberCourseNGStatus(member, crs || courseId, targetDateStr);
    let toastMsg = '';

    if (routeIds.length >= 2) {
        const [r1, r2] = routeIds;
        if (status.mode === 'ok') {
            // OK → 前NG・後OK
            setRouteNg(r1, true);
            setRouteNg(r2, false);
            setLegacyCourseNg(courseId, false);
            toastMsg = `${member.name} さんの「${courseName}」を【朝(前半)NG・昼(後半)OK】に設定しました`;
        } else if (status.mode === 'first_ng') {
            // 前NG・後OK → 前OK・後NG
            setRouteNg(r1, false);
            setRouteNg(r2, true);
            setLegacyCourseNg(courseId, false);
            toastMsg = `${member.name} さんの「${courseName}」を【朝(前半)OK・昼(後半)NG】に設定しました`;
        } else if (status.mode === 'second_ng') {
            // 前OK・後NG → 両方NG
            setRouteNg(r1, true);
            setRouteNg(r2, true);
            setLegacyCourseNg(courseId, true);
            toastMsg = `${member.name} さんの「${courseName}」を【両方 走行不可（✕）】に設定しました`;
        } else {
            // 両方NG → 両方OK
            setRouteNg(r1, false);
            setRouteNg(r2, false);
            setLegacyCourseNg(courseId, false);
            toastMsg = `${member.name} さんの「${courseName}」を【走行可能（両方OK）】に設定しました`;
        }
    } else if (routeIds.length === 1) {
        const r1 = routeIds[0];
        const nextNg = !status.isNG;
        setRouteNg(r1, nextNg);
        setLegacyCourseNg(courseId, nextNg);
        toastMsg = nextNg
            ? `${member.name} さんの「${courseName}」を【走行不可（✕）】に設定しました`
            : `${member.name} さんの「${courseName}」を【走行可能】に設定しました`;
    } else {
        const nextNg = !status.isNG;
        setLegacyCourseNg(courseId, nextNg);
        toastMsg = nextNg
            ? `${member.name} さんの「${courseName}」を【走行不可（✕）】に設定しました`
            : `${member.name} さんの「${courseName}」を【走行可能】に設定しました`;
    }

    if (toastMsg && typeof showToast === 'function') {
        showToast(toastMsg);
    }

    saveData();
    renderAll();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
}

// 表示対象日変更
function onCourseHistoryTargetDateChange(val) {
    if (!val) return;
    state.courseHistoryTargetDate = val;
    renderCourseHistoryTab();
}

// タブ3の配車日と表示対象日を同期
function syncHistoryTargetDateWithToday() {
    const d = state.selectedAssignmentDate || state.courseHistoryBase?.baseDate || `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}-01`;
    state.courseHistoryTargetDate = d;
    renderCourseHistoryTab();
}

// 基準日変更
function onCourseHistoryBaseDateChange(val) {
    if (!val) return;
    if (!state.courseHistoryBase) {
        state.courseHistoryBase = { baseDate: val, records: {} };
    } else {
        state.courseHistoryBase.baseDate = val;
    }
    saveData();
    renderAll();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
}

// 警告日数閾値変更
function onCourseHistoryAlertDaysChange(val) {
    const num = parseInt(val);
    state.courseHistoryAlertDays = isNaN(num) ? 20 : num;
    saveData();
    renderAll();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
}

// 警告色変更
function onCourseHistoryAlertColorChange(val) {
    if (!val) return;
    state.courseHistoryAlertColor = val;
    saveData();
    renderAll();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
}

// 直近乗務日数閾値変更（7日以内）
function onCourseHistoryRecentDaysChange(val) {
    const num = parseInt(val);
    state.courseHistoryRecentDays = isNaN(num) ? 7 : num;
    saveData();
    renderAll();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
}

// 直近乗務強調色変更（オレンジ）
function onCourseHistoryRecentColorChange(val) {
    if (!val) return;
    state.courseHistoryRecentColor = val;
    saveData();
    renderAll();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
}

// 印刷時の行の高さ変更（mm）
function onCourseHistoryPrintRowHeightChange(val) {
    let num = parseFloat(val);
    if (isNaN(num)) num = 5.0;
    num = Math.max(3.5, Math.min(10.0, num));
    num = Math.round(num * 10) / 10;
    state.courseHistoryPrintRowHeight = num;
    saveData();
    renderCourseHistoryTab();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
}

// スプレッドシート取り込みモーダル開閉
function openCourseHistoryImportModal() {
    if (tab5IsLocked) return;
    const textarea = document.getElementById('course-history-import-textarea');
    if (textarea) textarea.value = '';
    const baseDateInput = document.getElementById('history-base-date-input');
    if (baseDateInput) {
        baseDateInput.value = state.courseHistoryBase?.baseDate || '2026-10-15';
    }
    const modal = document.getElementById('course-history-import-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeCourseHistoryImportModal() {
    const modal = document.getElementById('course-history-import-modal');
    if (modal) modal.classList.add('hidden');
}

// スプレッドシート貼り付けデータの一括解析・保存
function saveCourseHistoryImport() {
    const textarea = document.getElementById('course-history-import-textarea');
    const text = textarea ? textarea.value.trim() : '';
    if (!text) {
        showMessageModal('貼り付けデータが空です。スプレッドシートの表をコピーして貼り付けてください。');
        return;
    }

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) {
        showMessageModal('データが不足しています。1行目にコース名ヘッダー、2行目以降にスタッフ別の経過日数が含まれる表をコピーしてください。');
        return;
    }

    // 1行目: ヘッダー解析（コースの列インデックス特定）
    const headerParts = lines[0].split('\t').map(p => p.trim());
    const courseColMap = []; // { colIdx, courseId, courseName }

    // コース検索用マップ（正規化キー: "01", "1", "01コース", etc.）
    const courseMap = new Map();
    const importCourses = typeof getCoursesForDate === 'function' ? getCoursesForDate(baseDateStr) : state.courses;
    importCourses.forEach(crs => {
        const cleanName = crs.name.replace(/コース$/, '').trim();
        courseMap.set(crs.name, crs.id);
        courseMap.set(cleanName, crs.id);
        const numOnly = cleanName.replace(/[^0-9]/g, '');
        if (numOnly) {
            courseMap.set(numOnly, crs.id);
            courseMap.set(String(parseInt(numOnly, 10)), crs.id);
            courseMap.set(String(parseInt(numOnly, 10)).padStart(2, '0'), crs.id);
        }
    });

    for (let c = 1; c < headerParts.length; c++) {
        const colHeader = headerParts[c];
        const cid = courseMap.get(colHeader) || 
                    courseMap.get(colHeader.replace(/コース$/, '').trim()) || 
                    courseMap.get(colHeader.replace(/[^0-9]/g, ''));
        if (cid) {
            courseColMap.push({ colIdx: c, courseId: cid, colHeader: colHeader });
        }
    }

    if (courseColMap.length === 0) {
        showMessageModal('1行目から該当するコース名（01コース〜31コース）を検出できませんでした。ヘッダーの列名をご確認ください。');
        return;
    }

    const baseDateInput = document.getElementById('history-base-date-input');
    const selectedBaseDate = (baseDateInput && baseDateInput.value) ? baseDateInput.value : (state.courseHistoryBase?.baseDate || '2026-10-15');
    if (!state.courseHistoryBase) {
        state.courseHistoryBase = { baseDate: selectedBaseDate, records: {} };
    } else {
        state.courseHistoryBase.baseDate = selectedBaseDate;
    }
    if (!state.courseHistoryBase.records) {
        state.courseHistoryBase.records = {};
    }

    let matchCount = 0;
    let memberMatchCount = 0;

    // 2行目以降: 各スタッフ行の解析
    for (let i = 1; i < lines.length; i++) {
        const rowParts = lines[i].split('\t').map(p => p.trim());
        if (rowParts.length === 0 || !rowParts[0]) continue;

        const rawName = rowParts[0];
        // スタッフ名照合（完全一致、または空白除去一致）
        const member = state.members.find(m => {
            if (m.name === rawName) return true;
            const normM = m.name.replace(/[\s　]/g, '');
            const normR = rawName.replace(/[\s　]/g, '');
            return normM === normR || normM.includes(normR) || normR.includes(normM);
        });

        if (!member) continue;

        memberMatchCount++;
        if (!state.courseHistoryBase.records[member.id]) {
            state.courseHistoryBase.records[member.id] = {};
        }
        if (!state.courseHistoryBase.routeRecords) {
            state.courseHistoryBase.routeRecords = {};
        }
        if (!state.courseHistoryBase.routeRecords[member.id]) {
            state.courseHistoryBase.routeRecords[member.id] = {};
        }

        courseColMap.forEach(({ colIdx, courseId }) => {
            if (colIdx < rowParts.length) {
                const valStr = rowParts[colIdx];
                if (valStr !== '' && valStr !== '-' && valStr !== 'ー') {
                    const num = parseInt(valStr.replace(/[^0-9]/g, ''), 10);
                    if (!isNaN(num)) {
                        state.courseHistoryBase.records[member.id][courseId] = num;
                        const rIds = getCourseRouteIds(courseId, baseDateStr);
                        rIds.forEach(rid => {
                            state.courseHistoryBase.routeRecords[member.id][rid] = num;
                        });
                        matchCount++;
                    }
                }
            }
        });
    }

    closeCourseHistoryImportModal();
    saveData();
    renderAll();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }

    showMessageModal(`【取り込み完了】\nスタッフ ${memberMatchCount} 名、合計 ${matchCount} 件のコース乗務経過日数を登録しました！`);
}

// 帳票印刷（横向き）
function executeHistoryPrint() {
    document.body.classList.add('printing-mode-5');

    // タブ5専用のB4横向き@pageルールを動的に注入（タブ4のB4縦と分離）
    let printStyle = document.getElementById('tab5-print-style-tag');
    if (!printStyle) {
        printStyle = document.createElement('style');
        printStyle.id = 'tab5-print-style-tag';
        printStyle.textContent = `
            @page {
                size: B4 landscape !important;
                margin: 4mm 4mm !important;
            }
        `;
        document.head.appendChild(printStyle);
    }

    setTimeout(() => {
        window.print();
    }, 50);
}

window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-mode-5');
    const printStyle = document.getElementById('tab5-print-style-tag');
    if (printStyle) {
        printStyle.remove();
    }
});

// グローバル公開
window.renderCourseHistoryTab = renderCourseHistoryTab;
window.toggleCourseNG = toggleCourseNG;
window.onCourseHistoryTargetDateChange = onCourseHistoryTargetDateChange;
window.syncHistoryTargetDateWithToday = syncHistoryTargetDateWithToday;
window.onCourseHistoryBaseDateChange = onCourseHistoryBaseDateChange;
window.onCourseHistoryAlertDaysChange = onCourseHistoryAlertDaysChange;
window.onCourseHistoryAlertColorChange = onCourseHistoryAlertColorChange;
window.onCourseHistoryRecentDaysChange = onCourseHistoryRecentDaysChange;
window.onCourseHistoryRecentColorChange = onCourseHistoryRecentColorChange;
window.onCourseHistoryPrintRowHeightChange = onCourseHistoryPrintRowHeightChange;
window.openCourseHistoryImportModal = openCourseHistoryImportModal;
window.closeCourseHistoryImportModal = closeCourseHistoryImportModal;
window.saveCourseHistoryImport = saveCourseHistoryImport;
window.executeHistoryPrint = executeHistoryPrint;
