// js/tab6_worktime.js
// 【タブ6】月間労働時間・拘束時間の予測・実績集計マトリクス（hh:mm:ss対応）

function parseTimeToSeconds(raw) {
    if (raw === null || raw === undefined) return null;
    const str = String(raw).trim();
    if (!str || str === '-' || str === 'ー' || str === '―') return null;

    // HH:MM:SS 形式 (例: 8:30:15, 176:15:30)
    const hmsMatch = str.match(/^(\d{1,4}):([0-5]?\d):([0-5]?\d)$/);
    if (hmsMatch) {
        const h = parseInt(hmsMatch[1], 10);
        const m = parseInt(hmsMatch[2], 10);
        const s = parseInt(hmsMatch[3], 10);
        return h * 3600 + m * 60 + s;
    }

    // HH:MM 形式 (例: 8:30, 08:30)
    const hmMatch = str.match(/^(\d{1,4}):([0-5]?\d)$/);
    if (hmMatch) {
        const h = parseInt(hmMatch[1], 10);
        const m = parseInt(hmMatch[2], 10);
        return h * 3600 + m * 60;
    }

    // 小数・整数時間形式 (例: 8.5 -> 8:30:00, 8 -> 8:00:00)
    const normalized = str.replace(/[ｈＨh時間]/g, '').trim();
    const num = Number(normalized);
    if (!Number.isNaN(num) && num >= 0 && num <= 999) {
        return Math.round(num * 3600);
    }

    return undefined; // 解析不可
}

