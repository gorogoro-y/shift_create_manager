// js/tab4_settings.js
// 【タブ4】設定（スタッフ・コース・グループ・属性各種マスター管理）

function onPrintBranchTitleChange(val) {
    state.printBranchTitle = val.trim() || '福岡支店 (ローソンB/C便)';
    const settingInput = document.getElementById('setting-branch-title-input');
    const printInput = document.getElementById('print-branch-title-input');
    if (settingInput) settingInput.value = state.printBranchTitle;
    if (printInput) printInput.value = state.printBranchTitle;
    saveData();
    if (typeof saveMasterToCloud === 'function') {
        saveMasterToCloud(true);
    }
    if (typeof renderPrintTab === 'function') {
        renderPrintTab();
    }
}
window.onPrintBranchTitleChange = onPrintBranchTitleChange;

function renderMode4() {
    if (typeof ensureStaffCodes === 'function') ensureStaffCodes();
    const currentMonthKey = typeof getCurrentMonthKey === 'function' ? getCurrentMonthKey() : `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
    const isRetiredMember = (m) => Boolean(m && m.retireMonth && m.retireMonth < currentMonthKey);
    const retiredCount = state.members.filter(isRetiredMember).length;
    const activeCount = state.members.length - retiredCount;

    const staffCountBadge = document.getElementById('staff-count-badge');
    if (staffCountBadge) staffCountBadge.innerText = activeCount;

    const retiredBadge = document.getElementById('settings-retired-count-badge');
    if (retiredBadge) {
        retiredBadge.innerText = retiredCount;
        retiredBadge.classList.toggle('hidden', retiredCount === 0);
    }

    const showRetiredCb = document.getElementById('settings-show-retired-cb');
    const showRetired = showRetiredCb ? showRetiredCb.checked : false;

    // 帳票拠点名入力欄の同期
    const settingBranchInput = document.getElementById('setting-branch-title-input');
    const printBranchInput = document.getElementById('print-branch-title-input');
    if (settingBranchInput) settingBranchInput.value = state.printBranchTitle || '福岡支店 (ローソンB/C便)';
    if (printBranchInput) printBranchInput.value = state.printBranchTitle || '福岡支店 (ローソンB/C便)';

    const staffTableBody = document.getElementById('staff-master-table-body');
    if (staffTableBody) {
        const visibleEntries = state.members
            .map((m, realIdx) => ({ m, realIdx, retired: isRetiredMember(m) }))
            .filter(entry => showRetired || !entry.retired);

        if (visibleEntries.length === 0) {
            staffTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="p-6 text-center text-slate-400 font-bold bg-slate-50">
                        登録されているスタッフがいません。「＋ スタッフを追加」または「📋 スプレッドシート取り込み」から追加してください。
                    </td>
                </tr>
            `;
        } else {
            staffTableBody.innerHTML = visibleEntries.map(({ m, realIdx: idx, retired }, dispIdx) => {
                const badgesHTML = getMemberBadgesHTML(m);
                const hasRoutes = (state.routes || []).some(r => r.active !== false);
                let ngLabel = 'NGなし';
                let ngCount = 0;
                if (hasRoutes) {
                    const activeRouteIds = new Set((state.routes || []).filter(r => r.active !== false).map(r => r.id));
                    if (Array.isArray(m.ngRoutes)) {
                        ngCount = m.ngRoutes.filter(rid => activeRouteIds.has(rid)).length;
                    } else {
                        const tmp = new Set();
                        (m.ngCourses || []).forEach(cid => getCourseRouteIds(cid).forEach(rid => { if (activeRouteIds.has(rid)) tmp.add(rid); }));
                        ngCount = tmp.size;
                    }
                    if (ngCount > 0) ngLabel = `⚠️ ${ngCount}ルートNG`;
                } else {
                    ngCount = (m.ngCourses || []).length;
                    if (ngCount > 0) ngLabel = `⚠️ ${ngCount}コースNG`;
                }
                const isFirst = idx === 0;
                const isLast = idx === state.members.length - 1;
                const role = getMemberRole(m);

                let roleBadge = '';
                if (role === 'leader') {
                    roleBadge = `<span class="px-2 py-0.5 rounded text-[11px] font-black bg-indigo-100 text-indigo-800 border border-indigo-300 shadow-2xs">👑 リーダー</span>`;
                } else if (role === 'training_only') {
                    roleBadge = `<span class="px-2 py-0.5 rounded text-[11px] font-black bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">🎓 同乗専門</span>`;
                } else if (role === 'standby') {
                    roleBadge = `<span class="px-2 py-0.5 rounded text-[11px] font-black bg-purple-100 text-purple-800 border border-purple-300 shadow-2xs">⏳ 待機</span>`;
                } else {
                    roleBadge = `<span class="px-1.5 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">一般</span>`;
                }

                const periodTags = [];
                if (m.joinMonth) periodTags.push(`<span class="px-1.5 py-0 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">入社 ${m.joinMonth}</span>`);
                if (m.retireMonth) periodTags.push(`<span class="px-1.5 py-0 rounded ${retired ? 'bg-slate-200 text-slate-700 border-slate-300' : 'bg-rose-50 text-rose-700 border-rose-200'} border text-[10px] font-bold">${retired ? '退職済' : '退職予定'} ${m.retireMonth}</span>`);

                return `
                    <tr class="border-b border-slate-200 ${retired ? 'bg-slate-100/80 text-slate-500' : 'hover:bg-slate-50'}">
                        <td class="p-3 text-center">
                            <div class="flex items-center justify-center gap-1">
                                <div class="flex flex-col gap-0.5">
                                    <button onclick="moveMember(${idx}, -1)" ${isFirst ? 'disabled class="text-slate-300 cursor-not-allowed text-[10px] leading-none px-1 py-0.5"' : 'class="text-slate-600 hover:text-indigo-600 hover:bg-slate-200 rounded text-[10px] leading-none font-black px-1 py-0.5 transition"'} title="上へ移動">▲</button>
                                    <button onclick="moveMember(${idx}, 1)" ${isLast ? 'disabled class="text-slate-300 cursor-not-allowed text-[10px] leading-none px-1 py-0.5"' : 'class="text-slate-600 hover:text-indigo-600 hover:bg-slate-200 rounded text-[10px] leading-none font-black px-1 py-0.5 transition"'} title="下へ移動">▼</button>
                                </div>
                                <span class="font-bold text-slate-600 text-xs w-5 text-right">${dispIdx + 1}</span>
                            </div>
                        </td>
                        <td class="p-3 font-mono text-xs font-black ${retired ? 'text-slate-400' : 'text-indigo-700'}">${m.staffCode || '-'}</td>
                        <td class="p-3">${roleBadge}</td>
                        <td class="p-3 font-bold ${retired ? 'text-slate-500' : 'text-slate-800'}">
                            <div>${m.name}</div>
                            ${periodTags.length > 0 ? `<div class="flex items-center gap-1 flex-wrap mt-0.5">${periodTags.join('')}</div>` : ''}
                        </td>
                        <td class="p-3">
                            <div class="flex items-center gap-1 flex-wrap">
                                ${badgesHTML || '<span class="text-xs text-slate-400">なし</span>'}
                            </div>
                        </td>
                        <td class="p-3 text-xs font-bold ${ngCount > 0 ? 'text-rose-600' : 'text-slate-400'}">
                            ${ngLabel}
                        </td>
                        <td class="p-3 text-right">
                            <button onclick="openMemberEditModal('${m.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 rounded text-xs font-bold">編集</button>
                        </td>
                    </tr>
                `;
            }).join('');
        }
    }

    ensureCourseVersions();
    const editingVer = getEditingCourseVersion();
    const editingCourses = editingVer.courses || [];

    renderCourseVersionBar();

    const archivedCourseCount = editingCourses.filter(c => !!c.archived).length;
    const activeCourseCount = editingCourses.length - archivedCourseCount;
    const courseCountBadge = document.getElementById('course-count-badge');
    if (courseCountBadge) courseCountBadge.innerText = activeCourseCount;

    const archivedCourseBadge = document.getElementById('settings-archived-course-count-badge');
    if (archivedCourseBadge) {
        archivedCourseBadge.innerText = archivedCourseCount;
        archivedCourseBadge.classList.toggle('hidden', archivedCourseCount === 0);
    }
    const showArchivedCourses = document.getElementById('settings-show-archived-courses-cb')?.checked || false;

    const courseTableBody = document.getElementById('course-master-table-body');
    if (courseTableBody) {
        editingCourses.sort((a, b) => (a.order || 0) - (b.order || 0));
        const visibleCourseEntries = editingCourses
            .map((crs, realIdx) => ({ crs, realIdx, isArchived: !!crs.archived }))
            .filter(e => showArchivedCourses || !e.isArchived);

        courseTableBody.innerHTML = visibleCourseEntries.map(({ crs, realIdx: idx, isArchived }) => {
            const ngStaffCount = state.members.filter(m => getMemberCourseNGStatus(m, crs).isNG).length;
            const isReq = crs.isRequired !== false;
            const isFirst = idx === 0;
            const isLast = idx === editingCourses.length - 1;
            const routeIds = getCourseRouteIds(crs);
            const routeBadgesHtml = routeIds.length > 0
                ? routeIds.map(rid => {
                    const r = getRouteById(rid);
                    const rName = r ? r.name : '不明';
                    return `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold"><span class="font-mono text-teal-600">${rid}</span><span>${rName}</span></span>`;
                }).join(' ')
                : '<span class="text-[11px] text-slate-400">未設定</span>';
            return `
                <tr class="border-b border-slate-200 ${isArchived ? 'bg-slate-100/80 text-slate-400' : 'hover:bg-slate-50'}">
                    <td class="p-3 text-center">
                        <div class="flex items-center justify-center gap-1">
                            <div class="flex flex-col gap-0.5">
                                <button onclick="moveCourse(${idx}, -1)" ${isFirst ? 'disabled class="text-slate-300 cursor-not-allowed text-[10px] leading-none px-1 py-0.5"' : 'class="text-slate-600 hover:text-sky-600 hover:bg-slate-200 rounded text-[10px] leading-none font-black px-1 py-0.5 transition"'} title="上へ移動">▲</button>
                                <button onclick="moveCourse(${idx}, 1)" ${isLast ? 'disabled class="text-slate-300 cursor-not-allowed text-[10px] leading-none px-1 py-0.5"' : 'class="text-slate-600 hover:text-sky-600 hover:bg-slate-200 rounded text-[10px] leading-none font-black px-1 py-0.5 transition"'} title="下へ移動">▼</button>
                            </div>
                            <span class="font-black text-slate-700 text-xs w-5 text-right">${crs.order}</span>
                        </div>
                    </td>
                    <td class="p-3 text-center">
                        <span class="px-2 py-0.5 rounded text-[11px] font-black ${isArchived ? 'bg-slate-200 text-slate-600 border border-slate-300' : (isReq ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-amber-50 text-amber-700 border border-amber-200')}">
                            ${isArchived ? 'アーカイブ' : (isReq ? '必須' : '任意')}
                        </span>
                    </td>
                    <td class="p-3 font-bold ${isArchived ? 'text-slate-500 line-through' : 'text-slate-800'}">${crs.name}</td>
                    <td class="p-3">
                        <div class="flex items-center gap-1 flex-wrap">${routeBadgesHtml}</div>
                    </td>
                    <td class="p-3 text-xs font-bold ${ngStaffCount > 0 ? 'text-rose-600' : 'text-slate-400'}">
                        ${ngStaffCount > 0 ? `⚠️ ${ngStaffCount}名が担当不可` : '担当不可なし'}
                    </td>
                    <td class="p-3 text-right space-x-1.5">
                        <button onclick="openCourseModal('${crs.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-bold">編集</button>
                        <button onclick="toggleCourseArchive('${crs.id}')" class="px-2 py-1 ${isArchived ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800' : 'bg-amber-100 hover:bg-amber-200 text-amber-800'} rounded text-xs font-bold">
                            ${isArchived ? '復元' : 'アーカイブ'}
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderRouteMasterTable();

    // コース選択グループ（いずれか選択枠）のレンダリング
    const groupCountBadge = document.getElementById('course-group-count-badge');
    if (groupCountBadge) groupCountBadge.innerText = (state.courseGroups || []).length;

    const courseGroupTableBody = document.getElementById('course-group-table-body');
    if (courseGroupTableBody) {
        if (!state.courseGroups || state.courseGroups.length === 0) {
            courseGroupTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="p-6 text-center text-slate-400 font-bold bg-slate-50">
                        登録されているコース選択グループがありません。「＋ 選択グループを追加」から設定してください。
                    </td>
                </tr>
            `;
        } else {
            courseGroupTableBody.innerHTML = state.courseGroups.map(group => {
                const targetCourses = (group.courseIds || []).map(cid => state.courses.find(c => c.id === cid)).filter(Boolean);
                return `
                    <tr class="border-b border-slate-200 hover:bg-slate-50">
                        <td class="p-3 font-bold text-slate-800">
                            <div class="flex items-center gap-1.5">
                                <span class="text-violet-600">🔀</span>
                                <span>${group.name}</span>
                            </div>
                        </td>
                        <td class="p-3 text-center">
                            <span class="px-2.5 py-0.5 rounded-full text-xs font-black bg-violet-100 text-violet-800 border border-violet-200">
                                ${group.requiredCount || 1} 枠
                            </span>
                        </td>
                        <td class="p-3">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                ${targetCourses.length > 0 
                                    ? targetCourses.map(c => `
                                        <span class="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                            ${c.order}. ${c.name}
                                        </span>
                                    `).join('')
                                    : '<span class="text-xs text-rose-500 font-bold">対象コース未選択</span>'
                                }
                            </div>
                        </td>
                        <td class="p-3 text-right space-x-2">
                            <button onclick="openCourseGroupModal('${group.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 rounded text-xs font-bold">編集</button>
                            <button onclick="deleteCourseGroup('${group.id}')" class="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-xs font-bold">削除</button>
                        </td>
                    </tr>
                `;
            }).join('');
        }
    }

    const staffAttrTableBody = document.getElementById('staff-attributes-table-body');
    if (staffAttrTableBody) {
        staffAttrTableBody.innerHTML = state.staffAttributes.map(attr => {
            const count = state.members.filter(m => m.attributes && m.attributes.includes(attr.id)).length;
            return `
                <tr class="border-b border-slate-200 hover:bg-slate-50">
                    <td class="p-3">
                        <span class="text-xs px-2 py-0.5 rounded font-black text-white shadow-2xs" style="background-color:${attr.color}">${attr.shortName || attr.name}</span>
                    </td>
                    <td class="p-3 font-bold text-slate-800">${attr.name}</td>
                    <td class="p-3 font-black text-slate-700">${attr.shortName || attr.name}</td>
                    <td class="p-3 text-xs font-bold text-slate-600">${count}名</td>
                    <td class="p-3 text-right space-x-2">
                        <button onclick="openStaffAttrModal('${attr.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 rounded text-xs font-bold">編集</button>
                        <button onclick="deleteStaffAttr('${attr.id}')" class="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-xs font-bold">削除</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    const shiftTableBody = document.getElementById('shift-types-table-body');
    if (shiftTableBody) {
        shiftTableBody.innerHTML = state.shiftTypes.map(st => {
            return `
                <tr class="border-b border-slate-200 hover:bg-slate-50">
                    <td class="p-3">
                        <span class="w-6 h-6 rounded-full inline-block align-middle border border-slate-300 shadow-2xs" style="background-color:${st.color}"></span>
                    </td>
                    <td class="p-3 font-bold text-slate-800">${st.name}</td>
                    <td class="p-3 font-black text-slate-700">${st.shortName}</td>
                    <td class="p-3 text-center font-bold text-slate-800">${st.count}人</td>
                    <td class="p-3 text-right space-x-2">
                        <button onclick="openShiftModal('${st.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 rounded text-xs font-bold">編集</button>
                        <button onclick="deleteShiftType('${st.id}')" class="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-xs font-bold">削除</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    const colorTableBody = document.getElementById('color-types-table-body');
    if (colorTableBody) {
        colorTableBody.innerHTML = state.colorTypes.map(ct => {
            return `
                <tr class="border-b border-slate-200 hover:bg-slate-50">
                    <td class="p-3">
                        <span class="w-6 h-6 rounded-full inline-block align-middle border border-slate-300 shadow-2xs" style="background-color:${ct.color}"></span>
                    </td>
                    <td class="p-3 font-bold text-slate-800">${ct.name}</td>
                    <td class="p-3 font-black text-slate-700">${ct.shortName || 'なし'}</td>
                    <td class="p-3 text-center">
                        ${ct.printFill ? '<span class="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded text-xs font-bold border border-indigo-200">塗りつぶす</span>' : '<span class="text-xs text-slate-400 font-medium">なし</span>'}
                    </td>
                    <td class="p-3 text-xs text-slate-400 font-medium">カウント対象外</td>
                    <td class="p-3 text-right space-x-2">
                        <button onclick="openColorModal('${ct.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 rounded text-xs font-bold">編集</button>
                        <button onclick="deleteColorType('${ct.id}')" class="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-xs font-bold">削除</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    const holidayTableBody = document.getElementById('holiday-types-table-body');
    if (holidayTableBody) {
        holidayTableBody.innerHTML = (state.holidayTypes || []).map(ht => {
            return `
                <tr class="border-b border-slate-200 hover:bg-slate-50">
                    <td class="p-3">
                        <span class="w-6 h-6 rounded-full inline-block align-middle border border-slate-300 shadow-2xs" style="background-color:${ht.color}"></span>
                    </td>
                    <td class="p-3 font-bold text-slate-800">${ht.name}</td>
                    <td class="p-3 font-black text-slate-700">${ht.shortName}</td>
                    <td class="p-3 text-xs text-slate-500 font-medium">稼働除外・公休管理</td>
                    <td class="p-3 text-right space-x-2">
                        <button onclick="openHolidayModal('${ht.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 rounded text-xs font-bold">編集</button>
                        <button onclick="deleteHolidayType('${ht.id}')" class="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-xs font-bold">削除</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    const badgeTableBody = document.getElementById('badge-types-table-body');
    if (badgeTableBody) {
        const list = state.badgeTypes || [];
        if (list.length === 0) {
            badgeTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="p-4 text-center text-slate-400 font-bold bg-slate-50 text-xs">
                        登録されている予定バッジはありません。「＋ バッジを追加」から登録できます。
                    </td>
                </tr>
            `;
        } else {
            badgeTableBody.innerHTML = list.map(bt => {
                const txtColor = typeof getContrastTextColor === 'function' ? getContrastTextColor(bt.color) : '#ffffff';
                return `
                    <tr class="border-b border-slate-200 hover:bg-slate-50">
                        <td class="p-3">
                            <span class="inline-flex items-center justify-center w-6 h-8 rounded font-black text-[9px] leading-none shadow-2xs" style="background-color:${bt.color}; color:${txtColor}; writing-mode:vertical-rl; text-orientation:upright;">
                                ${bt.shortName || bt.name}
                            </span>
                        </td>
                        <td class="p-3 font-bold text-slate-800">${bt.name}</td>
                        <td class="p-3 font-black text-slate-700">${bt.shortName || ''}</td>
                        <td class="p-3 text-right space-x-2">
                            <button onclick="openBadgeModal('${bt.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 rounded text-xs font-bold">編集</button>
                            <button onclick="deleteBadgeType('${bt.id}')" class="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-xs font-bold">削除</button>
                        </td>
                    </tr>
                `;
            }).join('');
        }
    }
}

function openBadgeModal(id = null) {
    const modal = document.getElementById('badge-modal');
    if (!modal) return;
    document.getElementById('badge-modal-id').value = id || '';
    document.getElementById('badge-modal-title').innerText = id ? '🏷️ 予定バッジの編集' : '🏷️ 予定バッジの追加';

    if (id) {
        const bt = (state.badgeTypes || []).find(b => b.id === id);
        if (bt) {
            document.getElementById('badge-modal-name').value = bt.name || '';
            document.getElementById('badge-modal-short').value = bt.shortName || '';
            document.getElementById('badge-modal-color').value = bt.color || '#7c3aed';
        }
    } else {
        document.getElementById('badge-modal-name').value = '';
        document.getElementById('badge-modal-short').value = '';
        document.getElementById('badge-modal-color').value = '#7c3aed';
    }
    modal.classList.remove('hidden');
}
window.openBadgeModal = openBadgeModal;

function closeBadgeModal() {
    document.getElementById('badge-modal')?.classList.add('hidden');
}
window.closeBadgeModal = closeBadgeModal;

function saveBadgeType() {
    const id = document.getElementById('badge-modal-id').value;
    const name = document.getElementById('badge-modal-name').value.trim();
    const shortName = document.getElementById('badge-modal-short').value.trim() || name.substring(0, 2);
    const color = document.getElementById('badge-modal-color').value || '#7c3aed';

    if (!name) {
        showMessageModal("バッジ名を入力してください。");
        return;
    }
    if (!Array.isArray(state.badgeTypes)) state.badgeTypes = [];

    if (id) {
        const bt = state.badgeTypes.find(b => b.id === id);
        if (bt) {
            bt.name = name;
            bt.shortName = shortName;
            bt.color = color;
        }
    } else {
        state.badgeTypes.push({
            id: 'b_' + Date.now(),
            name: name,
            shortName: shortName,
            color: color
        });
    }

    closeBadgeModal();
    saveData();
    renderAll();
    saveMasterToCloud(true);
}
window.saveBadgeType = saveBadgeType;

function deleteBadgeType(id) {
    state.badgeTypes = (state.badgeTypes || []).filter(b => b.id !== id);
    saveData();
    renderAll();
    saveMasterToCloud(true);
}
window.deleteBadgeType = deleteBadgeType;

function populateCourseRouteSelects(selectedRouteIds = []) {
    const sel1 = document.getElementById('course-modal-route-1');
    const sel2 = document.getElementById('course-modal-route-2');
    if (!sel1 || !sel2) return;

    const r1 = selectedRouteIds[0] || '';
    const r2 = selectedRouteIds[1] || '';
    const routes = (state.routes || []).filter(r => r.active !== false || r.id === r1 || r.id === r2);

    const buildOpts = (emptyLabel, currentVal) => {
        const opts = [`<option value="">${emptyLabel}</option>`];
        routes.forEach(r => {
            const inactiveMark = r.active === false ? ' [廃止]' : '';
            opts.push(`<option value="${r.id}" ${r.id === currentVal ? 'selected' : ''}>${r.id} : ${r.name}${inactiveMark}</option>`);
        });
        return opts.join('');
    };

    sel1.innerHTML = buildOpts('-- 未設定 --', r1);
    sel2.innerHTML = buildOpts('-- なし（単独） --', r2);
}

function openCourseModal(id = null) {
    const editingVer = getEditingCourseVersion();
    const editingCourses = editingVer.courses || [];
    document.getElementById('course-modal-id').value = id || '';
    document.getElementById('course-modal-title').innerText = id ? `コースの編集（${editingVer.name}）` : `コースの追加（${editingVer.name}）`;

    if (id) {
        const crs = editingCourses.find(c => c.id === id);
        if (crs) {
            document.getElementById('course-modal-order').value = crs.order || 1;
            document.getElementById('course-modal-name').value = crs.name;
            document.getElementById('course-modal-required').value = crs.isRequired !== false ? 'true' : 'false';
            populateCourseRouteSelects(getCourseRouteIds(crs));
        }
    } else {
        const nextOrder = editingCourses.length > 0 ? Math.max(...editingCourses.map(c => c.order || 0)) + 1 : 1;
        document.getElementById('course-modal-order').value = nextOrder;
        document.getElementById('course-modal-name').value = '';
        document.getElementById('course-modal-required').value = 'true';
        populateCourseRouteSelects([]);
    }
    document.getElementById('course-modal').classList.remove('hidden');
}

function closeCourseModal() {
    document.getElementById('course-modal').classList.add('hidden');
}

function saveCourse() {
    const editingVer = getEditingCourseVersion();
    if (!Array.isArray(editingVer.courses)) editingVer.courses = [];
    const editingCourses = editingVer.courses;

    const id = document.getElementById('course-modal-id').value;
    const order = parseInt(document.getElementById('course-modal-order').value) || 1;
    const name = document.getElementById('course-modal-name').value.trim();
    const isRequired = document.getElementById('course-modal-required').value === 'true';
    const r1 = document.getElementById('course-modal-route-1')?.value || '';
    const r2 = document.getElementById('course-modal-route-2')?.value || '';
    const routeIds = [];
    if (r1) routeIds.push(r1);
    if (r2 && r2 !== r1) routeIds.push(r2);

    if (!name) return;

    if (id) {
        const crs = editingCourses.find(c => c.id === id);
        if (crs) {
            crs.order = order;
            crs.name = name;
            crs.isRequired = isRequired;
            crs.routeIds = routeIds;
        }
    } else {
        editingCourses.push({
            id: 'c_' + Date.now(),
            order: order,
            name: name,
            isRequired: isRequired,
            routeIds: routeIds
        });
    }

    ensureCourseVersions();
    closeCourseModal();
    renderAll();
    saveMasterToCloud(true);
}

function toggleCourseArchive(id) {
    const editingVer = getEditingCourseVersion();
    const crs = (editingVer.courses || []).find(c => c.id === id);
    if (!crs) return;
    crs.archived = !crs.archived;
    ensureCourseVersions();
    saveData();
    renderAll();
    saveMasterToCloud(true);
    if (typeof showToast === 'function') {
        showToast(crs.archived ? `「${crs.name}」をアーカイブ（非表示）にしました` : `「${crs.name}」をアーカイブから復元しました`);
    }
}
window.toggleCourseArchive = toggleCourseArchive;

function openCourseGroupModal(id = null) {
    const modal = document.getElementById('course-group-modal');
    if (!modal) return;

    document.getElementById('course-group-modal-id').value = id || '';
    document.getElementById('course-group-modal-title').innerText = id ? '🔀 コース選択グループの編集' : '🔀 コース選択グループの追加';

    const container = document.getElementById('course-group-modal-courses-container');
    const targetGroup = id && state.courseGroups ? state.courseGroups.find(g => g.id === id) : null;

    document.getElementById('course-group-modal-name').value = targetGroup ? targetGroup.name : '';
    document.getElementById('course-group-modal-count').value = targetGroup ? (targetGroup.requiredCount || 1) : 1;

    const selectedCourseIds = targetGroup && Array.isArray(targetGroup.courseIds) ? targetGroup.courseIds : [];

    if (container) {
        container.innerHTML = state.courses.map(crs => {
            const isChecked = selectedCourseIds.includes(crs.id);
            return `
                <label class="flex items-center gap-1.5 p-1.5 rounded-md border text-xs cursor-pointer transition select-none ${isChecked ? 'bg-violet-50 border-violet-300 text-violet-800 font-bold' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'}">
                    <input type="checkbox" value="${crs.id}" class="course-group-checkbox text-violet-600 rounded" ${isChecked ? 'checked' : ''}>
                    <span class="truncate">${crs.order}. ${crs.name}</span>
                </label>
            `;
        }).join('');
    }

    modal.classList.remove('hidden');
}

function closeCourseGroupModal() {
    const modal = document.getElementById('course-group-modal');
    if (modal) modal.classList.add('hidden');
}

function saveCourseGroup() {
    if (!state.courseGroups) state.courseGroups = [];

    const id = document.getElementById('course-group-modal-id').value;
    const name = document.getElementById('course-group-modal-name').value.trim();
    const requiredCount = parseInt(document.getElementById('course-group-modal-count').value) || 1;

    if (!name) {
        showMessageModal("グループ名を入力してください。");
        return;
    }

    const cbs = document.querySelectorAll('.course-group-checkbox:checked');
    const selectedCourseIds = Array.from(cbs).map(cb => cb.value);

    if (id) {
        const group = state.courseGroups.find(g => g.id === id);
        if (group) {
            group.name = name;
            group.requiredCount = requiredCount;
            group.courseIds = selectedCourseIds;
        }
    } else {
        state.courseGroups.push({
            id: 'cg_' + Date.now(),
            name: name,
            requiredCount: requiredCount,
            courseIds: selectedCourseIds
        });
    }

    closeCourseGroupModal();
    renderAll();
    saveMasterToCloud(true);
}

function deleteCourseGroup(id) {
    if (!state.courseGroups) return;
    state.courseGroups = state.courseGroups.filter(g => g.id !== id);
    renderAll();
    saveMasterToCloud(true);
}

function openCourseImportModal() {
    document.getElementById('course-import-textarea').value = '';
    document.getElementById('course-import-modal').classList.remove('hidden');
}

function closeCourseImportModal() {
    document.getElementById('course-import-modal').classList.add('hidden');
}

function executeCourseImport() {
    const text = document.getElementById('course-import-textarea').value.trim();
    if (!text) return;

    const editingVer = getEditingCourseVersion();
    if (!Array.isArray(editingVer.courses)) editingVer.courses = [];

    const mode = document.querySelector('input[name="course-import-mode"]:checked').value;
    if (mode === 'replace') {
        editingVer.courses = [];
    }

    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    let addedCount = 0;

    lines.forEach((line, idx) => {
        const parts = line.split(/[\t,]/).map(p => p.trim());
        let order = (editingVer.courses.length + 1);
        let name = '';
        let isRequired = true;

        if (parts.length >= 3 && !isNaN(parseInt(parts[0]))) {
            order = parseInt(parts[0]);
            name = parts[1];
            if (['任意', '臨時', '予備', 'false', '0'].includes(parts[2])) {
                isRequired = false;
            }
        } else if (parts.length === 2) {
            if (!isNaN(parseInt(parts[0]))) {
                order = parseInt(parts[0]);
                name = parts[1];
            } else {
                name = parts[0];
                if (['任意', '臨時', '予備', 'false', '0'].includes(parts[1])) {
                    isRequired = false;
                }
            }
        } else {
            name = parts[0];
        }

        if (name) {
            editingVer.courses.push({
                id: 'c_' + Date.now() + '_' + idx,
                order: order,
                name: name,
                isRequired: isRequired
            });
            addedCount++;
        }
    });

    ensureCourseVersions();
    closeCourseImportModal();
    renderAll();
    saveMasterToCloud(true);
    showMessageModal(`「${editingVer.name}」に${addedCount}件のコースを取り込みました！`);
}

function populateMemberMonthSelects(prefix, ymStr) {
    const yearEl = document.getElementById(`member-edit-${prefix}-year`);
    const monthEl = document.getElementById(`member-edit-${prefix}-month`);
    if (!yearEl || !monthEl) return;

    const match = (ymStr || '').trim().match(/^(\d{4})-(\d{2})$/);
    const selYear = match ? parseInt(match[1], 10) : null;
    const selMonth = match ? match[2] : '';

    const baseYear = state.currentYear || new Date().getFullYear();
    const minYear = Math.min(2020, baseYear - 5, selYear || baseYear);
    const maxYear = Math.max(baseYear + 5, selYear || baseYear);

    let yHtml = `<option value="">年（未設定）</option>`;
    for (let y = minYear; y <= maxYear; y++) {
        yHtml += `<option value="${y}" ${selYear === y ? 'selected' : ''}>${y}年</option>`;
    }
    yearEl.innerHTML = yHtml;

    let mHtml = `<option value="">月</option>`;
    for (let m = 1; m <= 12; m++) {
        const mm = String(m).padStart(2, '0');
        mHtml += `<option value="${mm}" ${selMonth === mm ? 'selected' : ''}>${m}月</option>`;
    }
    monthEl.innerHTML = mHtml;
}

function clearMemberMonthSelect(prefix) {
    const yearEl = document.getElementById(`member-edit-${prefix}-year`);
    const monthEl = document.getElementById(`member-edit-${prefix}-month`);
    if (yearEl) yearEl.value = '';
    if (monthEl) monthEl.value = '';
}
window.clearMemberMonthSelect = clearMemberMonthSelect;

function readMemberMonthSelect(prefix) {
    const y = (document.getElementById(`member-edit-${prefix}-year`)?.value || '').trim();
    const m = (document.getElementById(`member-edit-${prefix}-month`)?.value || '').trim();
    if (!y && !m) return '';
    if (!y || !m) return undefined;
    return `${y}-${m}`;
}

function openMemberEditModal(memberId = null) {
    if (typeof ensureStaffCodes === 'function') ensureStaffCodes();
    const titleEl = document.getElementById('member-edit-modal-title');
    const codeDisplayEl = document.getElementById('member-edit-staff-code-display');
    const member = memberId ? state.members.find(m => m.id === memberId) : null;

    document.getElementById('member-edit-id').value = memberId || '';

    const roleSelect = document.getElementById('member-edit-role');

    if (member) {
        titleEl.innerText = '👤 スタッフ情報の編集';
        if (codeDisplayEl) codeDisplayEl.innerText = member.staffCode || generateNextStaffCode();
        document.getElementById('member-edit-name').value = member.name;
        if (roleSelect) roleSelect.value = getMemberRole(member);
        populateMemberMonthSelects('join', member.joinMonth || '');
        populateMemberMonthSelects('retire', member.retireMonth || '');
    } else {
        titleEl.innerText = '👤 スタッフの新規追加';
        if (codeDisplayEl) codeDisplayEl.innerText = generateNextStaffCode();
        document.getElementById('member-edit-name').value = '';
        if (roleSelect) roleSelect.value = 'normal';
        populateMemberMonthSelects('join', '');
        populateMemberMonthSelects('retire', '');
    }

    const attrContainer = document.getElementById('member-edit-attributes-container');
    const currentAttrs = member ? (member.attributes || []) : [];
    attrContainer.innerHTML = state.staffAttributes.map(attr => {
        const isChecked = currentAttrs.includes(attr.id);
        return `
            <label class="flex items-center gap-2 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                <input type="checkbox" value="${attr.id}" class="member-attr-checkbox text-indigo-600 rounded" ${isChecked ? 'checked' : ''}>
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${attr.color}"></span>
                <span class="font-bold text-slate-700 truncate">${attr.name}</span>
            </label>
        `;
    }).join('');

    const ngContainer = document.getElementById('member-edit-ng-courses-container');
    const activeRoutes = (state.routes || []).filter(r => r.active !== false);
    if (activeRoutes.length > 0) {
        let currentNgRoutes = [];
        if (member) {
            if (Array.isArray(member.ngRoutes)) {
                currentNgRoutes = member.ngRoutes;
            } else {
                const initSet = new Set();
                (member.ngCourses || []).forEach(cid => getCourseRouteIds(cid).forEach(rid => initSet.add(rid)));
                currentNgRoutes = Array.from(initSet);
            }
        }
        ngContainer.innerHTML = activeRoutes.map(r => {
            const isNG = currentNgRoutes.includes(r.id);
            return `
                <label class="flex items-center gap-1.5 p-1.5 rounded-md border text-xs cursor-pointer transition select-none ${isNG ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'}" title="${r.id} : ${r.name}${r.memo ? ' (' + r.memo + ')' : ''}">
                    <input type="checkbox" value="${r.id}" class="member-ng-route-checkbox text-rose-600 rounded" ${isNG ? 'checked' : ''}>
                    <span class="truncate"><span class="font-mono text-[10px] text-teal-700 mr-0.5">${r.id}</span>${r.name}</span>
                </label>
            `;
        }).join('');
    } else {
        const currentNG = member ? (member.ngCourses || []) : [];
        ngContainer.innerHTML = state.courses.map(crs => {
            const isNG = currentNG.includes(crs.id);
            return `
                <label class="flex items-center gap-1.5 p-1.5 rounded-md border text-xs cursor-pointer transition select-none ${isNG ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'}">
                    <input type="checkbox" value="${crs.id}" class="member-ng-checkbox text-rose-600 rounded" ${isNG ? 'checked' : ''}>
                    <span class="truncate">${crs.order}. ${crs.name}</span>
                </label>
            `;
        }).join('');
    }

    // 休みルール設定の反映
    const rule = member ? member.holidayRule : null;
    const ruleType = rule && rule.type ? rule.type : 'none';
    document.querySelectorAll('input[name="member-holiday-rule-type"]').forEach(r => {
        r.checked = (r.value === ruleType);
    });
    const intervalInput = document.getElementById('member-edit-holiday-interval');
    if (intervalInput) {
        intervalInput.value = (rule && rule.type === 'interval' && rule.days) ? rule.days : 4;
    }
    const selectedWeekdays = (rule && rule.type === 'weekdays' && Array.isArray(rule.weekdays)) ? rule.weekdays : [];
    document.querySelectorAll('.member-holiday-weekday-cb').forEach(cb => {
        cb.checked = selectedWeekdays.includes(parseInt(cb.value, 10));
    });
    onMemberHolidayRuleTypeChange();

    document.getElementById('member-edit-modal').classList.remove('hidden');
}

function onMemberHolidayRuleTypeChange() {
    const selected = document.querySelector('input[name="member-holiday-rule-type"]:checked');
    const ruleType = selected ? selected.value : 'none';
    const intervalBox = document.getElementById('member-holiday-rule-interval-box');
    const weekdaysBox = document.getElementById('member-holiday-rule-weekdays-box');
    if (intervalBox) intervalBox.classList.toggle('hidden', ruleType !== 'interval');
    if (weekdaysBox) weekdaysBox.classList.toggle('hidden', ruleType !== 'weekdays');
}

function closeMemberEditModal() {
    document.getElementById('member-edit-modal').classList.add('hidden');
}

function saveMemberEdit() {
    const memberId = document.getElementById('member-edit-id').value;
    const newName = document.getElementById('member-edit-name').value.trim();
    if (!newName) {
        showMessageModal("スタッフ名を入力してください。");
        return;
    }

    const roleSelect = document.getElementById('member-edit-role');
    const selectedRole = roleSelect ? roleSelect.value : 'normal';
    const joinMonth = readMemberMonthSelect('join');
    const retireMonth = readMemberMonthSelect('retire');
    if (joinMonth === undefined) {
        showMessageModal("入社月は「年」と「月」の両方を選択してください（解除する場合はクリアを押してください）。");
        return;
    }
    if (retireMonth === undefined) {
        showMessageModal("退職月は「年」と「月」の両方を選択してください（解除する場合はクリアを押してください）。");
        return;
    }
    if (joinMonth && retireMonth && joinMonth > retireMonth) {
        showMessageModal("入社月は退職月以前の年月を指定してください。");
        return;
    }

    const attrCbs = document.querySelectorAll('.member-attr-checkbox:checked');
    const selectedAttrs = Array.from(attrCbs).map(cb => cb.value);

    const hasRouteNgCbs = document.querySelectorAll('.member-ng-route-checkbox').length > 0;
    let selectedNgRoutes = null;
    let selectedNGs = [];
    if (hasRouteNgCbs) {
        selectedNgRoutes = Array.from(document.querySelectorAll('.member-ng-route-checkbox:checked')).map(cb => cb.value);
        const ngRouteSet = new Set(selectedNgRoutes);
        // 後方互換のため、紐づく全ルートがNGのコースを ngCourses にも同期
        selectedNGs = (state.courses || []).filter(crs => {
            const rIds = getCourseRouteIds(crs);
            return rIds.length > 0 && rIds.every(rid => ngRouteSet.has(rid));
        }).map(crs => crs.id);
    } else {
        const ngCbs = document.querySelectorAll('.member-ng-checkbox:checked');
        selectedNGs = Array.from(ngCbs).map(cb => cb.value);
    }

    const ruleTypeEl = document.querySelector('input[name="member-holiday-rule-type"]:checked');
    const ruleType = ruleTypeEl ? ruleTypeEl.value : 'none';
    let holidayRule = null;
    if (ruleType === 'interval') {
        const daysVal = parseInt(document.getElementById('member-edit-holiday-interval').value, 10);
        if (!isNaN(daysVal) && daysVal >= 1) {
            holidayRule = { type: 'interval', days: daysVal };
        }
    } else if (ruleType === 'weekdays') {
        const wds = Array.from(document.querySelectorAll('.member-holiday-weekday-cb:checked')).map(cb => parseInt(cb.value, 10));
        if (wds.length > 0) {
            holidayRule = { type: 'weekdays', weekdays: wds };
        }
    }

    if (memberId) {
        const member = state.members.find(m => m.id === memberId);
        if (member) {
            member.name = newName;
            member.role = selectedRole;
            member.joinMonth = joinMonth;
            member.retireMonth = retireMonth;
            member.attributes = selectedAttrs;
            member.ngCourses = selectedNGs;
            if (selectedNgRoutes !== null) member.ngRoutes = selectedNgRoutes;
            member.holidayRule = holidayRule;
        }
    } else {
        const newMember = {
            id: 'm_' + Date.now(),
            staffCode: typeof generateNextStaffCode === 'function' ? generateNextStaffCode() : '',
            name: newName,
            role: selectedRole,
            joinMonth: joinMonth,
            retireMonth: retireMonth,
            attributes: selectedAttrs,
            ngCourses: selectedNGs,
            holidayRule: holidayRule
        };
        if (selectedNgRoutes !== null) newMember.ngRoutes = selectedNgRoutes;
        state.members.push(newMember);
    }

    closeMemberEditModal();
    renderAll();
    saveMasterToCloud(true);
}

// スタッフ一覧をスプレッドシート形式（TSV）でクリップボードへ書き出し
async function copyStaffForExternalProject() {
    if (typeof ensureStaffCodes === 'function') ensureStaffCodes();
    const members = state.members || [];
    if (members.length === 0) {
        showMessageModal("書き出すスタッフデータがありません。");
        return;
    }

    const currentMonthKey = typeof getCurrentMonthKey === 'function' ? getCurrentMonthKey() : `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
    const roleLabelMap = {
        leader: 'リーダー',
        training_only: '同乗専門',
        standby: '待機',
        normal: '一般'
    };

    const header = ['社員コード', 'スタッフ名', '区分', '入社月', '退職月', '状態', '保有属性'].join('\t');
    const rows = members.map(m => {
        const role = getMemberRole(m);
        const retired = Boolean(m.retireMonth && m.retireMonth < currentMonthKey);
        const attrs = (m.attributes || [])
            .map(aid => (state.staffAttributes || []).find(a => a.id === aid)?.name || '')
            .filter(Boolean)
            .join(', ');
        return [
            m.staffCode || '',
            m.name || '',
            roleLabelMap[role] || '一般',
            m.joinMonth || '',
            m.retireMonth || '',
            retired ? '退職済' : '在籍',
            attrs
        ].join('\t');
    });
    const text = [header, ...rows].join('\n');

    try {
        await navigator.clipboard.writeText(text);
        showMessageModal(`スタッフ一覧（${members.length}名・スプレッドシート形式）をコピーしました！\nスプレッドシートや別プロジェクトへそのまま貼り付けできます。`);
    } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showMessageModal(`スタッフ一覧（${members.length}名・スプレッドシート形式）をコピーしました！`);
    }
}
window.copyStaffForExternalProject = copyStaffForExternalProject;

function moveMember(index, direction) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= state.members.length) return;

    const temp = state.members[index];
    state.members[index] = state.members[newIndex];
    state.members[newIndex] = temp;

    renderAll();
    saveMasterToCloud(true);
}

function moveCourse(index, direction) {
    const editingVer = getEditingCourseVersion();
    const editingCourses = editingVer.courses || [];
    editingCourses.sort((a, b) => (a.order || 0) - (b.order || 0));

    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= editingCourses.length) return;

    const temp = editingCourses[index];
    editingCourses[index] = editingCourses[newIndex];
    editingCourses[newIndex] = temp;

    editingCourses.forEach((crs, i) => {
        crs.order = i + 1;
    });

    ensureCourseVersions();
    renderAll();
    saveMasterToCloud(true);
}


function initDefaultMembers() {
    state.members = [
        { id: 'm_1', name: 'スタッフ 01', attributes: ['attr_1t', 'attr_tenko'], ngCourses: [] },
        { id: 'm_2', name: 'スタッフ 02', attributes: ['attr_night'], ngCourses: ['c_01'] }
    ];
}

function saveAsDefaultMaster() {
    try {
        localStorage.setItem('shift_app_default_shift_types', JSON.stringify(state.shiftTypes));
        localStorage.setItem('shift_app_default_color_types', JSON.stringify(state.colorTypes));
        localStorage.setItem('shift_app_default_holiday_types', JSON.stringify(state.holidayTypes));
        localStorage.setItem('shift_app_default_staff_attributes', JSON.stringify(state.staffAttributes));
        localStorage.setItem('shift_app_default_courses', JSON.stringify(state.courses));
        saveMasterToCloud(true);
        showMessageModal("現在の設定を「デフォルト設定」として保存しました！");
    } catch (e) {
        console.error("Failed to save default master", e);
        showMessageModal("デフォルト設定の保存に失敗しました。");
    }
}

function resetToDefaultMaster() {
    const defShift = localStorage.getItem('shift_app_default_shift_types');
    const defColor = localStorage.getItem('shift_app_default_color_types');
    const defHoliday = localStorage.getItem('shift_app_default_holiday_types');
    const defStaffAttr = localStorage.getItem('shift_app_default_staff_attributes');
    const defCourses = localStorage.getItem('shift_app_default_courses');

    if (!defShift && !defColor && !defHoliday && !defStaffAttr && !defCourses) {
        showMessageModal("保存されたデフォルト設定がありません。");
        return;
    }

    try {
        if (defShift) state.shiftTypes = JSON.parse(defShift);
        if (defColor) state.colorTypes = JSON.parse(defColor);
        if (defHoliday) state.holidayTypes = JSON.parse(defHoliday);
        if (defStaffAttr) state.staffAttributes = JSON.parse(defStaffAttr);
        if (defCourses) state.courses = JSON.parse(defCourses);
        renderAll();
        saveMasterToCloud(true);
        showMessageModal("デフォルト設定を読み込み、属性とコース一覧を復元しました。");
    } catch (e) {
        console.error("Failed to reset default master", e);
        showMessageModal("デフォルト設定の読み込みに失敗しました。");
    }
}



function openStaffAttrModal(id = null) {
    document.getElementById('staff-attr-modal-id').value = id || '';
    document.getElementById('staff-attr-modal-title').innerText = id ? 'スタッフ属性の編集' : 'スタッフ属性の追加';

    if (id) {
        const attr = state.staffAttributes.find(a => a.id === id);
        if (attr) {
            document.getElementById('staff-attr-modal-name').value = attr.name;
            document.getElementById('staff-attr-modal-short').value = attr.shortName || '';
            document.getElementById('staff-attr-modal-color').value = attr.color;
        }
    } else {
        document.getElementById('staff-attr-modal-name').value = '';
        document.getElementById('staff-attr-modal-short').value = '';
        document.getElementById('staff-attr-modal-color').value = getRandomColor();
    }
    document.getElementById('staff-attr-modal').classList.remove('hidden');
}

function closeStaffAttrModal() {
    document.getElementById('staff-attr-modal').classList.add('hidden');
}

function saveStaffAttr() {
    const id = document.getElementById('staff-attr-modal-id').value;
    const name = document.getElementById('staff-attr-modal-name').value.trim();
    const shortName = document.getElementById('staff-attr-modal-short').value.trim() || name.substring(0, 2);
    const color = document.getElementById('staff-attr-modal-color').value;

    if (!name) return;

    if (id) {
        const attr = state.staffAttributes.find(a => a.id === id);
        if (attr) {
            attr.name = name;
            attr.shortName = shortName;
            attr.color = color;
        }
    } else {
        state.staffAttributes.push({
            id: 'attr_' + Date.now(),
            name: name,
            shortName: shortName,
            color: color
        });
    }

    closeStaffAttrModal();
    renderAll();
    saveMasterToCloud(true);
}

function deleteStaffAttr(id) {
    state.staffAttributes = state.staffAttributes.filter(a => a.id !== id);
    state.members.forEach(m => {
        if (m.attributes) {
            m.attributes = m.attributes.filter(attrId => attrId !== id);
        }
    });
    if (state.activeStaffFilter === id) {
        state.activeStaffFilter = null;
    }
    if (state.activeAssignmentStaffFilter === id) {
        state.activeAssignmentStaffFilter = null;
    }
    renderAll();
    saveMasterToCloud(true);
}

function openStaffImportModal() {
    document.getElementById('staff-import-textarea').value = '';
    document.getElementById('staff-import-modal').classList.remove('hidden');
}

function closeStaffImportModal() {
    document.getElementById('staff-import-modal').classList.add('hidden');
}

function executeStaffImport() {
    const text = document.getElementById('staff-import-textarea').value.trim();
    if (!text) return;

    const mode = document.querySelector('input[name="staff-import-mode"]:checked').value;
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    if (lines.length === 0) return;

    if (mode === 'replace') {
        state.members = [];
    }

    const firstLineParts = lines[0].split(/[\t,]/).map(p => p.trim());
    const hasHeader = firstLineParts.length > 1;

    let startIndex = 0;
    let attrColMap = [];

    if (hasHeader) {
        startIndex = 1;
        for (let col = 1; col < firstLineParts.length; col++) {
            const colName = firstLineParts[col];
            if (!colName) continue;

            let existingAttr = state.staffAttributes.find(a => a.name === colName || a.shortName === colName);
            if (!existingAttr) {
                existingAttr = {
                    id: 'attr_' + Date.now() + '_' + col,
                    name: colName,
                    shortName: colName.substring(0, 2),
                    color: getRandomColor()
                };
                state.staffAttributes.push(existingAttr);
            }
            attrColMap.push({ colIndex: col, attrId: existingAttr.id });
        }
    }

    let importedCount = 0;
    for (let i = startIndex; i < lines.length; i++) {
        const parts = lines[i].split(/[\t,]/).map(p => p.trim());
        const name = parts[0];
        if (!name) continue;

        const assignedAttrs = [];

        if (hasHeader) {
            attrColMap.forEach(map => {
                const cellVal = parts[map.colIndex] || '';
                if (['〇', '○', '1', '有', 'true', 'TRUE', 'ok', 'OK', 'レ'].includes(cellVal) || cellVal.length > 0) {
                    assignedAttrs.push(map.attrId);
                }
            });
        }

        state.members.push({
            id: 'm_' + Date.now() + '_' + i,
            staffCode: typeof generateNextStaffCode === 'function' ? generateNextStaffCode() : '',
            name: name,
            attributes: assignedAttrs,
            ngCourses: []
        });
        importedCount++;
    }

    closeStaffImportModal();
    renderAll();
    saveMasterToCloud(true);
    showMessageModal(`${importedCount}名のスタッフを取り込みました！`);
}

function openShiftImportModal() {
    document.getElementById('shift-import-textarea').value = '';
    document.getElementById('shift-import-modal').classList.remove('hidden');
}

function closeShiftImportModal() {
    document.getElementById('shift-import-modal').classList.add('hidden');
}

function executeShiftImport() {
    const text = document.getElementById('shift-import-textarea').value.trim();
    if (!text) return;

    const mode = document.querySelector('input[name="shift-import-mode"]:checked').value;
    if (mode === 'replace') state.shiftTypes = [];

    const lines = text.split('\n');
    let count = 0;

    lines.forEach((line, idx) => {
        const parts = line.split(/[\t,]/).map(p => p.trim());
        if (parts.length >= 1 && parts[0] !== '') {
            const shiftName = parts[0];
            const shortName = parts[1] || shiftName.substring(0, 1);
            const targetCount = parseInt(parts[2]) || 1;

            state.shiftTypes.push({
                id: 's_' + Date.now() + '_' + idx,
                name: shiftName,
                shortName: shortName,
                count: targetCount,
                color: getRandomColor()
            });
            count++;
        }
    });

    closeShiftImportModal();
    renderAll();
    saveMasterToCloud(true);
    showMessageModal(`${count}件のシフト属性を取り込みました。`);
}

function openColorImportModal() {
    document.getElementById('color-import-textarea').value = '';
    document.getElementById('color-import-modal').classList.remove('hidden');
}

function closeColorImportModal() {
    document.getElementById('color-import-modal').classList.add('hidden');
}

function executeColorImport() {
    const text = document.getElementById('color-import-textarea').value.trim();
    if (!text) return;

    const mode = document.querySelector('input[name="color-import-mode"]:checked').value;
    if (mode === 'replace') state.colorTypes = [];

    const lines = text.split('\n');
    let count = 0;

    lines.forEach((line, idx) => {
        const parts = line.split(/[\t,]/).map(p => p.trim());
        if (parts.length >= 1 && parts[0] !== '') {
            const colorName = parts[0];
            const shortName = parts[1] || '';

            state.colorTypes.push({
                id: 'c_' + Date.now() + '_' + idx,
                name: colorName,
                shortName: shortName,
                color: getRandomColor(),
                printFill: false
            });
            count++;
        }
    });

    closeColorImportModal();
    renderAll();
    saveMasterToCloud(true);
    showMessageModal(`${count}件のカラー属性を取り込みました。`);
}

function openShiftModal(id = null) {
    document.getElementById('shift-modal-id').value = id || '';
    document.getElementById('shift-modal-title').innerText = id ? 'シフト属性の編集' : 'シフト属性の追加';

    if (id) {
        const st = state.shiftTypes.find(s => s.id === id);
        if (st) {
            document.getElementById('shift-modal-name').value = st.name;
            document.getElementById('shift-modal-short').value = st.shortName;
            document.getElementById('shift-modal-count').value = st.count;
            document.getElementById('shift-modal-color').value = st.color;
        }
    } else {
        document.getElementById('shift-modal-name').value = '';
        document.getElementById('shift-modal-short').value = '';
        document.getElementById('shift-modal-count').value = 14;
        document.getElementById('shift-modal-color').value = getRandomColor();
    }
    document.getElementById('shift-modal').classList.remove('hidden');
}

function closeShiftModal() {
    document.getElementById('shift-modal').classList.add('hidden');
}

function saveShiftType() {
    const id = document.getElementById('shift-modal-id').value;
    const name = document.getElementById('shift-modal-name').value.trim();
    const shortName = document.getElementById('shift-modal-short').value.trim() || name.substring(0, 1);
    const count = parseInt(document.getElementById('shift-modal-count').value) || 0;
    const color = document.getElementById('shift-modal-color').value;

    if (!name) return;

    if (id) {
        const st = state.shiftTypes.find(s => s.id === id);
        if (st) {
            st.name = name;
            st.shortName = shortName;
            st.count = count;
            st.color = color;
        }
    } else {
        state.shiftTypes.push({
            id: 's_' + Date.now(),
            name: name,
            shortName: shortName,
            count: count,
            color: color
        });
    }

    closeShiftModal();
    renderAll();
    saveMasterToCloud(true);
}

function deleteShiftType(id) {
    state.shiftTypes = state.shiftTypes.filter(s => s.id !== id);
    renderAll();
    saveMasterToCloud(true);
}

function openColorModal(id = null) {
    document.getElementById('color-modal-id').value = id || '';
    document.getElementById('color-modal-title').innerText = id ? 'カラー属性の編集' : 'カラー属性の追加';

    if (id) {
        const ct = state.colorTypes.find(c => c.id === id);
        if (ct) {
            document.getElementById('color-modal-name').value = ct.name;
            document.getElementById('color-modal-short').value = ct.shortName || '';
            document.getElementById('color-modal-color').value = ct.color;
            const printFillEl = document.getElementById('color-modal-print-fill');
            if (printFillEl) printFillEl.checked = !!ct.printFill;
        }
    } else {
        document.getElementById('color-modal-name').value = '';
        document.getElementById('color-modal-short').value = '';
        document.getElementById('color-modal-color').value = getRandomColor();
        const printFillEl = document.getElementById('color-modal-print-fill');
        if (printFillEl) printFillEl.checked = false;
    }
    document.getElementById('color-modal').classList.remove('hidden');
}

function closeColorModal() {
    document.getElementById('color-modal').classList.add('hidden');
}

function saveColorType() {
    const id = document.getElementById('color-modal-id').value;
    const name = document.getElementById('color-modal-name').value.trim();
    const shortName = document.getElementById('color-modal-short').value.trim();
    const color = document.getElementById('color-modal-color').value;
    const printFillEl = document.getElementById('color-modal-print-fill');
    const printFill = printFillEl ? printFillEl.checked : false;

    if (!name) return;

    if (id) {
        const ct = state.colorTypes.find(c => c.id === id);
        if (ct) {
            ct.name = name;
            ct.shortName = shortName;
            ct.color = color;
            ct.printFill = printFill;
        }
    } else {
        state.colorTypes.push({
            id: 'c_' + Date.now(),
            name: name,
            shortName: shortName,
            color: color,
            printFill: printFill
        });
    }

    closeColorModal();
    renderAll();
    saveMasterToCloud(true);
}

function deleteColorType(id) {
    state.colorTypes = state.colorTypes.filter(c => c.id !== id);
    renderAll();
    saveMasterToCloud(true);
}

function openHolidayModal(id = null) {
    document.getElementById('holiday-modal-id').value = id || '';
    document.getElementById('holiday-modal-title').innerText = id ? '休みスタンプの編集' : '休みスタンプの追加';

    if (id) {
        const ht = state.holidayTypes.find(h => h.id === id);
        if (ht) {
            document.getElementById('holiday-modal-name').value = ht.name;
            document.getElementById('holiday-modal-short').value = ht.shortName;
            document.getElementById('holiday-modal-color').value = ht.color;
        }
    } else {
        document.getElementById('holiday-modal-name').value = '';
        document.getElementById('holiday-modal-short').value = '';
        document.getElementById('holiday-modal-color').value = getRandomColor();
    }
    document.getElementById('holiday-modal').classList.remove('hidden');
}

function closeHolidayModal() {
    document.getElementById('holiday-modal').classList.add('hidden');
}

function saveHolidayType() {
    const id = document.getElementById('holiday-modal-id').value;
    const name = document.getElementById('holiday-modal-name').value.trim();
    const shortName = document.getElementById('holiday-modal-short').value.trim() || name.substring(0, 1);
    const color = document.getElementById('holiday-modal-color').value;

    if (!name) {
        showMessageModal("スタンプ名称を入力してください。");
        return;
    }
    if (!shortName) {
        showMessageModal("略称を入力してください。");
        return;
    }

    if (id) {
        const ht = state.holidayTypes.find(h => h.id === id);
        if (ht) {
            ht.name = name;
            ht.shortName = shortName;
            ht.color = color;
        }
    } else {
        state.holidayTypes.push({
            id: 'h_' + Date.now(),
            name: name,
            shortName: shortName,
            color: color
        });
    }

    closeHolidayModal();
    renderAll();
    saveMasterToCloud(true);
}

function deleteHolidayType(id) {
    if (state.holidayTypes.length <= 1) {
        showMessageModal("最低1つの休みスタンプが必要です。");
        return;
    }
    state.holidayTypes = state.holidayTypes.filter(h => h.id !== id);
    renderAll();
    saveMasterToCloud(true);
}

// ==========================================
// ルートID（裏番号）マスター管理・過去データ一括移行
// ==========================================

function getCoursesContainingRoute(routeId) {
    const editingVer = getEditingCourseVersion();
    return (editingVer?.courses || []).filter(c => getCourseRouteIds(c).includes(routeId));
}

// --- コース構成バージョン管理UI ---
function renderCourseVersionBar() {
    ensureCourseVersions();
    const tabsEl = document.getElementById('course-version-tabs');
    const infoEl = document.getElementById('course-version-info-line');
    const delBtn = document.getElementById('course-version-delete-btn');
    if (!tabsEl) return;

    const versions = state.courseVersions || [];
    const editingVer = getEditingCourseVersion();

    tabsEl.innerHTML = versions.map(v => {
        const isSelected = v.id === editingVer.id;
        const period = getCourseVersionPeriodLabel(v);
        return `
            <button type="button"
                    onclick="selectEditingCourseVersion('${v.id}')"
                    class="px-2.5 py-1 rounded-lg text-xs font-bold transition border ${isSelected ? 'bg-sky-600 text-white border-sky-700 shadow-2xs' : 'bg-white text-slate-700 border-slate-300 hover:bg-sky-100/70'}">
                <span>${v.name}</span>
                <span class="ml-1 text-[10px] ${isSelected ? 'text-sky-100' : 'text-slate-400'}">(${period})</span>
            </button>
        `;
    }).join('');

    if (infoEl) {
        const period = getCourseVersionPeriodLabel(editingVer);
        infoEl.innerHTML = `現在編集中：<span class="underline">${editingVer.name}</span>（適用期間：<span class="font-mono">${period}</span> ／ ${(editingVer.courses || []).length}コース）※他タブでは日付に応じて自動切替されます`;
    }
    if (delBtn) {
        delBtn.classList.toggle('hidden', versions.length <= 1);
    }
}

function selectEditingCourseVersion(verId) {
    state.editingCourseVersionId = verId;
    renderMode4();
}
window.selectEditingCourseVersion = selectEditingCourseVersion;

function openCourseVersionModal(mode = 'create') {
    ensureCourseVersions();
    const modal = document.getElementById('course-version-modal');
    if (!modal) return;

    const editingVer = getEditingCourseVersion();
    document.getElementById('course-version-modal-mode').value = mode;
    document.getElementById('course-version-modal-id').value = mode === 'edit' ? editingVer.id : '';
    document.getElementById('course-version-modal-title').innerText = mode === 'edit' ? '📅 バージョンの開始日・名前編集' : '📅 新バージョンの作成（コピー）';
    document.getElementById('course-version-modal-copy-note')?.classList.toggle('hidden', mode === 'edit');

    if (mode === 'edit') {
        document.getElementById('course-version-modal-name').value = editingVer.name || '';
        document.getElementById('course-version-modal-from').value = editingVer.effectiveFrom || '';
    } else {
        document.getElementById('course-version-modal-name').value = '';
        document.getElementById('course-version-modal-from').value = '';
    }

    modal.classList.remove('hidden');
}
window.openCourseVersionModal = openCourseVersionModal;

function closeCourseVersionModal() {
    document.getElementById('course-version-modal')?.classList.add('hidden');
}
window.closeCourseVersionModal = closeCourseVersionModal;

function saveCourseVersion() {
    ensureCourseVersions();
    const mode = document.getElementById('course-version-modal-mode').value;
    const targetId = document.getElementById('course-version-modal-id').value;
    const name = document.getElementById('course-version-modal-name').value.trim();
    const effectiveFrom = (document.getElementById('course-version-modal-from').value || '').trim();

    if (!name) {
        showMessageModal("バージョン名を入力してください。");
        return;
    }

    if (mode === 'create' && !effectiveFrom) {
        showMessageModal("新バージョンの有効開始日を指定してください。");
        return;
    }

    // 同じ開始日の重複チェック
    const dup = state.courseVersions.find(v => v.id !== targetId && (v.effectiveFrom || '') === effectiveFrom);
    if (dup) {
        showMessageModal(`開始日「${effectiveFrom || '基本(空欄)'}」はすでに「${dup.name}」で使用されています。別の日付を指定してください。`);
        return;
    }

    if (mode === 'edit') {
        const ver = state.courseVersions.find(v => v.id === targetId);
        if (ver) {
            ver.name = name;
            ver.effectiveFrom = effectiveFrom;
        }
    } else {
        const srcVer = getEditingCourseVersion();
        const newVer = {
            id: 'cv_' + Date.now(),
            name: name,
            effectiveFrom: effectiveFrom,
            courses: JSON.parse(JSON.stringify(srcVer.courses || []))
        };
        state.courseVersions.push(newVer);
        state.editingCourseVersionId = newVer.id;
    }

    ensureCourseVersions();
    closeCourseVersionModal();
    saveData();
    renderAll();
    saveMasterToCloud(true);
}
window.saveCourseVersion = saveCourseVersion;

function deleteEditingCourseVersion() {
    ensureCourseVersions();
    if (state.courseVersions.length <= 1) {
        showMessageModal("最低1つのバージョンが必要なため削除できません。");
        return;
    }
    const editingVer = getEditingCourseVersion();
    if (!confirm(`バージョン「${editingVer.name}（${getCourseVersionPeriodLabel(editingVer)}）」を削除しますか？`)) {
        return;
    }
    state.courseVersions = state.courseVersions.filter(v => v.id !== editingVer.id);
    state.editingCourseVersionId = state.courseVersions[0].id;
    ensureCourseVersions();
    saveData();
    renderAll();
    saveMasterToCloud(true);
}
window.deleteEditingCourseVersion = deleteEditingCourseVersion;

function renderRouteMasterTable() {
    const badge = document.getElementById('route-count-badge');
    const tbody = document.getElementById('route-master-table-body');
    if (!tbody) return;

    const allRoutes = state.routes || [];
    const activeCount = allRoutes.filter(r => r.active !== false).length;
    if (badge) badge.innerText = activeCount;

    const showInactive = document.getElementById('settings-show-inactive-routes-cb')?.checked || false;
    const visibleRoutes = allRoutes.filter(r => showInactive || r.active !== false);

    if (visibleRoutes.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="p-6 text-center text-slate-400 font-bold bg-slate-50">
                    登録されているルートIDがありません。「⚡ コースから自動生成」または「＋ ルートを追加」から作成してください。
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = visibleRoutes.map(r => {
        const isActive = r.active !== false;
        const ownerCourses = getCoursesContainingRoute(r.id);
        const ownerHtml = ownerCourses.length > 0
            ? ownerCourses.map(c => `<span class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-[11px] font-bold">${c.name}</span>`).join(' ')
            : '<span class="text-xs text-slate-400">未所属</span>';

        return `
            <tr class="border-b border-slate-200 ${isActive ? 'hover:bg-slate-50' : 'bg-slate-100/80 text-slate-400'}">
                <td class="p-3 font-mono text-xs font-black ${isActive ? 'text-teal-700' : 'text-slate-400'}">${r.id}</td>
                <td class="p-3 font-bold ${isActive ? 'text-slate-800' : 'text-slate-500 line-through'}">${r.name}</td>
                <td class="p-3"><div class="flex items-center gap-1 flex-wrap">${ownerHtml}</div></td>
                <td class="p-3 text-xs text-slate-500">${r.memo || ''}</td>
                <td class="p-3 text-center">
                    <span class="px-2 py-0.5 rounded text-[11px] font-black ${isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-600 border border-slate-300'}">
                        ${isActive ? '有効' : '廃止'}
                    </span>
                </td>
                <td class="p-3 text-right space-x-1.5">
                    <button onclick="openRouteModal('${r.id}')" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-bold">編集</button>
                    <button onclick="toggleRouteActive('${r.id}')" class="px-2 py-1 ${isActive ? 'bg-amber-100 hover:bg-amber-200 text-amber-800' : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'} rounded text-xs font-bold">
                        ${isActive ? '廃止' : '復活'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function openRouteModal(id = null) {
    const modal = document.getElementById('route-modal');
    if (!modal) return;
    document.getElementById('route-modal-id').value = id || '';
    document.getElementById('route-modal-title').innerText = id ? '🔑 ルートの編集' : '🔑 ルートの追加';

    if (id) {
        const r = getRouteById(id);
        if (!r) return;
        document.getElementById('route-modal-id-display').innerText = r.id;
        document.getElementById('route-modal-name').value = r.name || '';
        document.getElementById('route-modal-memo').value = r.memo || '';
        document.getElementById('route-modal-active').checked = r.active !== false;
    } else {
        document.getElementById('route-modal-id-display').innerText = generateNextRouteId();
        document.getElementById('route-modal-name').value = '';
        document.getElementById('route-modal-memo').value = '';
        document.getElementById('route-modal-active').checked = true;
    }
    modal.classList.remove('hidden');
}
window.openRouteModal = openRouteModal;

function closeRouteModal() {
    document.getElementById('route-modal')?.classList.add('hidden');
}
window.closeRouteModal = closeRouteModal;

function saveRoute() {
    const id = document.getElementById('route-modal-id').value;
    const name = document.getElementById('route-modal-name').value.trim();
    const memo = document.getElementById('route-modal-memo').value.trim();
    const active = document.getElementById('route-modal-active').checked;

    if (!name) {
        showMessageModal("ルート名を入力してください。");
        return;
    }
    if (!Array.isArray(state.routes)) state.routes = [];

    if (id) {
        const r = getRouteById(id);
        if (r) {
            r.name = name;
            r.memo = memo;
            r.active = active;
        }
    } else {
        state.routes.push({
            id: generateNextRouteId(),
            name: name,
            memo: memo,
            active: active
        });
    }

    closeRouteModal();
    saveData();
    renderAll();
    saveMasterToCloud(true);
}
window.saveRoute = saveRoute;

function toggleRouteActive(id) {
    const r = getRouteById(id);
    if (!r) return;
    r.active = (r.active === false);
    saveData();
    renderAll();
    saveMasterToCloud(true);
}
window.toggleRouteActive = toggleRouteActive;

// --- コースからルートID自動生成 ---
function openRouteAutoGenModal() {
    const modal = document.getElementById('route-autogen-modal');
    const listEl = document.getElementById('route-autogen-list');
    if (!modal || !listEl) return;

    const editingVer = getEditingCourseVersion();
    const sortedCourses = [...(editingVer?.courses || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    listEl.innerHTML = sortedCourses.map(crs => {
        const existing = getCourseRouteIds(crs);
        const alreadyLinked = existing.length > 0;
        return `
            <label class="flex items-center justify-between gap-3 px-3 py-2 text-xs ${alreadyLinked ? 'bg-slate-50 text-slate-400' : 'hover:bg-teal-50/50 cursor-pointer'}">
                <div class="flex items-center gap-2.5">
                    <input type="checkbox"
                           class="route-autogen-split-cb rounded text-teal-600"
                           data-course-id="${crs.id}"
                           ${alreadyLinked ? 'disabled' : ''}
                           onchange="updateRouteAutoGenSummary()">
                    <span class="font-bold ${alreadyLinked ? 'text-slate-400' : 'text-slate-800'}">${crs.name}</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded ${crs.isRequired !== false ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'} font-bold">
                        ${crs.isRequired !== false ? '必須' : '任意'}
                    </span>
                </div>
                <div class="text-[11px] font-bold">
                    ${alreadyLinked
                        ? `<span class="text-teal-600">紐づけ済 (${existing.join(', ')})</span>`
                        : `<span class="route-autogen-mode-label text-slate-500" data-course-id="${crs.id}">単独（1ルート）</span>`
                    }
                </div>
            </label>
        `;
    }).join('');

    updateRouteAutoGenSummary();
    modal.classList.remove('hidden');
}
window.openRouteAutoGenModal = openRouteAutoGenModal;

function closeRouteAutoGenModal() {
    document.getElementById('route-autogen-modal')?.classList.add('hidden');
}
window.closeRouteAutoGenModal = closeRouteAutoGenModal;

function setAllRouteAutoGenSplit(isSplit) {
    document.querySelectorAll('.route-autogen-split-cb:not(:disabled)').forEach(cb => {
        cb.checked = isSplit;
    });
    updateRouteAutoGenSummary();
}
window.setAllRouteAutoGenSplit = setAllRouteAutoGenSplit;

function updateRouteAutoGenSummary() {
    const cbs = Array.from(document.querySelectorAll('.route-autogen-split-cb:not(:disabled)'));
    let splitCount = 0;
    let singleCount = 0;
    cbs.forEach(cb => {
        const lbl = document.querySelector(`.route-autogen-mode-label[data-course-id="${cb.dataset.courseId}"]`);
        if (cb.checked) {
            splitCount++;
            if (lbl) {
                lbl.textContent = '分割（2ルート：前・後）';
                lbl.className = 'route-autogen-mode-label text-teal-700 font-black';
            }
        } else {
            singleCount++;
            if (lbl) {
                lbl.textContent = '単独（1ルート）';
                lbl.className = 'route-autogen-mode-label text-slate-500';
            }
        }
    });
    const sumEl = document.getElementById('route-autogen-summary');
    if (sumEl) {
        const totalNewRoutes = splitCount * 2 + singleCount;
        sumEl.textContent = cbs.length === 0
            ? 'すべてのコースが紐づけ済みです'
            : `対象 ${cbs.length}コース（分割 ${splitCount} / 単独 ${singleCount}）→ 新規 ${totalNewRoutes}ルート発行`;
    }
}
window.updateRouteAutoGenSummary = updateRouteAutoGenSummary;

function executeRouteAutoGen() {
    if (!Array.isArray(state.routes)) state.routes = [];
    const cbs = Array.from(document.querySelectorAll('.route-autogen-split-cb:not(:disabled)'));
    if (cbs.length === 0) {
        closeRouteAutoGenModal();
        showMessageModal("新規に発行する未紐づけコースがありませんでした。");
        return;
    }

    const editingVer = getEditingCourseVersion();
    const editingCourses = editingVer?.courses || [];
    let createdRoutes = 0;
    let linkedCourses = 0;
    cbs.forEach(cb => {
        const crs = editingCourses.find(c => c.id === cb.dataset.courseId);
        if (!crs) return;
        if (getCourseRouteIds(crs).length > 0) return;

        if (cb.checked) {
            const id1 = generateNextRouteId();
            state.routes.push({ id: id1, name: `${crs.name}前`, memo: `${crs.name}コース前半`, active: true });
            const id2 = generateNextRouteId();
            state.routes.push({ id: id2, name: `${crs.name}後`, memo: `${crs.name}コース後半`, active: true });
            crs.routeIds = [id1, id2];
            createdRoutes += 2;
        } else {
            const id1 = generateNextRouteId();
            state.routes.push({ id: id1, name: crs.name, memo: `${crs.name}コース単独`, active: true });
            crs.routeIds = [id1];
            createdRoutes += 1;
        }
        linkedCourses++;
    });

    closeRouteAutoGenModal();
    saveData();
    renderAll();
    saveMasterToCloud(true);
    showMessageModal(`${linkedCourses}コースに計${createdRoutes}件のルートIDを自動生成して紐づけました！`);
}
window.executeRouteAutoGen = executeRouteAutoGen;

// --- 別プロジェクト向けコピー ---
async function copyRoutesForExternalProject(format = 'tsv') {
    const routes = state.routes || [];
    if (routes.length === 0) {
        showMessageModal("コピーするルートIDがありません。先に「コースから自動生成」または「ルートを追加」を行ってください。");
        return;
    }

    let text = '';
    if (format === 'json') {
        const payload = routes.map(r => ({
            routeId: r.id,
            name: r.name,
            courses: getCoursesContainingRoute(r.id).map(c => c.name),
            active: r.active !== false,
            memo: r.memo || ''
        }));
        text = JSON.stringify(payload, null, 2);
    } else {
        const header = ['ルートID', 'ルート名', '現在所属コース', '状態', 'メモ'].join('\t');
        const rows = routes.map(r => {
            const ownerNames = getCoursesContainingRoute(r.id).map(c => c.name).join(', ');
            return [r.id, r.name, ownerNames, r.active !== false ? '有効' : '廃止', r.memo || ''].join('\t');
        });
        text = [header, ...rows].join('\n');
    }

    try {
        await navigator.clipboard.writeText(text);
        showMessageModal(`ルートID一覧（${routes.length}件・TSV形式）をクリップボードにコピーしました！\nスプレッドシートや別プロジェクトへそのまま貼り付けできます。`);
    } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showMessageModal(`ルートID一覧（${routes.length}件・TSV形式）をコピーしました！`);
    }
}
window.copyRoutesForExternalProject = copyRoutesForExternalProject;

// --- 移行前フルバックアップ（全月＋マスタ） ---
async function downloadFullRouteBackup() {
    try {
        const monthsData = typeof fetchAllShiftMonthsData === 'function' ? await fetchAllShiftMonthsData() : {};
        const backupObj = {
            backupType: 'full_route_migration_backup',
            exportedAt: new Date().toISOString(),
            master: {
                members: state.members,
                courses: state.courses,
                courseVersions: state.courseVersions || [],
                routes: state.routes || [],
                courseGroups: state.courseGroups || [],
                shiftTypes: state.shiftTypes,
                colorTypes: state.colorTypes,
                badgeTypes: state.badgeTypes || [],
                staffAttributes: state.staffAttributes,
                holidayTypes: state.holidayTypes,
                generatorRules: state.generatorRules,
                printBranchTitle: state.printBranchTitle,
                courseHistoryBase: state.courseHistoryBase,
                courseHistoryAlertDays: state.courseHistoryAlertDays,
                courseHistoryAlertColor: state.courseHistoryAlertColor,
                courseHistoryRecentDays: state.courseHistoryRecentDays,
                courseHistoryRecentColor: state.courseHistoryRecentColor,
                courseCompatData: state.courseCompatData
            },
            months: monthsData
        };

        const d = new Date();
        const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
        const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `shift_full_backup_${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        const monthCount = Object.keys(monthsData).length;
        showMessageModal(`事前バックアップを保存しました！（マスタ設定 ＋ ${monthCount}ヶ月分のシフトデータ）`);
    } catch (e) {
        console.error('Full backup error:', e);
        showMessageModal("バックアップの作成中にエラーが発生しました。");
    }
}
window.downloadFullRouteBackup = downloadFullRouteBackup;

// --- フルバックアップからの完全復元 ---
function triggerFullRouteBackupRestore() {
    const inp = document.getElementById('full-route-backup-file-input');
    if (inp) {
        inp.value = '';
        inp.click();
    }
}
window.triggerFullRouteBackupRestore = triggerFullRouteBackupRestore;

async function handleFullRouteBackupRestore(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;

    try {
        const text = await file.text();
        const data = JSON.parse(text);

        if (!data || data.backupType !== 'full_route_migration_backup' || !data.master || !data.months) {
            showMessageModal("このファイルは「移行前バックアップ」のJSONファイルではありません。\n（「💾 移行前バックアップ」ボタンで保存したファイルを選択してください）");
            return;
        }

        const monthKeys = Object.keys(data.months).filter(k => /^\d{4}-\d{2}$/.test(k)).sort();
        const staffCount = Array.isArray(data.master.members) ? data.master.members.length : 0;
        const routeCount = Array.isArray(data.master.routes) ? data.master.routes.length : 0;
        const exportedStr = data.exportedAt ? new Date(data.exportedAt).toLocaleString('ja-JP') : '不明';

        const ok = confirm(
            `以下のバックアップから全データを完全復元します。\n現在のクラウドおよびローカルデータは上書きされます。よろしいですか？\n\n` +
            `・保存日時：${exportedStr}\n` +
            `・スタッフ：${staffCount}名 / ルート：${routeCount}件\n` +
            `・対象月（${monthKeys.length}ヶ月）：${monthKeys.join(', ') || 'なし'}`
        );
        if (!ok) return;

        // 1. マスタ設定を復元
        const m = data.master;
        if (Array.isArray(m.members)) state.members = m.members;
        if (Array.isArray(m.courses)) state.courses = m.courses;
        state.courseVersions = Array.isArray(m.courseVersions) ? m.courseVersions : [];
        state.routes = Array.isArray(m.routes) ? m.routes : [];
        if (Array.isArray(m.courseGroups)) state.courseGroups = m.courseGroups;
        if (Array.isArray(m.shiftTypes)) state.shiftTypes = m.shiftTypes;
        if (Array.isArray(m.colorTypes)) state.colorTypes = m.colorTypes;
        if (Array.isArray(m.badgeTypes)) state.badgeTypes = m.badgeTypes;
        if (Array.isArray(m.staffAttributes)) state.staffAttributes = m.staffAttributes;
        if (Array.isArray(m.holidayTypes)) state.holidayTypes = m.holidayTypes;
        if (m.generatorRules) state.generatorRules = m.generatorRules;
        if (m.printBranchTitle) state.printBranchTitle = m.printBranchTitle;
        if (m.courseHistoryBase) state.courseHistoryBase = m.courseHistoryBase;
        if (m.courseHistoryAlertDays !== undefined) state.courseHistoryAlertDays = m.courseHistoryAlertDays;
        if (m.courseHistoryAlertColor) state.courseHistoryAlertColor = m.courseHistoryAlertColor;
        if (m.courseHistoryRecentDays !== undefined) state.courseHistoryRecentDays = m.courseHistoryRecentDays;
        if (m.courseHistoryRecentColor) state.courseHistoryRecentColor = m.courseHistoryRecentColor;
        if (m.courseCompatData) state.courseCompatData = m.courseCompatData;

        if (typeof ensureCourseVersions === 'function') ensureCourseVersions();

        // 2. 全月のシフトデータを復元（ローカル＋Firestore）
        for (const mk of monthKeys) {
            if (typeof restoreFullMonthShiftToCloud === 'function') {
                await restoreFullMonthShiftToCloud(mk, data.months[mk]);
            }
        }

        // 3. マスタをローカル＋Firestoreへ保存して再描画
        saveData();
        if (typeof saveMasterToCloud === 'function') {
            await saveMasterToCloud(false);
        }
        if (typeof fetchAdjacentMonthSchedules === 'function') {
            await fetchAdjacentMonthSchedules();
        }
        renderAll();

        showMessageModal(`バックアップからの完全復元が完了しました！\n（マスタ設定 ＋ ${monthKeys.length}ヶ月分のシフトデータを復元・クラウド同期しました）`);
    } catch (e) {
        console.error('Full backup restore error:', e);
        showMessageModal(`バックアップの復元中にエラーが発生しました：${e.message || e}`);
    } finally {
        if (event && event.target) event.target.value = '';
    }
}
window.handleFullRouteBackupRestore = handleFullRouteBackupRestore;

// --- 過去データ一括移行（ドライラン → 実行） ---
let lastRouteMigrationPlan = null;

function openRouteMigrationModal() {
    lastRouteMigrationPlan = null;
    const modal = document.getElementById('route-migration-modal');
    const box = document.getElementById('route-migration-preview-box');
    const execBtn = document.getElementById('route-migration-exec-btn');
    if (box) {
        box.innerHTML = `<p class="font-bold text-slate-500">「② プレビュー確認」を押すと、対象月・変換件数・未紐づけコースの有無が表示されます。</p>`;
    }
    if (execBtn) execBtn.disabled = true;
    modal?.classList.remove('hidden');
}
window.openRouteMigrationModal = openRouteMigrationModal;

function closeRouteMigrationModal() {
    document.getElementById('route-migration-modal')?.classList.add('hidden');
}
window.closeRouteMigrationModal = closeRouteMigrationModal;

async function buildRouteMigrationPlan() {
    const monthsData = typeof fetchAllShiftMonthsData === 'function' ? await fetchAllShiftMonthsData() : {};
    const monthKeys = Object.keys(monthsData).sort();

    const updatedMonths = {};
    const unmappedCourseIds = new Set();
    let totalAssignChecked = 0;
    let totalAssignToUpdate = 0;
    let totalMonthsChanged = 0;

    monthKeys.forEach(mk => {
        const origCa = monthsData[mk]?.courseAssignments || {};
        const nextCa = JSON.parse(JSON.stringify(origCa));
        let monthChangedCount = 0;

        Object.keys(nextCa).forEach(key => {
            const ca = nextCa[key];
            if (!ca) return;
            totalAssignChecked++;
            const dm = key.match(/^(\d{4}-\d{2}-\d{2})_/);
            const assignDateStr = dm ? dm[1] : `${mk}-01`;

            if (!ca.isSplit) {
                if (ca.courseId && (!Array.isArray(ca.routeIds) || ca.routeIds.length === 0)) {
                    const rIds = getCourseRouteIds(ca.courseId, assignDateStr);
                    if (rIds.length > 0) {
                        ca.routeIds = [...rIds];
                        monthChangedCount++;
                        totalAssignToUpdate++;
                    } else {
                        unmappedCourseIds.add(ca.courseId);
                    }
                }
            } else {
                let slotChanged = false;
                if (ca.firstHalf && ca.firstHalf.courseId && !ca.firstHalf.routeId) {
                    const rIds = getCourseRouteIds(ca.firstHalf.courseId, assignDateStr);
                    if (rIds.length > 0) {
                        ca.firstHalf.routeId = rIds[0];
                        slotChanged = true;
                    } else {
                        unmappedCourseIds.add(ca.firstHalf.courseId);
                    }
                }
                if (ca.secondHalf && ca.secondHalf.courseId && !ca.secondHalf.routeId) {
                    const rIds = getCourseRouteIds(ca.secondHalf.courseId, assignDateStr);
                    if (rIds.length > 0) {
                        ca.secondHalf.routeId = rIds.length > 1 ? rIds[1] : rIds[0];
                        slotChanged = true;
                    } else {
                        unmappedCourseIds.add(ca.secondHalf.courseId);
                    }
                }
                if (slotChanged) {
                    monthChangedCount++;
                    totalAssignToUpdate++;
                }
            }
        });

        if (monthChangedCount > 0) {
            updatedMonths[mk] = { courseAssignments: nextCa, count: monthChangedCount };
            totalMonthsChanged++;
        }
    });

    // スタッフ NG設定（ngCourses → ngRoutes）の変換計画
    let ngMembersToUpdate = 0;
    let ngRoutesAdded = 0;
    const memberNgPlan = {};
    (state.members || []).forEach(m => {
        const currentNgRoutes = new Set(Array.isArray(m.ngRoutes) ? m.ngRoutes : []);
        const beforeSize = currentNgRoutes.size;
        (m.ngCourses || []).forEach(cid => {
            const rIds = getCourseRouteIds(cid);
            if (rIds.length > 0) {
                rIds.forEach(rid => currentNgRoutes.add(rid));
            } else {
                unmappedCourseIds.add(cid);
            }
        });
        if (currentNgRoutes.size > beforeSize) {
            ngMembersToUpdate++;
            ngRoutesAdded += (currentNgRoutes.size - beforeSize);
            memberNgPlan[m.id] = Array.from(currentNgRoutes);
        }
    });

    // courseHistoryBase（records → routeRecords）の変換計画
    const existingRouteRecords = JSON.parse(JSON.stringify(state.courseHistoryBase?.routeRecords || {}));
    let historyBaseAdded = 0;
    const baseRecords = state.courseHistoryBase?.records || {};
    Object.keys(baseRecords).forEach(mid => {
        const rec = baseRecords[mid] || {};
        Object.keys(rec).forEach(cid => {
            const daysVal = rec[cid];
            if (daysVal === undefined || daysVal === null || daysVal === '') return;
            const rIds = getCourseRouteIds(cid);
            if (rIds.length === 0) {
                unmappedCourseIds.add(cid);
                return;
            }
            if (!existingRouteRecords[mid]) existingRouteRecords[mid] = {};
            rIds.forEach(rid => {
                if (existingRouteRecords[mid][rid] === undefined) {
                    existingRouteRecords[mid][rid] = Number(daysVal);
                    historyBaseAdded++;
                } else if (Number(daysVal) < Number(existingRouteRecords[mid][rid])) {
                    existingRouteRecords[mid][rid] = Number(daysVal);
                }
            });
        });
    });

    return {
        monthKeys,
        updatedMonths,
        totalMonthsChanged,
        totalAssignChecked,
        totalAssignToUpdate,
        ngMembersToUpdate,
        ngRoutesAdded,
        memberNgPlan,
        historyBaseAdded,
        nextRouteRecords: existingRouteRecords,
        unmappedCourseIds: Array.from(unmappedCourseIds)
    };
}

async function runRouteMigrationPreview() {
    const box = document.getElementById('route-migration-preview-box');
    const execBtn = document.getElementById('route-migration-exec-btn');
    if (box) box.innerHTML = `<p class="font-bold text-indigo-600">⏳ 全月のデータを解析しています...</p>`;
    if (execBtn) execBtn.disabled = true;

    try {
        const plan = await buildRouteMigrationPlan();
        lastRouteMigrationPlan = plan;

        const hasChanges = plan.totalAssignToUpdate > 0 || plan.ngRoutesAdded > 0 || plan.historyBaseAdded > 0;
        const monthDetails = Object.keys(plan.updatedMonths).sort().map(mk =>
            `<span class="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono text-[11px] font-bold">${mk}: ${plan.updatedMonths[mk].count}件</span>`
        ).join(' ');

        const unmappedHtml = plan.unmappedCourseIds.length > 0
            ? `<div class="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900">
                   <div class="font-black">⚠️ ルートID未紐づけのコースが見つかりました（${plan.unmappedCourseIds.length}件）</div>
                   <div class="text-[11px] mt-1">先に「コースから自動生成」またはコース編集で紐づけを行うと、これらも移行対象になります：${plan.unmappedCourseIds.map(cid => {
                       const c = state.courses.find(x => x.id === cid || x.name === cid);
                       return c ? c.name : cid;
                   }).join(', ')}</div>
               </div>`
            : `<div class="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">✅ すべての使用中コースにルートIDが紐づいています</div>`;

        if (box) {
            box.innerHTML = `
                <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-white border border-slate-200 rounded-lg p-2.5">
                        <div class="text-[10px] font-bold text-slate-500">シフト割当の追記</div>
                        <div class="text-lg font-black text-indigo-700">${plan.totalAssignToUpdate}件</div>
                        <div class="text-[10px] text-slate-400">対象 ${plan.totalMonthsChanged}ヶ月 / 全${plan.monthKeys.length}ヶ月</div>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-lg p-2.5">
                        <div class="text-[10px] font-bold text-slate-500">NG設定の裏ID変換</div>
                        <div class="text-lg font-black text-teal-700">${plan.ngRoutesAdded}件</div>
                        <div class="text-[10px] text-slate-400">対象 ${plan.ngMembersToUpdate}名</div>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-lg p-2.5">
                        <div class="text-[10px] font-bold text-slate-500">履歴ベースの変換</div>
                        <div class="text-lg font-black text-sky-700">${plan.historyBaseAdded}件</div>
                        <div class="text-[10px] text-slate-400">基準日レコード展開</div>
                    </div>
                </div>
                ${monthDetails ? `<div class="space-y-1"><div class="font-bold text-slate-700">更新対象月：</div><div class="flex flex-wrap gap-1">${monthDetails}</div></div>` : ''}
                ${unmappedHtml}
                ${!hasChanges ? `<p class="font-bold text-emerald-700">すでに移行済み、または更新対象のデータはありません。</p>` : ''}
            `;
        }

        if (execBtn) execBtn.disabled = !hasChanges;
    } catch (e) {
        console.error('Migration preview error:', e);
        if (box) box.innerHTML = `<p class="font-bold text-rose-600">解析中にエラーが発生しました：${e.message || e}</p>`;
    }
}
window.runRouteMigrationPreview = runRouteMigrationPreview;

async function executeRouteMigration() {
    if (!lastRouteMigrationPlan) {
        showMessageModal("先に「② プレビュー確認」を実行してください。");
        return;
    }
    const plan = lastRouteMigrationPlan;
    const execBtn = document.getElementById('route-migration-exec-btn');
    if (execBtn) {
        execBtn.disabled = true;
        execBtn.innerText = '移行中...';
    }

    try {
        // 1. スタッフ ngRoutes を反映
        Object.keys(plan.memberNgPlan).forEach(mid => {
            const m = state.members.find(x => x.id === mid);
            if (m) m.ngRoutes = plan.memberNgPlan[mid];
        });

        // 2. courseHistoryBase.routeRecords を反映
        if (!state.courseHistoryBase) {
            state.courseHistoryBase = { baseDate: '2026-10-15', records: {}, routeRecords: {} };
        }
        state.courseHistoryBase.routeRecords = plan.nextRouteRecords;

        // 3. 各月のシフト割当を保存
        const targetMonths = Object.keys(plan.updatedMonths).sort();
        for (const mk of targetMonths) {
            if (typeof saveMigratedMonthAssignments === 'function') {
                await saveMigratedMonthAssignments(mk, plan.updatedMonths[mk].courseAssignments);
            }
        }

        saveData();
        await saveMasterToCloud(true);
        renderAll();

        lastRouteMigrationPlan = null;
        closeRouteMigrationModal();
        showMessageModal(`過去データの一括移行が完了しました！\n・シフト割当：${plan.totalAssignToUpdate}件（${targetMonths.length}ヶ月）\n・NG設定：${plan.ngRoutesAdded}件（${plan.ngMembersToUpdate}名）\n・履歴ベース：${plan.historyBaseAdded}件`);
    } catch (e) {
        console.error('Migration execute error:', e);
        showMessageModal(`一括移行中にエラーが発生しました：${e.message || e}`);
    } finally {
        if (execBtn) {
            execBtn.innerText = '③ 一括反映を実行';
        }
    }
}
window.executeRouteMigration = executeRouteMigration;