function formatSecondsToHHMMSS(sec) {
    if (sec === null || sec === undefined || Number.isNaN(sec)) return 'ー';
    const rounded = Math.round(sec);
    const h = Math.floor(rounded / 3600);
    const m = Math.floor((rounded % 3600) / 60);
    const s = rounded % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getCourseAvgSeconds(courseId, dateStr = null) {
    if (!courseId) return { workSec: null, restraintSec: null };
    const crs = typeof findCourseForDate === 'function' ? findCourseForDate(courseId, dateStr) : state.courses.find(c => c.id === courseId);
    if (!crs) return { workSec: null, restraintSec: null };
    const workSec = (typeof crs.avgWorkSec === 'number' && !Number.isNaN(crs.avgWorkSec))
        ? crs.avgWorkSec
        : ((typeof crs.avgWorkMin === 'number' && !Number.isNaN(crs.avgWorkMin)) ? crs.avgWorkMin * 60 : null);
    const restraintSec = (typeof crs.avgRestraintSec === 'number' && !Number.isNaN(crs.avgRestraintSec))
        ? crs.avgRestraintSec
        : ((typeof crs.avgRestraintMin === 'number' && !Number.isNaN(crs.avgRestraintMin)) ? crs.avgRestraintMin * 60 : null);
    return { workSec, restraintSec };
}

const SPLIT_RESTRAINT_AUTO_LIMIT_SEC = 16 * 3600 + 30 * 60; // 16:30:00

function getPredictedSecondsForDay(memberId, dateStr, overrideSplitMode = null) {
    const ca = getCourseAssignment(memberId, dateStr);
    if (!ca) return { workSec: null, restraintSec: null, isSplit: false };

    if (!ca.isSplit) {
        const res = getCourseAvgSeconds(ca.courseId, dateStr);
        return { ...res, isSplit: false };
    }

    const key = `${memberId}_${dateStr}`;
    const cellEntry = state.actualWorkTimes ? state.actualWorkTimes[key] : null;
    const hasManualChoice = !!(cellEntry && cellEntry.splitChoice);
    const splitMode = overrideSplitMode || (hasManualChoice ? cellEntry.splitChoice : (state.workTimeSplitMode || 'sum'));

    const firstId = ca.firstHalf ? ca.firstHalf.courseId : '';
    const secondId = ca.secondHalf ? ca.secondHalf.courseId : '';
    const first = getCourseAvgSeconds(firstId, dateStr);
    const second = getCourseAvgSeconds(secondId, dateStr);

    if (splitMode === 'first') return { ...first, isSplit: true, splitMode, firstId, secondId, autoSelected: false };
    if (splitMode === 'second') return { ...second, isSplit: true, splitMode, firstId, secondId, autoSelected: false };

    // sum: 前後半合計（どちらか片方のみ設定されている場合はその値を使用）
    const sumOpt = (a, b) => {
        if (a === null && b === null) return null;
        return (a || 0) + (b || 0);
    };
    const sumWorkSec = sumOpt(first.workSec, second.workSec);
    const sumRestraintSec = sumOpt(first.restraintSec, second.restraintSec);

    // 手動指定・明示オーバーライドがない場合、合計予測拘束時間が16:30:00を超えたら前半／後半のうち多い方を自動選択
    if (!overrideSplitMode && !hasManualChoice && sumRestraintSec !== null && sumRestraintSec > SPLIT_RESTRAINT_AUTO_LIMIT_SEC) {
        const firstScore = first.restraintSec !== null ? first.restraintSec : (first.workSec !== null ? first.workSec : -1);
        const secondScore = second.restraintSec !== null ? second.restraintSec : (second.workSec !== null ? second.workSec : -1);
        if (secondScore > firstScore) {
            return { ...second, isSplit: true, splitMode: 'second', firstId, secondId, autoSelected: true };
        }
        return { ...first, isSplit: true, splitMode: 'first', firstId, secondId, autoSelected: true };
    }

    return {
        workSec: sumWorkSec,
        restraintSec: sumRestraintSec,
        isSplit: true,
        splitMode: 'sum',
        firstId,
        secondId,
        autoSelected: false
    };
}

const RESTRAINT_LIMIT_SECONDS = 284 * 3600; // 284:00:00

function getMemberMonthlyForecastSummary(memberId, days) {
    let totalHolidays = 0;
    let workSampleSum = 0;
    let workSampleCount = 0;
    let restraintSampleSum = 0;
    let restraintSampleCount = 0;
    let actualDayCount = 0;
    let predDayCount = 0;

    days.forEach(d => {
        const key = `${memberId}_${d.dateStr}`;
        const shiftCell = getCellData(key);
        const isHoliday = isHolidayValue(shiftCell.shiftId);
        if (isHoliday) totalHolidays++;

        const actual = state.actualWorkTimes ? state.actualWorkTimes[key] : null;
        const actualWorkSec = actual
            ? (typeof actual.workSec === 'number' ? actual.workSec : (typeof actual.workMin === 'number' ? actual.workMin * 60 : null))
            : null;
        const actualRestraintSec = actual
            ? (typeof actual.restraintSec === 'number' ? actual.restraintSec : (typeof actual.restraintMin === 'number' ? actual.restraintMin * 60 : null))
            : null;
        const hasActualWork = actualWorkSec !== null;
        const hasActualRestraint = actualRestraintSec !== null;

        const pred = getPredictedSecondsForDay(memberId, d.dateStr);
        const effWork = hasActualWork ? actualWorkSec : pred.workSec;
        const effRestraint = hasActualRestraint ? actualRestraintSec : pred.restraintSec;

        if (!isHoliday || hasActualWork || hasActualRestraint) {
            if (effWork !== null) {
                workSampleSum += effWork;
                workSampleCount++;
            }
            if (effRestraint !== null) {
                restraintSampleSum += effRestraint;
                restraintSampleCount++;
            }
            if (hasActualWork || hasActualRestraint) {
                actualDayCount++;
            } else if (pred.workSec !== null || pred.restraintSec !== null) {
                predDayCount++;
            }
        }
    });

    const workDays = days.length - totalHolidays;
    const avgWorkSec = workSampleCount > 0 ? Math.round(workSampleSum / workSampleCount) : null;
    const avgRestraintSec = restraintSampleCount > 0 ? Math.round(restraintSampleSum / restraintSampleCount) : null;
    const forecastWorkSec = avgWorkSec !== null ? avgWorkSec * workDays : null;
    const forecastRestraintSec = avgRestraintSec !== null ? avgRestraintSec * workDays : null;
    const isOverRestraint = forecastRestraintSec !== null && forecastRestraintSec > RESTRAINT_LIMIT_SECONDS;

    return {
        workDays,
        holidayDays: totalHolidays,
        avgWorkSec,
        avgRestraintSec,
        forecastWorkSec,
        forecastRestraintSec,
        actualDayCount,
        predDayCount,
        isOverRestraint
    };
}

function isMemberOverRestraintLimit(memberId) {
    const days = getMonthDays();
    return getMemberMonthlyForecastSummary(memberId, days).isOverRestraint;
}

function setWorkTimeSplitMode(mode) {
    state.workTimeSplitMode = ['sum', 'first', 'second'].includes(mode) ? mode : 'sum';
    saveData();
    renderWorkTimeTab();
}

function renderWorkTimeTab() {
    const mobileView = document.getElementById('mobile-labor-view');
    if (mobileView && !mobileView.classList.contains('hidden')) {
        renderMobileLaborView();
    }
    if (workTimeViewMode === 'summary') {
        renderWorkTimeSummaryPage();
        return;
    }
    if (workTimeViewMode === 'compat') {
        renderWorkTimeCompatPage();
        return;
    }
    const container = document.getElementById('worktime-table-container');
    if (!container) return;

    const splitSelect = document.getElementById('worktime-split-mode-select');
    if (splitSelect) {
        splitSelect.value = state.workTimeSplitMode || 'sum';
    }

    const prevScroll = container.querySelector('#worktime-scroll-wrapper');
    const prevScrollTop = prevScroll ? prevScroll.scrollTop : 0;
    const prevScrollLeft = prevScroll ? prevScroll.scrollLeft : 0;

    const days = getMonthDays();
    const searchInput = document.getElementById('worktime-search-input');
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();

    const displayMembers = getActiveMembersForCurrentMonth().filter(m => {
        if (!query) return true;
        return (m.name || '').toLowerCase().includes(query);
    });

    let html = `
        <div id="worktime-scroll-wrapper" class="force-horizontal-scroll w-full flex-1 min-h-0 overflow-auto rounded-lg border border-slate-200">
            <table class="min-w-[2100px] w-full text-center border-separate border-spacing-0 text-xs">
                <thead>
                    <tr class="bg-slate-100 text-slate-700 border-b border-slate-300">
                        <th class="p-2 border-r border-b border-slate-300 min-w-[155px] w-[155px] sticky-col-corner font-bold align-middle text-left">
                            <div>メンバー (${displayMembers.length}名)</div>
                            <div class="text-[9px] text-slate-500 font-normal mt-0.5">上段: 労働 / 下段: 拘束</div>
                        </th>
    `;

    days.forEach(d => {
        let headerBg = "bg-slate-100";
        let dayBadgeStyle = "bg-slate-200 text-slate-800";
        if (d.isSunday) {
            headerBg = "bg-rose-100";
            dayBadgeStyle = "bg-rose-200 text-rose-900 font-extrabold";
        } else if (d.isSaturday) {
            headerBg = "bg-sky-100";
            dayBadgeStyle = "bg-sky-200 text-sky-900 font-extrabold";
        }
        html += `
            <th class="p-1 border-r border-b border-slate-300 min-w-[74px] sticky-col-header font-bold align-middle ${headerBg}">
                <div class="font-black text-xs py-0.5 rounded-md ${dayBadgeStyle}">
                    ${d.day} <span class="text-[10px] font-bold">(${d.dayOfWeek})</span>
                </div>
            </th>
        `;
    });

    html += `
                        <th class="p-2 border-l border-b border-slate-300 min-w-[175px] w-[175px] text-center font-bold sticky-col-corner-right align-middle">
                            <div>月間予測集計</div>
                            <div class="text-[9px] text-slate-500 font-normal">(実績+予測)平均 × 勤務日数</div>
                        </th>
                    </tr>
                </thead>
                <tbody>
    `;

    if (displayMembers.length === 0) {
        html += `
            <tr>
                <td colspan="${days.length + 2}" class="p-8 text-center text-slate-400 font-bold bg-slate-50">
                    該当するスタッフがいません。
                </td>
            </tr>
        `;
    } else {
        displayMembers.forEach(m => {
            let cellsHtml = '';

            days.forEach(d => {
                const key = `${m.id}_${d.dateStr}`;
                const shiftCell = getCellData(key);
                const isHoliday = isHolidayValue(shiftCell.shiftId);

                const actual = state.actualWorkTimes ? state.actualWorkTimes[key] : null;
                const actualWorkSec = actual
                    ? (typeof actual.workSec === 'number' ? actual.workSec : (typeof actual.workMin === 'number' ? actual.workMin * 60 : null))
                    : null;
                const actualRestraintSec = actual
                    ? (typeof actual.restraintSec === 'number' ? actual.restraintSec : (typeof actual.restraintMin === 'number' ? actual.restraintMin * 60 : null))
                    : null;
                const hasActualWork = actualWorkSec !== null;
                const hasActualRestraint = actualRestraintSec !== null;

                const pred = getPredictedSecondsForDay(m.id, d.dateStr);
                const effWork = hasActualWork ? actualWorkSec : pred.workSec;
                const effRestraint = hasActualRestraint ? actualRestraintSec : pred.restraintSec;

                if (isHoliday && !hasActualWork && !hasActualRestraint) {
                    const hType = getHolidayType(shiftCell.shiftId);
                    const shortName = hType ? hType.shortName : shiftCell.shiftId;
                    const color = hType ? hType.color : '#f43f5e';
                    cellsHtml += `
                        <td onclick="openWorkTimeCellModal('${m.id}', '${d.dateStr}')" class="p-1 border-r border-b border-slate-300 cursor-pointer hover:opacity-80 text-[11px] font-extrabold" style="background-color: ${color}15; color: ${color};" title="クリックして実績時間を入力">
                            ${shortName}
                        </td>
                    `;
                    return;
                }

                const isSplitHighlight = pred.isSplit && !hasActualWork && !hasActualRestraint;
                let bgClass = "bg-white hover:bg-slate-50";
                if (d.isSunday) bgClass = "bg-rose-50/30 hover:bg-rose-50/60";
                if (d.isSaturday) bgClass = "bg-sky-50/30 hover:bg-sky-50/60";
                if (hasActualWork || hasActualRestraint) {
                    bgClass = "bg-emerald-50/60 hover:bg-emerald-100/70";
                } else if (isSplitHighlight) {
                    bgClass = "bg-violet-50/90 hover:bg-violet-100/90 ring-1 ring-inset ring-violet-400";
                }

                const splitModeLabelMap = { sum: '合', first: '前', second: '後' };
                const splitBadge = isSplitHighlight
                    ? `<div class="flex justify-end leading-none mb-0.5"><span class="px-1 py-0 rounded bg-violet-200/90 text-violet-900 text-[8px] font-black">分割(${splitModeLabelMap[pred.splitMode] || '合'})</span></div>`
                    : '';

                const workRow = effWork !== null
                    ? (hasActualWork
                        ? `<div class="text-[10px] font-black text-emerald-800 leading-tight whitespace-nowrap"><span class="text-[8px] px-0.5 rounded bg-emerald-200/80 mr-0.5">実</span>${formatSecondsToHHMMSS(effWork)}</div>`
                        : `<div class="text-[10px] font-bold text-indigo-700 leading-tight whitespace-nowrap"><span class="text-[8px] px-0.5 rounded bg-indigo-100 mr-0.5">予</span>${formatSecondsToHHMMSS(effWork)}</div>`)
                    : `<div class="text-[10px] text-slate-300 leading-tight">ー</div>`;

                const restraintRow = effRestraint !== null
                    ? (hasActualRestraint
                        ? `<div class="text-[10px] font-black text-amber-900 leading-tight mt-0.5 whitespace-nowrap"><span class="text-[8px] px-0.5 rounded bg-amber-200/80 mr-0.5">実</span>${formatSecondsToHHMMSS(effRestraint)}</div>`
                        : `<div class="text-[10px] font-semibold text-slate-600 leading-tight mt-0.5 whitespace-nowrap"><span class="text-[8px] px-0.5 rounded bg-slate-200/80 mr-0.5">予</span>${formatSecondsToHHMMSS(effRestraint)}</div>`)
                    : `<div class="text-[10px] text-slate-300 leading-tight mt-0.5">ー</div>`;

                cellsHtml += `
                    <td onclick="openWorkTimeCellModal('${m.id}', '${d.dateStr}')" class="p-1 border-r border-b border-slate-300 cursor-pointer select-none ${bgClass}" title="${isSplitHighlight ? '分割シフト（クリックして使用コース選択・実績入力）' : 'クリックして実績時間を編集'}">
                        ${splitBadge}
                        ${workRow}
                        ${restraintRow}
                    </td>
                `;
            });

            const summary = getMemberMonthlyForecastSummary(m.id, days);
            const { workDays, avgWorkSec, avgRestraintSec, forecastWorkSec, forecastRestraintSec, actualDayCount, predDayCount, isOverRestraint } = summary;
            const overCellClass = isOverRestraint ? 'member-over-restraint-cell' : 'text-slate-800';
            const overNameClass = isOverRestraint ? 'text-rose-700' : '';
            const restraintDisplayClass = isOverRestraint
                ? 'font-black text-rose-600 bg-rose-100 px-1 rounded border border-rose-300'
                : 'font-black text-amber-950';

            html += `<tr class="border-b border-slate-300">`;
            html += `
                <td class="p-1.5 px-2 border-r border-b border-slate-300 font-bold sticky-col-left shadow-2xs text-left ${overCellClass}">
                    <div class="flex items-center gap-1 min-w-0">
                        <span class="truncate text-xs font-bold ${overNameClass}">${m.name}</span>
                    </div>
                    <div class="text-[10px] ${isOverRestraint ? 'text-rose-600' : 'text-slate-500'} font-semibold mt-0.5">勤務 ${workDays}日</div>
                </td>
            `;
            html += cellsHtml;
            html += `
                <td class="p-1.5 px-2 border-l border-b border-slate-300 bg-slate-50 sticky-col-right text-left">
                    <div class="space-y-0.5">
                        <div class="flex items-center justify-between gap-1 text-[11px]">
                            <span class="font-bold text-indigo-700">予測労働:</span>
                            <span class="font-black text-indigo-900">${formatSecondsToHHMMSS(forecastWorkSec)}</span>
                        </div>
                        <div class="flex items-center justify-between gap-1 text-[11px]">
                            <span class="font-bold ${isOverRestraint ? 'text-rose-600' : 'text-amber-800'}">予測拘束:</span>
                            <span class="${restraintDisplayClass}">${formatSecondsToHHMMSS(forecastRestraintSec)}</span>
                        </div>
                        <div class="text-[9px] text-slate-500 flex items-center justify-between gap-1 pt-0.5 border-t border-slate-200">
                            <span>平均 ${formatSecondsToHHMMSS(avgWorkSec)} / ${formatSecondsToHHMMSS(avgRestraintSec)}</span>
                            <span class="shrink-0">実${actualDayCount} 予${predDayCount}</span>
                        </div>
                    </div>
                </td>
            </tr>`;
        });
    }

    html += `</tbody></table></div>`;
    container.innerHTML = html;

    const newScroll = container.querySelector('#worktime-scroll-wrapper');
    if (newScroll) {
        newScroll.scrollTop = prevScrollTop;
        newScroll.scrollLeft = prevScrollLeft;
    }
}

// ==========================================
// セル個別編集モーダル（実績値入力）
// ==========================================

function openWorkTimeCellModal(memberId, dateStr) {
    const member = state.members.find(m => m.id === memberId);
    if (!member) return;

    const key = `${memberId}_${dateStr}`;
    const actual = (state.actualWorkTimes && state.actualWorkTimes[key]) ? state.actualWorkTimes[key] : {};
    const actualWorkSec = (typeof actual.workSec === 'number') ? actual.workSec : (typeof actual.workMin === 'number' ? actual.workMin * 60 : null);
    const actualRestraintSec = (typeof actual.restraintSec === 'number') ? actual.restraintSec : (typeof actual.restraintMin === 'number' ? actual.restraintMin * 60 : null);
    const pred = getPredictedSecondsForDay(memberId, dateStr);

    document.getElementById('wt-cell-member-id').value = memberId;
    document.getElementById('wt-cell-date-str').value = dateStr;
    document.getElementById('wt-cell-title').innerText = `${member.name} / ${dateStr}`;
    document.getElementById('wt-cell-pred-info').innerText =
        `コース予測値 → 労働: ${formatSecondsToHHMMSS(pred.workSec)} ／ 拘束: ${formatSecondsToHHMMSS(pred.restraintSec)}`;

    // 分割コースかつ実績未入力の場合のみ、使用する予測コース選択を表示
    const splitBox = document.getElementById('wt-cell-split-box');
    const splitOptionsEl = document.getElementById('wt-cell-split-options');
    if (splitBox && splitOptionsEl) {
        if (pred.isSplit && actualWorkSec === null && actualRestraintSec === null) {
            const getCrsName = (cid) => {
                const c = typeof findCourseForDate === 'function' ? findCourseForDate(cid, dateStr) : state.courses.find(item => item.id === cid);
                return c ? c.name : '未割当';
            };
            const firstName = getCrsName(pred.firstId);
            const secondName = getCrsName(pred.secondId);
            const sumPred = getPredictedSecondsForDay(memberId, dateStr, 'sum');
            const firstPred = getPredictedSecondsForDay(memberId, dateStr, 'first');
            const secondPred = getPredictedSecondsForDay(memberId, dateStr, 'second');
            const curChoice = actual.splitChoice || pred.splitMode || state.workTimeSplitMode || 'sum';

            const opts = [
                { val: 'sum', label: `前後半の合計 (${firstName} + ${secondName})`, p: sumPred },
                { val: 'first', label: `前半のみ (${firstName})${pred.autoSelected && pred.splitMode === 'first' ? ' 【16:30超・自動選択】' : ''}`, p: firstPred },
                { val: 'second', label: `後半のみ (${secondName})${pred.autoSelected && pred.splitMode === 'second' ? ' 【16:30超・自動選択】' : ''}`, p: secondPred }
            ];
            splitOptionsEl.innerHTML = opts.map(o => `
                <label class="flex items-center justify-between gap-2 p-1.5 rounded-lg border cursor-pointer text-xs ${curChoice === o.val ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-bold' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}">
                    <span class="flex items-center gap-1.5">
                        <input type="radio" name="wt-cell-split-choice" value="${o.val}" ${curChoice === o.val ? 'checked' : ''} class="text-indigo-600">
                        <span>${o.label}</span>
                    </span>
                    <span class="text-[10px] font-mono text-slate-600">労 ${formatSecondsToHHMMSS(o.p.workSec)} / 拘 ${formatSecondsToHHMMSS(o.p.restraintSec)}</span>
                </label>
            `).join('');
            splitBox.classList.remove('hidden');
        } else {
            splitBox.classList.add('hidden');
        }
    }

    document.getElementById('wt-cell-work-input').value =
        actualWorkSec !== null ? formatSecondsToHHMMSS(actualWorkSec) : '';
    document.getElementById('wt-cell-restraint-input').value =
        actualRestraintSec !== null ? formatSecondsToHHMMSS(actualRestraintSec) : '';

    document.getElementById('worktime-cell-modal').classList.remove('hidden');
}

function closeWorkTimeCellModal() {
    document.getElementById('worktime-cell-modal').classList.add('hidden');
}

function saveWorkTimeCell() {
    const memberId = document.getElementById('wt-cell-member-id').value;
    const dateStr = document.getElementById('wt-cell-date-str').value;
    const rawWork = document.getElementById('wt-cell-work-input').value;
    const rawRestraint = document.getElementById('wt-cell-restraint-input').value;

    const workSec = parseTimeToSeconds(rawWork);
    const restraintSec = parseTimeToSeconds(rawRestraint);
    if (workSec === undefined || restraintSec === undefined) {
        showMessageModal("時間の形式が正しくありません。「8:30:00」「8:30」「8.5」のいずれかの形式で入力してください。");
        return;
    }

    const splitChoiceEl = document.querySelector('input[name="wt-cell-split-choice"]:checked');
    const splitBox = document.getElementById('wt-cell-split-box');
    const splitChoice = (splitBox && !splitBox.classList.contains('hidden') && splitChoiceEl)
        ? splitChoiceEl.value
        : null;

    if (!state.actualWorkTimes) state.actualWorkTimes = {};
    const key = `${memberId}_${dateStr}`;
    let syncVal = null;
    if (workSec === null && restraintSec === null && (!splitChoice || splitChoice === 'sum')) {
        delete state.actualWorkTimes[key];
    } else {
        const entry = { workSec, restraintSec };
        if (workSec === null && restraintSec === null && splitChoice) {
            entry.splitChoice = splitChoice;
        }
        state.actualWorkTimes[key] = entry;
        syncVal = entry;
    }

    closeWorkTimeCellModal();
    saveData();
    renderWorkTimeTab();
    if (typeof syncActualWorkTimesToCloud === 'function') {
        syncActualWorkTimesToCloud({ [key]: syncVal });
    } else if (typeof saveCurrentMonthShiftToCloud === 'function') {
        saveCurrentMonthShiftToCloud(true);
    }
}

function clearWorkTimeCell() {
    const memberId = document.getElementById('wt-cell-member-id').value;
    const dateStr = document.getElementById('wt-cell-date-str').value;
    const key = `${memberId}_${dateStr}`;
    if (state.actualWorkTimes) {
        delete state.actualWorkTimes[key];
    }
    closeWorkTimeCellModal();
    saveData();
    renderWorkTimeTab();
    if (typeof syncActualWorkTimesToCloud === 'function') {
        syncActualWorkTimesToCloud({ [key]: null });
    } else if (typeof saveCurrentMonthShiftToCloud === 'function') {
        saveCurrentMonthShiftToCloud(true);
    }
}

// ==========================================
// コース予測値（平均労働・平均拘束）設定＆Excel貼付
// ==========================================

function openCourseWorkTimeModal() {
    const ta = document.getElementById('course-worktime-import-textarea');
    if (ta) ta.value = '';
    renderCourseWorkTimeList();
    document.getElementById('course-worktime-modal').classList.remove('hidden');
}

function closeCourseWorkTimeModal() {
    document.getElementById('course-worktime-modal').classList.add('hidden');
}

function renderCourseWorkTimeList() {
    const tbody = document.getElementById('course-worktime-table-body');
    if (!tbody) return;
    const activeCourses = (state.courses || []).filter(c => !c.archived);
    tbody.innerHTML = activeCourses.map(crs => {
        const { workSec, restraintSec } = getCourseAvgSeconds(crs.id);
        const w = workSec !== null ? formatSecondsToHHMMSS(workSec) : '';
        const r = restraintSec !== null ? formatSecondsToHHMMSS(restraintSec) : '';
        return `
            <tr class="border-b border-slate-200">
                <td class="p-1.5 font-bold text-slate-700 text-left">${crs.order}. ${crs.name}</td>
                <td class="p-1"><input type="text" data-course-id="${crs.id}" data-field="work" value="${w}" placeholder="8:30:00" class="w-24 p-1 border border-slate-300 rounded text-center text-xs font-bold"></td>
                <td class="p-1"><input type="text" data-course-id="${crs.id}" data-field="restraint" value="${r}" placeholder="10:00:00" class="w-24 p-1 border border-slate-300 rounded text-center text-xs font-bold"></td>
            </tr>
        `;
    }).join('');
}

function applyCourseWorkTimePaste() {
    const ta = document.getElementById('course-worktime-import-textarea');
    const text = ta ? ta.value : '';
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) {
        showMessageModal("貼り付けデータが空です。");
        return;
    }

    const normalize = (s) => (s || '').replace(/[\s\u3000]+/g, '').toLowerCase();
    let updated = 0;
    const unmatched = [];

    lines.forEach(line => {
        const cols = line.includes('\t') ? line.split('\t') : line.split(',');
        if (cols.length < 2) return;
        const rawCourse = (cols[0] || '').trim();
        if (!rawCourse || rawCourse.includes('コース')) {
            if (rawCourse === 'コース名' || rawCourse === 'コース') return;
        }
        const normName = normalize(rawCourse);
        const crs = state.courses.find(c => normalize(c.name) === normName || normalize(c.name.replace('コース', '')) === normName);
        if (!crs) {
            unmatched.push(rawCourse);
            return;
        }

        const workSec = parseTimeToSeconds(cols[1]);
        const restraintSec = cols.length >= 3 ? parseTimeToSeconds(cols[2]) : null;
        if (workSec !== undefined) crs.avgWorkSec = workSec;
        if (restraintSec !== undefined) crs.avgRestraintSec = restraintSec;
        updated++;
    });

    renderCourseWorkTimeList();
    saveData();
    renderWorkTimeTab();
    if (typeof saveMasterToCloud === 'function') saveMasterToCloud(true);

    let msg = `${updated}件のコース予測時間を取り込みました。`;
    if (unmatched.length > 0) msg += `\n[未一致コース]: ${unmatched.join(', ')}`;
    showMessageModal(msg);
}

function saveCourseWorkTimeInputs() {
    const inputs = document.querySelectorAll('#course-worktime-table-body input');
    for (const inp of inputs) {
        const val = parseTimeToSeconds(inp.value);
        if (val === undefined) {
            showMessageModal(`「${inp.value}」の形式が不正です。8:30:00、8:30、または 8.5 の形式で入力してください。`);
            return;
        }
        const crs = state.courses.find(c => c.id === inp.dataset.courseId);
        if (crs) {
            if (inp.dataset.field === 'work') crs.avgWorkSec = val;
            if (inp.dataset.field === 'restraint') crs.avgRestraintSec = val;
        }
    }
    closeCourseWorkTimeModal();
    saveData();
    renderWorkTimeTab();
    if (typeof saveMasterToCloud === 'function') saveMasterToCloud(true);
}

// ==========================================
// 実績値マトリクス Excel貼付モーダル
// ==========================================

function openActualWorkTimeImportModal() {
    const ta = document.getElementById('actual-worktime-import-textarea');
    if (ta) ta.value = '';
    document.getElementById('actual-worktime-import-modal').classList.remove('hidden');
}

function closeActualWorkTimeImportModal() {
    document.getElementById('actual-worktime-import-modal').classList.add('hidden');
}

function executeActualWorkTimeImport() {
    const targetType = document.querySelector('input[name="actual-import-type"]:checked')?.value || 'work';
    const ta = document.getElementById('actual-worktime-import-textarea');
    const text = ta ? ta.value : '';
    const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
    if (lines.length === 0) {
        showMessageModal("貼り付けデータが空です。");
        return;
    }

    const days = getMonthDays();
    const normalizeName = (s) => (s || '').replace(/[\s\u3000]+/g, '');
    if (!state.actualWorkTimes) state.actualWorkTimes = {};

    // 1行目が日付ヘッダーか判定
    const firstCols = lines[0].split('\t');
    let dayColumnMap = null; // colIdx -> dayNum
    let startRow = 0;

    const parsedHeaderDays = firstCols.slice(1).map(c => {
        const m = String(c).trim().match(/^(\d{1,2})日?$/);
        return m ? parseInt(m[1], 10) : null;
    });
    if (parsedHeaderDays.some(d => d !== null && d >= 1 && d <= 31)) {
        dayColumnMap = {};
        parsedHeaderDays.forEach((dNum, idx) => {
            if (dNum !== null && dNum >= 1 && dNum <= days.length) {
                dayColumnMap[idx + 1] = dNum;
            }
        });
        startRow = 1;
    }

    let updatedCells = 0;
    const unmatched = [];
    const cloudUpdates = {};

    for (let r = startRow; r < lines.length; r++) {
        const cols = lines[r].split('\t');
        const rawName = (cols[0] || '').trim();
        if (!rawName) continue;

        const normTarget = normalizeName(rawName);
        const member = state.members.find(m => normalizeName(m.name) === normTarget);
        if (!member) {
            unmatched.push(rawName);
            continue;
        }

        for (let c = 1; c < cols.length; c++) {
            const dayNum = dayColumnMap ? dayColumnMap[c] : c;
            const dayObj = days[dayNum - 1];
            if (!dayObj) continue;

            const rawVal = (cols[c] || '').trim();
            if (rawVal === '') continue; // 空欄は既存維持

            const seconds = parseTimeToSeconds(rawVal);
            if (seconds === undefined) continue;

            const key = `${member.id}_${dayObj.dateStr}`;
            const existing = state.actualWorkTimes[key] || {};
            const prev = {
                workSec: typeof existing.workSec === 'number' ? existing.workSec : (typeof existing.workMin === 'number' ? existing.workMin * 60 : null),
                restraintSec: typeof existing.restraintSec === 'number' ? existing.restraintSec : (typeof existing.restraintMin === 'number' ? existing.restraintMin * 60 : null)
            };
            if (targetType === 'work') prev.workSec = seconds;
            else prev.restraintSec = seconds;

            if (prev.workSec === null && prev.restraintSec === null) {
                delete state.actualWorkTimes[key];
                cloudUpdates[key] = null;
            } else {
                state.actualWorkTimes[key] = prev;
                cloudUpdates[key] = prev;
            }
            updatedCells++;
        }
    }

    closeActualWorkTimeImportModal();
    saveData();
    renderWorkTimeTab();
    if (typeof syncActualWorkTimesToCloud === 'function') {
        syncActualWorkTimesToCloud(cloudUpdates);
    } else if (typeof saveCurrentMonthShiftToCloud === 'function') {
        saveCurrentMonthShiftToCloud(true);
    }

    const label = targetType === 'work' ? '労働時間' : '拘束時間';
    let msg = `${label}の実績データを ${updatedCells} マス取り込みました。`;
    if (unmatched.length > 0) msg += `\n[未一致スタッフ]: ${unmatched.join(', ')}`;
    showMessageModal(msg);
}

// ==========================================
// タブ6 集計ページ（平均・予測・稼働日数・シフト比率＆ソート）
// ==========================================

let workTimeViewMode = 'matrix'; // 'matrix' | 'summary'
let workTimeSummarySort = { key: 'default', dir: 'desc' };

function toggleWorkTimeSummaryView(showSummary) {
    workTimeViewMode = showSummary ? 'summary' : 'matrix';
    const matrixToolbar = document.getElementById('worktime-matrix-toolbar');
    const summaryToolbar = document.getElementById('worktime-summary-toolbar');
    const compatToolbar = document.getElementById('worktime-compat-toolbar');
    const matrixContainer = document.getElementById('worktime-table-container');
    const summaryContainer = document.getElementById('worktime-summary-container');
    const compatContainer = document.getElementById('worktime-compat-container');

    if (matrixToolbar) matrixToolbar.classList.toggle('hidden', showSummary);
    if (summaryToolbar) summaryToolbar.classList.toggle('hidden', !showSummary);
    if (compatToolbar) compatToolbar.classList.add('hidden');
    if (matrixContainer) matrixContainer.classList.toggle('hidden', showSummary);
    if (summaryContainer) summaryContainer.classList.toggle('hidden', !showSummary);
    if (compatContainer) compatContainer.classList.add('hidden');

    if (showSummary) {
        renderWorkTimeSummaryPage();
    } else {
        renderWorkTimeTab();
    }
}

function toggleWorkTimeCompatView(showCompat) {
    workTimeViewMode = showCompat ? 'compat' : 'summary';
    const matrixToolbar = document.getElementById('worktime-matrix-toolbar');
    const summaryToolbar = document.getElementById('worktime-summary-toolbar');
    const compatToolbar = document.getElementById('worktime-compat-toolbar');
    const matrixContainer = document.getElementById('worktime-table-container');
    const summaryContainer = document.getElementById('worktime-summary-container');
    const compatContainer = document.getElementById('worktime-compat-container');

    if (matrixToolbar) matrixToolbar.classList.add('hidden');
    if (summaryToolbar) summaryToolbar.classList.toggle('hidden', showCompat);
    if (compatToolbar) compatToolbar.classList.toggle('hidden', !showCompat);
    if (matrixContainer) matrixContainer.classList.add('hidden');
    if (summaryContainer) summaryContainer.classList.toggle('hidden', showCompat);
    if (compatContainer) compatContainer.classList.toggle('hidden', !showCompat);

    if (showCompat) {
        renderWorkTimeCompatPage();
    } else {
        renderWorkTimeSummaryPage();
    }
}

function setWorkTimeSummarySort(key) {
    if (workTimeSummarySort.key === key) {
        workTimeSummarySort.dir = (workTimeSummarySort.dir === 'desc') ? 'asc' : 'desc';
    } else {
        workTimeSummarySort.key = key;
        workTimeSummarySort.dir = (key === 'name') ? 'asc' : 'desc';
    }
    renderWorkTimeSummaryPage();
}

function resetWorkTimeSummarySort() {
    workTimeSummarySort = { key: 'default', dir: 'desc' };
    renderWorkTimeSummaryPage();
}

function formatPctLabel(pct) {
    if (pct === null || pct === undefined || Number.isNaN(pct)) return 'ー';
    return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function buildWorkTimeSummaryData(query = '', sortObj = { key: 'default', dir: 'desc' }) {
    const days = getMonthDays();
    const targetMembers = getActiveMembersForCurrentMonth().filter(m => {
        const role = typeof getMemberRole === 'function' ? getMemberRole(m) : (m.role || 'normal');
        if (role === 'training_only' || role === 'standby') return false;
        if (query && !(m.name || '').toLowerCase().includes(query)) return false;
        return true;
    });

    const shiftTypes = state.shiftTypes || [];

    const rows = targetMembers.map((m, masterIdx) => {
        const summary = getMemberMonthlyForecastSummary(m.id, days);

        const shiftCounts = {};
        let totalStampedDays = 0;
        shiftTypes.forEach(st => { shiftCounts[st.id] = 0; });

        days.forEach(d => {
            const cell = getCellData(`${m.id}_${d.dateStr}`);
            if (cell.shiftId && shiftCounts.hasOwnProperty(cell.shiftId)) {
                shiftCounts[cell.shiftId]++;
                totalStampedDays++;
            }
        });

        const shiftPcts = {};
        shiftTypes.forEach(st => {
            shiftPcts[st.id] = totalStampedDays > 0
                ? Math.round((shiftCounts[st.id] / totalStampedDays) * 1000) / 10
                : null;
        });

        return {
            member: m,
            masterIdx,
            ...summary,
            shiftCounts,
            shiftPcts,
            totalStampedDays
        };
    });

    const { key, dir } = sortObj;
    if (key !== 'default') {
        const mul = (dir === 'asc') ? 1 : -1;
        rows.sort((a, b) => {
            if (key === 'name') {
                return (a.member.name || '').localeCompare(b.member.name || '', 'ja') * mul;
            }
            let va = null;
            let vb = null;
            if (key.startsWith('shift_')) {
                const stId = key.slice(6);
                va = a.shiftPcts[stId];
                vb = b.shiftPcts[stId];
            } else {
                va = a[key];
                vb = b[key];
            }
            const aNull = (va === null || va === undefined || Number.isNaN(va));
            const bNull = (vb === null || vb === undefined || Number.isNaN(vb));
            if (aNull && bNull) return a.masterIdx - b.masterIdx;
            if (aNull) return 1;
            if (bNull) return -1;
            if (va === vb) return a.masterIdx - b.masterIdx;
            return (va - vb) * mul;
        });
    }

    const validDailyAvgWork = rows.map(r => r.avgWorkSec).filter(v => v !== null);
    const validDailyAvgRestraint = rows.map(r => r.avgRestraintSec).filter(v => v !== null);
    const overallDailyAvgWork = validDailyAvgWork.length > 0
        ? Math.round(validDailyAvgWork.reduce((s, v) => s + v, 0) / validDailyAvgWork.length)
        : null;
    const overallDailyAvgRestraint = validDailyAvgRestraint.length > 0
        ? Math.round(validDailyAvgRestraint.reduce((s, v) => s + v, 0) / validDailyAvgRestraint.length)
        : null;

    const validWorkForecasts = rows.map(r => r.forecastWorkSec).filter(v => v !== null);
    const validRestraintForecasts = rows.map(r => r.forecastRestraintSec).filter(v => v !== null);
    const overallAvgWorkForecast = validWorkForecasts.length > 0
        ? Math.round(validWorkForecasts.reduce((s, v) => s + v, 0) / validWorkForecasts.length)
        : null;
    const overallAvgRestraintForecast = validRestraintForecasts.length > 0
        ? Math.round(validRestraintForecasts.reduce((s, v) => s + v, 0) / validRestraintForecasts.length)
        : null;
    const overCount = rows.filter(r => r.isOverRestraint).length;
    const avgWorkDays = rows.length > 0
        ? (rows.reduce((s, r) => s + r.workDays, 0) / rows.length).toFixed(1)
        : '0';
    const avgHolidayDays = rows.length > 0
        ? (rows.reduce((s, r) => s + r.holidayDays, 0) / rows.length).toFixed(1)
        : '0';

    return {
        rows,
        shiftTypes,
        overallDailyAvgWork,
        overallDailyAvgRestraint,
        overallAvgWorkForecast,
        overallAvgRestraintForecast,
        overCount,
        avgWorkDays,
        avgHolidayDays
    };
}

function renderWorkTimeSummaryPage() {
    const container = document.getElementById('worktime-summary-container');
    if (!container) return;

    const prevScroll = container.querySelector('#worktime-summary-scroll-wrapper');
    const prevScrollTop = prevScroll ? prevScroll.scrollTop : 0;

    const searchEl = document.getElementById('worktime-summary-search-input');
    const query = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const {
        rows,
        shiftTypes,
        overallDailyAvgWork,
        overallDailyAvgRestraint,
        overallAvgWorkForecast,
        overallAvgRestraintForecast,
        overCount,
        avgWorkDays,
        avgHolidayDays
    } = buildWorkTimeSummaryData(query, workTimeSummarySort);

    const sortArrow = (colKey) => {
        if (workTimeSummarySort.key !== colKey) {
            return `<span class="text-slate-300 ml-0.5 no-print">⇅</span>`;
        }
        return workTimeSummarySort.dir === 'desc'
            ? `<span class="text-indigo-600 ml-0.5 font-black">▼</span>`
            : `<span class="text-indigo-600 ml-0.5 font-black">▲</span>`;
    };

    const thCls = (colKey, align = 'text-center') => {
        const active = workTimeSummarySort.key === colKey ? 'bg-indigo-50 text-indigo-900' : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70';
        return `p-2 border-r border-b border-slate-300 font-extrabold cursor-pointer select-none transition whitespace-nowrap ${align} ${active}`;
    };

    let html = `
        <div class="hidden print:flex items-center justify-between border-b-2 border-slate-800 pb-1 mb-2">
            <div class="text-sm font-black text-slate-900">${state.currentYear}年${state.currentMonth}月 労働・拘束時間・シフト比率 集計一覧</div>
            <div class="text-[10px] text-slate-600 font-bold">対象: ${rows.length}名（同乗専門・待機除く）</div>
        </div>

        <div class="shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-2.5 print:grid-cols-6 print:gap-1 print:mb-1.5 print:w-[99.5%] print:mx-auto">
            <div class="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 print:px-1.5 print:py-1 print:rounded">
                <div class="text-[10px] font-bold text-slate-500">集計対象スタッフ</div>
                <div class="text-sm font-black text-slate-800 print:text-xs">${rows.length}名 <span class="text-[11px] font-bold text-slate-500 print:text-[9px]">(平均稼働${avgWorkDays}日 / 休日${avgHolidayDays}日)</span></div>
            </div>
            <div class="bg-sky-50/70 border border-sky-200 rounded-xl px-3 py-2 print:px-1.5 print:py-1 print:rounded">
                <div class="text-[10px] font-bold text-sky-800">1日平均 労働時間</div>
                <div class="text-sm font-black text-sky-950 font-mono print:text-xs">${formatSecondsToHHMMSS(overallDailyAvgWork)}</div>
            </div>
            <div class="bg-orange-50/70 border border-orange-200 rounded-xl px-3 py-2 print:px-1.5 print:py-1 print:rounded">
                <div class="text-[10px] font-bold text-orange-800">1日平均 拘束時間</div>
                <div class="text-sm font-black text-orange-950 font-mono print:text-xs">${formatSecondsToHHMMSS(overallDailyAvgRestraint)}</div>
            </div>
            <div class="bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-2 print:px-1.5 print:py-1 print:rounded">
                <div class="text-[10px] font-bold text-indigo-700">予測労働時間計(平均)</div>
                <div class="text-sm font-black text-indigo-950 font-mono print:text-xs">${formatSecondsToHHMMSS(overallAvgWorkForecast)}</div>
            </div>
            <div class="bg-amber-50/70 border border-amber-200 rounded-xl px-3 py-2 print:px-1.5 print:py-1 print:rounded">
                <div class="text-[10px] font-bold text-amber-800">予測拘束時間計(平均)</div>
                <div class="text-sm font-black text-amber-950 font-mono print:text-xs">${formatSecondsToHHMMSS(overallAvgRestraintForecast)}</div>
            </div>
            <div class="${overCount > 0 ? 'bg-rose-50 border-rose-300' : 'bg-emerald-50/70 border-emerald-200'} border rounded-xl px-3 py-2 print:px-1.5 print:py-1 print:rounded">
                <div class="text-[10px] font-bold ${overCount > 0 ? 'text-rose-700' : 'text-emerald-700'}">284時間超過</div>
                <div class="text-sm font-black ${overCount > 0 ? 'text-rose-700' : 'text-emerald-800'} print:text-xs">${overCount}名</div>
            </div>
        </div>

        <div id="worktime-summary-scroll-wrapper" class="force-horizontal-scroll w-full flex-1 min-h-0 overflow-auto rounded-lg border border-slate-200 print:overflow-visible print:rounded-none print:border-none">
            <table class="w-full text-center border-separate border-spacing-0 text-xs worktime-summary-table">
                <thead class="sticky top-0 z-20">
                    <tr>
                        <th class="p-2 border-r border-b border-slate-300 bg-slate-100 text-slate-500 font-bold w-10 wt-col-idx">#</th>
                        <th onclick="setWorkTimeSummarySort('name')" class="${thCls('name', 'text-left')} min-w-[115px] wt-col-name">メンバー${sortArrow('name')}</th>
                        <th onclick="setWorkTimeSummarySort('workDays')" class="${thCls('workDays')} wt-col-days">稼働日数${sortArrow('workDays')}</th>
                        <th onclick="setWorkTimeSummarySort('holidayDays')" class="${thCls('holidayDays')} wt-col-days">休日数${sortArrow('holidayDays')}</th>
                        <th onclick="setWorkTimeSummarySort('avgWorkSec')" class="${thCls('avgWorkSec')} wt-col-avg">平均労働時間${sortArrow('avgWorkSec')}</th>
                        <th onclick="setWorkTimeSummarySort('avgRestraintSec')" class="${thCls('avgRestraintSec')} wt-col-avg">平均拘束時間${sortArrow('avgRestraintSec')}</th>
                        <th onclick="setWorkTimeSummarySort('forecastWorkSec')" class="${thCls('forecastWorkSec')} wt-col-fwork">予測労働時間計<div class="text-[9px] font-normal text-slate-500">(実測値含む)</div>${sortArrow('forecastWorkSec')}</th>
                        <th onclick="setWorkTimeSummarySort('forecastRestraintSec')" class="${thCls('forecastRestraintSec')} min-w-[140px] wt-col-frestraint">予測拘束時間計<div class="text-[9px] font-normal text-slate-500">(実測値含む)</div>${sortArrow('forecastRestraintSec')}</th>
                        ${shiftTypes.map(st => `
                            <th onclick="setWorkTimeSummarySort('shift_${st.id}')" class="${thCls(`shift_${st.id}`)} min-w-[66px] wt-col-ratio">
                                <span class="inline-block w-2 h-2 rounded-full mr-1" style="background-color:${st.color}"></span>${st.shortName}比率${sortArrow(`shift_${st.id}`)}
                            </th>
                        `).join('')}
                    </tr>
                </thead>
                <tbody>
    `;

    if (rows.length === 0) {
        html += `
            <tr>
                <td colspan="${8 + shiftTypes.length}" class="p-8 text-center text-slate-400 font-bold bg-slate-50">
                    該当するスタッフがいません。
                </td>
            </tr>
        `;
    } else {
        rows.forEach((r, idx) => {
            const m = r.member;
            const overRowBg = r.isOverRestraint ? 'bg-rose-50/40 hover:bg-rose-50/80' : 'bg-white hover:bg-slate-50';
            const overNameCell = r.isOverRestraint ? 'member-over-restraint-cell text-rose-700' : 'text-slate-800';
            const restraintTotalCls = r.isOverRestraint
                ? 'font-black text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded border border-rose-300 inline-block'
                : 'font-black text-amber-950';

            html += `
                <tr class="border-b border-slate-200 transition ${overRowBg}">
                    <td class="p-2 border-r border-b border-slate-200 text-slate-400 font-bold">${idx + 1}</td>
                    <td class="p-2 border-r border-b border-slate-200 font-bold text-left ${overNameCell}">${m.name}</td>
                    <td class="p-2 border-r border-b border-slate-200 font-extrabold text-slate-700">${r.workDays}日</td>
                    <td class="p-2 border-r border-b border-slate-200 font-extrabold text-rose-700">${r.holidayDays}日</td>
                    <td class="p-2 border-r border-b border-slate-200 font-mono font-bold text-indigo-800">${formatSecondsToHHMMSS(r.avgWorkSec)}</td>
                    <td class="p-2 border-r border-b border-slate-200 font-mono font-bold text-slate-700">${formatSecondsToHHMMSS(r.avgRestraintSec)}</td>
                    <td class="p-2 border-r border-b border-slate-200 font-mono font-black text-indigo-950">
                        <div>${formatSecondsToHHMMSS(r.forecastWorkSec)}</div>
                        <div class="text-[9px] font-sans font-normal text-slate-500">実${r.actualDayCount}日 / 予${r.predDayCount}日</div>
                    </td>
                    <td class="p-2 border-r border-b border-slate-200 font-mono">
                        <div class="${restraintTotalCls}">${formatSecondsToHHMMSS(r.forecastRestraintSec)}</div>
                    </td>
                    ${shiftTypes.map(st => {
                        const pct = r.shiftPcts[st.id];
                        const cnt = r.shiftCounts[st.id] || 0;
                        const isOver55 = pct !== null && pct > 55;
                        const cellHighlight = isOver55
                            ? 'bg-amber-100 text-amber-950 font-black ring-1 ring-inset ring-amber-400'
                            : 'font-bold text-slate-800';
                        return `
                            <td class="p-2 border-r border-b border-slate-200 ${cellHighlight}" ${isOver55 ? `title="${st.name}が55%を超えています (${formatPctLabel(pct)})"` : ''}>
                                <div>${formatPctLabel(pct)}</div>
                                <div class="text-[9px] ${isOver55 ? 'text-amber-800 font-bold' : 'text-slate-400 font-normal'}">${cnt}日</div>
                            </td>
                        `;
                    }).join('')}
                </tr>
            `;
        });
    }

    html += `</tbody></table></div>`;
    container.innerHTML = html;

    const newScroll = container.querySelector('#worktime-summary-scroll-wrapper');
    if (newScroll) {
        newScroll.scrollTop = prevScrollTop;
    }
}

function executeWorkTimeSummaryPrint() {
    document.body.classList.remove('printing-mode-5');
    const tab5Style = document.getElementById('tab5-print-style-tag');
    if (tab5Style) tab5Style.remove();

    document.body.classList.add('printing-mode-6');

    let printStyle = document.getElementById('tab6-print-style-tag');
    if (!printStyle) {
        printStyle = document.createElement('style');
        printStyle.id = 'tab6-print-style-tag';
        printStyle.textContent = `
            @page {
                size: B4 portrait !important;
                margin: 5mm 4mm !important;
            }
            @media print {
                body.printing-mode-6 #view-mode-4,
                body.printing-mode-6 #view-mode-5 {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(printStyle);
    }

    const cleanup = () => {
        document.body.classList.remove('printing-mode-6');
        const st = document.getElementById('tab6-print-style-tag');
        if (st) st.remove();
        window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    setTimeout(() => {
        window.print();
    }, 50);
}

// ==========================================
// 対応コース一覧（9時間インターバル判定）
// ==========================================

function ensureCourseCompatData() {
    if (!state.courseCompatData) {
        state.courseCompatData = { periodLabel: '', rows: [], startTimes: [] };
    }
    if (!Array.isArray(state.courseCompatData.rows)) state.courseCompatData.rows = [];
    if (!Array.isArray(state.courseCompatData.startTimes)) state.courseCompatData.startTimes = [];
    return state.courseCompatData;
}

function getCompatCourseMatch(nineHoursLaterSec, sortedStartTimes) {
    if (nineHoursLaterSec === null || nineHoursLaterSec === undefined || sortedStartTimes.length === 0) {
        return { text: 'ー', type: 'none' };
    }
    const idx = sortedStartTimes.findIndex(st => st.startSec >= nineHoursLaterSec);
    if (idx === -1) {
        return { text: '該当なし', type: 'ng' };
    }
    if (idx === 0) {
        return { text: 'すべてOK', type: 'all_ok' };
    }
    return { text: `${sortedStartTimes[idx].courseName}コース以降`, type: 'partial' };
}

function getCompatCourseLabelForName(courseName) {
    if (!courseName) return null;
    const data = ensureCourseCompatData();
    if (!data.rows || data.rows.length === 0) return null;
    const normalize = (s) => String(s || '').replace(/コース/g, '').replace(/[\s\u3000]+/g, '').toLowerCase();
    const target = normalize(courseName);
    if (!target) return null;

    const row = data.rows.find(r => normalize(r.courseName) === target);
    if (!row || typeof row.clockOutSec !== 'number') return null;

    const sortedStartTimes = [...data.startTimes].sort((a, b) => a.startSec - b.startSec);
    const nineLaterSec = (row.clockOutSec + 9 * 3600) % (24 * 3600);
    const match = getCompatCourseMatch(nineLaterSec, sortedStartTimes);
    return match && match.type !== 'none' ? match.text : null;
}

function renderWorkTimeCompatPage() {
    const container = document.getElementById('worktime-compat-container');
    if (!container) return;

    const data = ensureCourseCompatData();
    const sortedStartTimes = [...data.startTimes].sort((a, b) => a.startSec - b.startSec);

    let mainRowsHtml = '';
    if (data.rows.length === 0) {
        mainRowsHtml = `
            <tr>
                <td colspan="6" class="p-8 text-center text-slate-400 font-bold bg-slate-50">
                    データがありません。右上の「📋 実績表コピペ取込」からスプレッドシートの表を貼り付けてください。
                </td>
            </tr>
        `;
    } else {
        data.rows.forEach(r => {
            const nineLaterSec = (typeof r.clockOutSec === 'number')
                ? ((r.clockOutSec + 9 * 3600) % (24 * 3600))
                : null;
            const match = getCompatCourseMatch(nineLaterSec, sortedStartTimes);
            let badgeCls = 'text-slate-400';
            if (match.type === 'all_ok') {
                badgeCls = 'bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded font-black';
            } else if (match.type === 'partial') {
                badgeCls = 'bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded font-black';
            } else if (match.type === 'ng') {
                badgeCls = 'bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded font-black';
            }

            mainRowsHtml += `
                <tr class="border-b border-slate-200 hover:bg-slate-50">
                    <td class="p-1.5 px-2.5 border-r border-slate-300 font-black text-slate-800 bg-slate-50/70">${r.courseName}</td>
                    <td class="p-1.5 px-2.5 border-r border-slate-300 font-mono font-bold text-slate-700">${formatSecondsToHHMMSS(r.workAvgSec)}</td>
                    <td class="p-1.5 px-2.5 border-r border-slate-300 font-mono font-bold text-slate-700">${formatSecondsToHHMMSS(r.restraintAvgSec)}</td>
                    <td class="p-1.5 px-2.5 border-r border-slate-300 font-mono font-bold text-indigo-800">${formatSecondsToHHMMSS(r.clockOutSec)}</td>
                    <td class="p-1.5 px-2.5 border-r border-slate-300 font-mono font-black text-violet-900">${formatSecondsToHHMMSS(nineLaterSec)}</td>
                    <td class="p-1.5 px-2.5 text-center"><span class="${badgeCls}">${match.text}</span></td>
                </tr>
            `;
        });
    }

    let startRowsHtml = sortedStartTimes.map(st => `
        <tr class="border-b border-slate-200 hover:bg-slate-50">
            <td class="p-1.5 px-2.5 border-r border-slate-300 font-black text-slate-800 bg-slate-50/70">${st.courseName}</td>
            <td class="p-1.5 px-2.5 font-mono font-bold text-slate-700">${formatSecondsToHHMMSS(st.startSec)}</td>
        </tr>
    `).join('');

    const periodTitle = data.periodLabel || '対応コース一覧（9時間インターバル判定）';

    container.innerHTML = `
        <div class="mb-2 flex items-center justify-between border-b-2 border-slate-800 pb-1">
            <div class="text-sm font-black text-slate-900">${periodTitle}</div>
            <div class="text-[11px] font-bold text-slate-500">基準インターバル: 9時間</div>
        </div>
        <div id="worktime-compat-scroll-wrapper" class="force-horizontal-scroll w-full flex-1 min-h-0 overflow-auto">
            <div class="flex flex-col lg:flex-row items-start gap-4 compat-print-layout">
                <table class="text-center border-collapse text-xs border border-slate-300 rounded-lg overflow-hidden compat-main-table flex-1 min-w-[520px]">
                    <thead class="bg-slate-100 text-slate-700 border-b-2 border-slate-400 sticky top-0 z-10">
                        <tr>
                            <th class="p-2 px-3 border-r border-slate-300 font-black">コース</th>
                            <th class="p-2 px-3 border-r border-slate-300 font-black">2,3便平均</th>
                            <th class="p-2 px-3 border-r border-slate-300 font-black">拘束平均</th>
                            <th class="p-2 px-3 border-r border-slate-300 font-black">退社平均</th>
                            <th class="p-2 px-3 border-r border-slate-300 font-black text-violet-900 bg-violet-50">9時間後</th>
                            <th class="p-2 px-3 font-black text-emerald-900 bg-emerald-50">対応コース</th>
                        </tr>
                    </thead>
                    <tbody>${mainRowsHtml}</tbody>
                </table>

                <table class="text-center border-collapse text-xs border border-slate-300 rounded-lg overflow-hidden compat-start-table shrink-0 min-w-[180px]">
                    <thead class="bg-slate-100 text-slate-700 border-b-2 border-slate-400 sticky top-0 z-10">
                        <tr>
                            <th class="p-2 px-3 border-r border-slate-300 font-black">コース</th>
                            <th class="p-2 px-3 font-black">出社時間</th>
                        </tr>
                    </thead>
                    <tbody>${startRowsHtml}</tbody>
                </table>
            </div>
        </div>
    `;
}

function openCompatImportModal() {
    const data = ensureCourseCompatData();
    const periodEl = document.getElementById('compat-import-period-input');
    const ta = document.getElementById('compat-import-textarea');
    if (periodEl) periodEl.value = data.periodLabel || '';
    if (ta) ta.value = '';
    document.getElementById('compat-import-modal').classList.remove('hidden');
}

function closeCompatImportModal() {
    document.getElementById('compat-import-modal').classList.add('hidden');
}

function executeCompatImport() {
    const ta = document.getElementById('compat-import-textarea');
    const periodEl = document.getElementById('compat-import-period-input');
    const text = ta ? ta.value : '';
    const lines = text.split(/\r?\n/);

    const data = ensureCourseCompatData();
    let detectedPeriod = (periodEl ? periodEl.value : '').trim();
    const parsedRows = [];

    lines.forEach(line => {
        const cols = line.split('\t');
        const c0 = (cols[0] || '').trim();
        const c1 = (cols[1] || '').trim();
        const c2 = (cols[2] || '').trim();
        const c3 = (cols[3] || '').trim();

        // 1行目のタイトル行（例: 202611/01〜11/30の実績の平均値）を自動認識
        if (c0 && !c1 && !c2 && !c3 && (c0.includes('平均') || c0.includes('実績') || c0.includes('〜'))) {
            if (!detectedPeriod) detectedPeriod = c0;
            return;
        }
        // ヘッダー行スキップ
        if (!c0 || c0 === 'コース' || c1.includes('平均')) return;

        const workAvgSec = parseTimeToSeconds(c1);
        const restraintAvgSec = parseTimeToSeconds(c2);
        const clockOutSec = parseTimeToSeconds(c3);
        if (workAvgSec === undefined && restraintAvgSec === undefined && clockOutSec === undefined) return;

        parsedRows.push({
            courseName: c0,
            workAvgSec: workAvgSec === undefined ? null : workAvgSec,
            restraintAvgSec: restraintAvgSec === undefined ? null : restraintAvgSec,
            clockOutSec: clockOutSec === undefined ? null : clockOutSec
        });
    });

    if (parsedRows.length === 0) {
        showMessageModal("取り込めるコース行が見つかりませんでした。「コース / 2,3便平均 / 拘束平均 / 退社平均」の形式で貼り付けてください。");
        return;
    }

    data.periodLabel = detectedPeriod;
    data.rows = parsedRows;

    closeCompatImportModal();
    saveData();
    renderWorkTimeCompatPage();
    if (typeof saveMasterToCloud === 'function') saveMasterToCloud(true);
}

function openCompatStartTimeModal() {
    const ta = document.getElementById('compat-starttime-paste-textarea');
    if (ta) ta.value = '';
    renderCompatStartTimeTable();
    document.getElementById('compat-starttime-modal').classList.remove('hidden');
}

function closeCompatStartTimeModal() {
    document.getElementById('compat-starttime-modal').classList.add('hidden');
}

function renderCompatStartTimeTable() {
    const tbody = document.getElementById('compat-starttime-table-body');
    if (!tbody) return;
    const data = ensureCourseCompatData();
    tbody.innerHTML = data.startTimes.map((st, idx) => `
        <tr class="border-b border-slate-200">
            <td class="p-1.5"><input type="text" data-st-field="name" value="${st.courseName}" class="w-20 p-1 border border-slate-300 rounded text-center text-xs font-bold"></td>
            <td class="p-1.5"><input type="text" data-st-field="time" value="${formatSecondsToHHMMSS(st.startSec)}" class="w-24 p-1 border border-slate-300 rounded text-center text-xs font-mono font-bold"></td>
            <td class="p-1.5"><button type="button" onclick="this.closest('tr').remove()" class="px-2 py-0.5 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-[11px] font-bold">削除</button></td>
        </tr>
    `).join('');
}

function addCompatStartTimeRow() {
    const tbody = document.getElementById('compat-starttime-table-body');
    if (!tbody) return;
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-200';
    tr.innerHTML = `
        <td class="p-1.5"><input type="text" data-st-field="name" value="" placeholder="A" class="w-20 p-1 border border-slate-300 rounded text-center text-xs font-bold"></td>
        <td class="p-1.5"><input type="text" data-st-field="time" value="" placeholder="2:40:00" class="w-24 p-1 border border-slate-300 rounded text-center text-xs font-mono font-bold"></td>
        <td class="p-1.5"><button type="button" onclick="this.closest('tr').remove()" class="px-2 py-0.5 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-[11px] font-bold">削除</button></td>
    `;
    tbody.appendChild(tr);
}

function applyCompatStartTimePaste() {
    const ta = document.getElementById('compat-starttime-paste-textarea');
    const text = ta ? ta.value : '';
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    const list = [];
    lines.forEach(line => {
        const cols = line.includes('\t') ? line.split('\t') : line.split(',');
        if (cols.length < 2) return;
        const name = (cols[0] || '').trim();
        if (!name || name === 'コース') return;
        const sec = parseTimeToSeconds(cols[1]);
        if (typeof sec === 'number') {
            list.push({ courseName: name, startSec: sec });
        }
    });

    if (list.length === 0) {
        showMessageModal("有効な「コース / 出社時間」データを読み取れませんでした。");
        return;
    }

    const data = ensureCourseCompatData();
    data.startTimes = list;
    renderCompatStartTimeTable();
    saveData();
    renderWorkTimeCompatPage();
    if (typeof saveMasterToCloud === 'function') saveMasterToCloud(true);
}

function saveCompatStartTimeInputs() {
    const rows = document.querySelectorAll('#compat-starttime-table-body tr');
    const list = [];
    for (const tr of rows) {
        const name = (tr.querySelector('input[data-st-field="name"]')?.value || '').trim();
        const timeStr = (tr.querySelector('input[data-st-field="time"]')?.value || '').trim();
        if (!name && !timeStr) continue;
        const sec = parseTimeToSeconds(timeStr);
        if (!name || typeof sec !== 'number') {
            showMessageModal(`コース「${name || '空欄'}」の出社時間「${timeStr}」が正しくありません。`);
            return;
        }
        list.push({ courseName: name, startSec: sec });
    }
    const data = ensureCourseCompatData();
    data.startTimes = list;
    closeCompatStartTimeModal();
    saveData();
    renderWorkTimeCompatPage();
    if (typeof saveMasterToCloud === 'function') saveMasterToCloud(true);
}

function executeWorkTimeCompatPrint() {
    document.body.classList.remove('printing-mode-5');
    const tab5Style = document.getElementById('tab5-print-style-tag');
    if (tab5Style) tab5Style.remove();

    document.body.classList.add('printing-mode-6', 'printing-mode-6-compat');

    let printStyle = document.getElementById('tab6-compat-print-style-tag');
    if (!printStyle) {
        printStyle = document.createElement('style');
        printStyle.id = 'tab6-compat-print-style-tag';
        printStyle.textContent = `
            @page {
                size: A4 portrait !important;
                margin: 8mm 6mm !important;
            }
            @media print {
                body.printing-mode-6 #view-mode-4,
                body.printing-mode-6 #view-mode-5 {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(printStyle);
    }

    const cleanup = () => {
        document.body.classList.remove('printing-mode-6', 'printing-mode-6-compat');
        const st = document.getElementById('tab6-compat-print-style-tag');
        if (st) st.remove();
        window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    setTimeout(() => {
        window.print();
    }, 50);
}

// ==========================================
// スマホ専用 労働管理閲覧ページ
// ==========================================

function openMobileLaborView() {
    const header = document.querySelector('header');
    const main = document.getElementById('main-container');
    const mobileView = document.getElementById('mobile-labor-view');
    if (header) header.classList.add('hidden');
    if (main) main.classList.add('hidden');
    if (mobileView) mobileView.classList.remove('hidden');
    document.body.classList.remove('app-viewport-locked');

    // 動的にシフト種別の並び替えオプションを補完
    const sortSelect = document.getElementById('mobile-labor-sort-select');
    if (sortSelect) {
        Array.from(sortSelect.querySelectorAll('option[data-shift-sort="1"]')).forEach(opt => opt.remove());
        (state.shiftTypes || []).forEach(st => {
            const opt = document.createElement('option');
            opt.value = `shift_${st.id}:desc`;
            opt.textContent = `${st.name}比率（高い順）`;
            opt.dataset.shiftSort = '1';
            sortSelect.appendChild(opt);
        });
    }

    renderMobileLaborView();
}

function closeMobileLaborView() {
    const header = document.querySelector('header');
    const main = document.getElementById('main-container');
    const mobileView = document.getElementById('mobile-labor-view');
    if (header) header.classList.remove('hidden');
    if (main) main.classList.remove('hidden');
    if (mobileView) mobileView.classList.add('hidden');
    if (typeof updateViewportLock === 'function') {
        updateViewportLock(state.activeTab || 1);
    }
}

function renderMobileLaborView() {
    const mobileView = document.getElementById('mobile-labor-view');
    if (!mobileView || mobileView.classList.contains('hidden')) return;

    const monthDisp = document.getElementById('mobile-labor-month-display');
    if (monthDisp) {
        monthDisp.innerText = `${state.currentYear}年 ${state.currentMonth}月`;
    }

    const searchEl = document.getElementById('mobile-labor-search-input');
    const query = (searchEl ? searchEl.value : '').trim().toLowerCase();

    const sortVal = document.getElementById('mobile-labor-sort-select')?.value || 'default:desc';
    const [sortKey, sortDir] = sortVal.split(':');

    const {
        rows,
        shiftTypes,
        overallDailyAvgWork,
        overallDailyAvgRestraint,
        overallAvgWorkForecast,
        overallAvgRestraintForecast,
        overCount,
        avgWorkDays,
        avgHolidayDays
    } = buildWorkTimeSummaryData(query, { key: sortKey || 'default', dir: sortDir || 'desc' });

    const summaryCardsEl = document.getElementById('mobile-labor-summary-cards');
    if (summaryCardsEl) {
        summaryCardsEl.innerHTML = `
            <div class="bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-2xs">
                <div class="text-[10px] font-bold text-slate-500">対象スタッフ</div>
                <div class="text-sm font-black text-slate-800">${rows.length}名 <span class="text-[10px] font-bold text-slate-500">(稼働${avgWorkDays}/休${avgHolidayDays}日)</span></div>
            </div>
            <div class="${overCount > 0 ? 'bg-rose-50 border-rose-300' : 'bg-emerald-50 border-emerald-200'} border rounded-xl px-3 py-2 shadow-2xs">
                <div class="text-[10px] font-bold ${overCount > 0 ? 'text-rose-700' : 'text-emerald-700'}">284時間超過</div>
                <div class="text-sm font-black ${overCount > 0 ? 'text-rose-700' : 'text-emerald-800'}">${overCount}名</div>
            </div>
            <div class="bg-sky-50 border border-sky-200 rounded-xl px-3 py-2 shadow-2xs">
                <div class="text-[10px] font-bold text-sky-800">1日平均 (労働 / 拘束)</div>
                <div class="text-xs font-black text-sky-950 font-mono">${formatSecondsToHHMMSS(overallDailyAvgWork)} / ${formatSecondsToHHMMSS(overallDailyAvgRestraint)}</div>
            </div>
            <div class="bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2 shadow-2xs">
                <div class="text-[10px] font-bold text-indigo-800">予測計平均 (労働 / 拘束)</div>
                <div class="text-xs font-black text-indigo-950 font-mono">${formatSecondsToHHMMSS(overallAvgWorkForecast)} / ${formatSecondsToHHMMSS(overallAvgRestraintForecast)}</div>
            </div>
        `;
    }

    const cardsEl = document.getElementById('mobile-labor-cards-container');
    if (!cardsEl) return;

    if (rows.length === 0) {
        cardsEl.innerHTML = `
            <div class="bg-white rounded-xl p-8 text-center text-slate-400 font-bold text-xs border border-slate-200">
                該当するスタッフがいません。
            </div>
        `;
        return;
    }

    cardsEl.innerHTML = rows.map((r, idx) => {
        const m = r.member;
        const cardBorder = r.isOverRestraint ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-white';
        const nameCls = r.isOverRestraint ? 'text-rose-700' : 'text-slate-900';
        const restraintBoxCls = r.isOverRestraint
            ? 'bg-rose-100 border-rose-300 text-rose-700'
            : 'bg-amber-50/70 border-amber-200 text-amber-950';

        const shiftBadges = shiftTypes.map(st => {
            const pct = r.shiftPcts[st.id];
            const cnt = r.shiftCounts[st.id] || 0;
            const isOver55 = pct !== null && pct > 55;
            return `
                <span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] ${isOver55 ? 'bg-amber-100 border-amber-400 text-amber-950 font-black' : 'bg-slate-50 border-slate-200 text-slate-700 font-bold'}">
                    <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${st.color}"></span>
                    <span>${st.shortName}: ${formatPctLabel(pct)}</span>
                    <span class="text-[10px] opacity-70">(${cnt}日)</span>
                </span>
            `;
        }).join('');

        return `
            <div class="rounded-xl p-3 border shadow-2xs space-y-2 ${cardBorder}">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="text-[11px] font-bold text-slate-400 w-5 shrink-0">${idx + 1}.</span>
                        <span class="text-sm font-black truncate ${nameCls}">${m.name}</span>
                        ${r.isOverRestraint ? '<span class="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black shrink-0">284h超</span>' : ''}
                    </div>
                    <div class="text-[11px] font-bold shrink-0 flex items-center gap-1.5">
                        <span class="text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">稼働 ${r.workDays}日</span>
                        <span class="text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">休 ${r.holidayDays}日</span>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2">
                    <div class="bg-indigo-50/70 border border-indigo-200 rounded-lg px-2.5 py-1.5">
                        <div class="text-[10px] font-bold text-indigo-700">予測労働時間計 <span class="font-normal text-slate-500">(実${r.actualDayCount}/予${r.predDayCount})</span></div>
                        <div class="text-sm font-black text-indigo-950 font-mono">${formatSecondsToHHMMSS(r.forecastWorkSec)}</div>
                        <div class="text-[10px] text-slate-600 font-mono">1日平均 ${formatSecondsToHHMMSS(r.avgWorkSec)}</div>
                    </div>
                    <div class="border rounded-lg px-2.5 py-1.5 ${restraintBoxCls}">
                        <div class="text-[10px] font-bold">予測拘束時間計</div>
                        <div class="text-sm font-black font-mono">${formatSecondsToHHMMSS(r.forecastRestraintSec)}</div>
                        <div class="text-[10px] opacity-80 font-mono">1日平均 ${formatSecondsToHHMMSS(r.avgRestraintSec)}</div>
                    </div>
                </div>

                <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                    ${shiftBadges}
                </div>
            </div>
        `;
    }).join('');
}
