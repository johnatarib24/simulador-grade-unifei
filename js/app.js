// Lógica principal da aplicação, modais, auto-encaixe e renderização
var subjects = loadSubjects();
var sessionBannerOpen = true;
var SESSION_BANNER_AUTO_HIDE_MS = 60000; // 1 minuto
var sessionBannerTimerId = null;

function clearSessionBannerTimer() {
  if (sessionBannerTimerId !== null) {
    clearTimeout(sessionBannerTimerId);
    sessionBannerTimerId = null;
  }
}

function scheduleSessionBannerAutoHide() {
  clearSessionBannerTimer();
  if (!sessionBannerOpen) return;
  sessionBannerTimerId = setTimeout(function() {
    sessionBannerOpen = false;
    sessionBannerTimerId = null;
    var banner = document.getElementById('sessionBanner');
    if (banner) banner.classList.remove('pulse');
    syncSessionBannerUI();
  }, SESSION_BANNER_AUTO_HIDE_MS);
}

function syncSessionBannerUI() {
  var banner = document.getElementById('sessionBanner');
  var pill = document.getElementById('sessionBadgeBtn');
  if (banner) {
    banner.classList.toggle('dismissed', !sessionBannerOpen);
  }
  if (pill) {
    pill.setAttribute('aria-expanded', sessionBannerOpen ? 'true' : 'false');
  }
}

function pulseSessionBanner() {
  var banner = document.getElementById('sessionBanner');
  if (!banner || !sessionBannerOpen) return;
  banner.classList.remove('pulse');
  void banner.offsetWidth;
  banner.classList.add('pulse');
}

function dismissSessionBanner() {
  clearSessionBannerTimer();
  sessionBannerOpen = false;
  var banner = document.getElementById('sessionBanner');
  if (banner) banner.classList.remove('pulse');
  syncSessionBannerUI();
}

function toggleSessionBanner() {
  sessionBannerOpen = !sessionBannerOpen;
  syncSessionBannerUI();
  if (sessionBannerOpen) {
    scheduleSessionBannerAutoHide();
    pulseSessionBanner();
  } else {
    clearSessionBannerTimer();
  }
}

function nudgeSessionWarning() {
  if (!subjects.length) return;
  sessionBannerOpen = true;
  syncSessionBannerUI();
  scheduleSessionBannerAutoHide();
  pulseSessionBanner();
}

var turmaDrafts = [{ label: 'T01', schedule: '' }];
var editingSubjectId = null;

function hashString(str) {
  var s = String(str || '');
  var hash = 2166136261;
  for (var i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getSubjectPalette(subj) {
  var baseCode = String((subj && subj.code) || (subj && subj.name) || 'DISC')
    .toUpperCase()
    .replace(/[TL]$/, '');
  var hue = (hashString(baseCode) * 137.508) % 360;
  var isLight = document.documentElement.getAttribute('data-theme') === 'light';
  var isLab = subj && subj.kind === 'lab';

  if (isLight) {
    return {
      bg: isLab
        ? 'hsla(' + hue.toFixed(1) + ', 68%, 90%, 0.96)'
        : 'hsla(' + hue.toFixed(1) + ', 76%, 84%, 0.96)',
      border: isLab
        ? 'hsla(' + hue.toFixed(1) + ', 58%, 48%, 0.72)'
        : 'hsla(' + hue.toFixed(1) + ', 68%, 44%, 0.78)',
      text: isLab
        ? 'hsl(' + hue.toFixed(1) + ', 52%, 25%)'
        : 'hsl(' + hue.toFixed(1) + ', 64%, 20%)',
      dot: 'hsl(' + hue.toFixed(1) + ', 72%, 46%)'
    };
  }

  return {
    bg: isLab
      ? 'hsla(' + hue.toFixed(1) + ', 56%, 22%, 0.72)'
      : 'hsla(' + hue.toFixed(1) + ', 70%, 28%, 0.68)',
    border: isLab
      ? 'hsla(' + hue.toFixed(1) + ', 72%, 66%, 0.68)'
      : 'hsla(' + hue.toFixed(1) + ', 82%, 62%, 0.78)',
    text: isLab
      ? 'hsl(' + hue.toFixed(1) + ', 92%, 86%)'
      : 'hsl(' + hue.toFixed(1) + ', 96%, 90%)',
    dot: 'hsl(' + hue.toFixed(1) + ', 84%, 64%)'
  };
}

function escapeHtml(val) {
  return String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function syncEditFocusState() {
  var isEditing = editingSubjectId !== null;
  var banner = document.getElementById('editBanner');
  if (banner) banner.classList.toggle('show', isEditing);

  var lockedIds = [
    'autoResolveBtn',
    'clearAllBtn',
    'themeToggleBtn',
    'exportSelect',
    'importSelect'
  ];
  for (var i = 0; i < lockedIds.length; i++) {
    var el = document.getElementById(lockedIds[i]);
    if (el) el.disabled = isEditing;
  }
}

function showFormError(msg) {
  var el = document.getElementById('formError');
  el.textContent = '⚠️ ' + msg;
  el.classList.add('show');
}

function clearFormError() {
  var el = document.getElementById('formError');
  el.textContent = '';
  el.classList.remove('show');
}

function clearFieldError(id) {
  var input = document.getElementById(id);
  if (input) input.classList.remove('field-err');
  clearFormError();
}

function syncPriorityOptions() {
  var cat = document.getElementById('category').value;
  var sel = document.getElementById('priorityLevel');
  if (cat === 'obr') {
    sel.disabled = false;
    sel.innerHTML =
      '<option value="alta">Alta — Trava pré-requisito</option>' +
      '<option value="media" selected>Média — Ideal fazer</option>' +
      '<option value="baixa">Baixa — Adiantar</option>';
  } else {
    sel.disabled = true;
    sel.innerHTML = '<option value="padrao" selected>Padrão</option>';
  }
}

function getWeight(subj) {
  if ((subj.category || 'obr') === 'opt') return WEIGHT_MAP['opt-padrao'];
  var key = 'obr-' + (subj.priorityLevel || 'media');
  return WEIGHT_MAP[key] || 70;
}

function getPriorityLabel(subj) {
  if ((subj.category || 'obr') === 'opt') return LEVEL_LABELS['opt-padrao'];
  var key = 'obr-' + (subj.priorityLevel || 'media');
  return LEVEL_LABELS[key] || 'Média (Ideal fazer)';
}

function renderTurmaInputs() {
  var container = document.getElementById('turmaInputs');
  var html = '';
  for (var i = 0; i < turmaDrafts.length; i++) {
    html +=
      '<div class="turma-row">' +
        '<input value="' + escapeHtml(turmaDrafts[i].label) + '" placeholder="T0' + (i + 1) + '" oninput="updateDraft(' + i + ', 'label', this.value)" />' +
        '<input value="' + escapeHtml(turmaDrafts[i].schedule) + '" placeholder="Horário (ex: 2T12 / 45M23 / 3T12 5T34)" oninput="updateDraft(' + i + ', 'schedule', this.value)" />' +
        (turmaDrafts.length > 1
          ? '<button type="button" class="mini-btn danger" onclick="removeTurmaInput(' + i + ')">✕</button>'
          : '<span></span>') +
      '</div>';
  }
  container.innerHTML = html;
  updatePreview();
}

function addTurmaInput() {
  var nextNum = turmaDrafts.length + 1;
  var code = nextNum < 10 ? 'T0' + nextNum : 'T' + nextNum;
  turmaDrafts.push({ label: code, schedule: '' });
  renderTurmaInputs();
}

function removeTurmaInput(idx) {
  turmaDrafts.splice(idx, 1);
  renderTurmaInputs();
}

function updateDraft(idx, field, val) {
  turmaDrafts[idx][field] = val;
  clearFormError();
  updatePreview();
}

function updatePreview() {
  var box = document.getElementById('preview');
  var lines = [];
  for (var i = 0; i < turmaDrafts.length; i++) {
    var d = turmaDrafts[i];
    if (!d.schedule.trim()) continue;
    var res = parseSigaa(d.schedule);
    if (res.error) {
      box.className = 'preview-box err';
      box.textContent = '⚠️ [' + (d.label || 'Turma') + '] ' + res.error;
      return;
    }
    var desc = res.slots.map(function(s) { return DAYS[s.day] + ' ' + s.slot; }).join(', ');
    lines.push((d.label || 'T0' + (i + 1)) + ': ' + desc);
  }
  box.className = 'preview-box';
  box.textContent = lines.length ? '✔️ ' + lines.join(' | ') : 'Preencha ao menos uma turma (ex: T01 -> 2T12)...';
}

function save() {
  saveSubjectsToSession(subjects);
  nudgeSessionWarning();
}

function editSubject(id) {
  if (editingSubjectId !== null) return;
  var target = null;
  for (var i = 0; i < subjects.length; i++) {
    if (subjects[i].id === id) {
      target = subjects[i];
      break;
    }
  }
  if (!target) return;

  editingSubjectId = target.id;
  document.getElementById('code').value = target.code || '';
  document.getElementById('kind').value = target.kind || 'teo';
  document.getElementById('name').value = target.name || '';
  document.getElementById('category').value = target.category || 'obr';
  syncPriorityOptions();
  if ((target.category || 'obr') === 'obr') {
    document.getElementById('priorityLevel').value = target.priorityLevel || 'media';
  }

  turmaDrafts = target.offers.map(function(of) {
    return { label: of.label, schedule: of.schedule };
  });
  renderTurmaInputs();
  clearFormError();
  document.getElementById('code').classList.remove('field-err');
  document.getElementById('name').classList.remove('field-err');

  document.getElementById('saveSubjectBtn').textContent = '💾 Salvar Alterações';
  document.getElementById('cancelEditBtn').style.display = 'block';
  syncEditFocusState();
  document.getElementById('code').focus();
  render();
}

function cancelEdit() {
  editingSubjectId = null;
  document.getElementById('code').value = '';
  document.getElementById('name').value = '';
  document.getElementById('kind').value = 'teo';
  document.getElementById('category').value = 'obr';
  syncPriorityOptions();
  turmaDrafts = [{ label: 'T01', schedule: '' }];
  renderTurmaInputs();
  clearFormError();
  document.getElementById('code').classList.remove('field-err');
  document.getElementById('name').classList.remove('field-err');

  document.getElementById('saveSubjectBtn').textContent = '+ Salvar Disciplina';
  document.getElementById('cancelEditBtn').style.display = 'none';
  syncEditFocusState();
  render();
}

function addSubject() {
  var codeInput = document.getElementById('code');
  var nameInput = document.getElementById('name');
  var code = codeInput.value.trim().toUpperCase();
  var kind = document.getElementById('kind').value;
  var name = nameInput.value.trim();
  var category = document.getElementById('category').value;
  var priorityLevel = category === 'opt' ? 'padrao' : document.getElementById('priorityLevel').value;

  codeInput.classList.remove('field-err');
  nameInput.classList.remove('field-err');
  clearFormError();

  if (!code) {
    codeInput.classList.add('field-err');
    showFormError('O campo Código é obrigatório.');
    codeInput.focus();
    return;
  }

  if (!name) {
    nameInput.classList.add('field-err');
    showFormError('O campo Nome da Disciplina é obrigatório.');
    nameInput.focus();
    return;
  }

  var offerList = [];
  for (var i = 0; i < turmaDrafts.length; i++) {
    var sched = turmaDrafts[i].schedule.trim().toUpperCase();
    if (!sched) continue;
    var res = parseSigaa(sched);
    if (res.error) {
      showFormError('Erro na ' + (turmaDrafts[i].label || 'turma') + ': ' + res.error);
      return;
    }
    offerList.push({
      label: (turmaDrafts[i].label || 'T0' + (i + 1)).trim().toUpperCase(),
      schedule: sched,
      slots: res.slots
    });
  }

  if (!offerList.length) {
    showFormError('Informe o horário de pelo menos uma turma.');
    return;
  }

  if (editingSubjectId !== null) {
    for (var j = 0; j < subjects.length; j++) {
      if (subjects[j].id === editingSubjectId) {
        subjects[j].code = code;
        subjects[j].kind = kind;
        subjects[j].name = name;
        subjects[j].category = category;
        subjects[j].priorityLevel = priorityLevel;
        subjects[j].offers = offerList;
        if (subjects[j].selectedOfferIdx >= offerList.length) {
          subjects[j].selectedOfferIdx = 0;
        }
        break;
      }
    }
    save();
    cancelEdit();
    return;
  }

  subjects.push({
    id: Date.now(),
    code: code,
    kind: kind,
    name: name,
    category: category,
    priorityLevel: priorityLevel,
    active: true,
    selectedOfferIdx: 0,
    offers: offerList
  });

  codeInput.value = '';
  nameInput.value = '';
  turmaDrafts = [{ label: 'T01', schedule: '' }];
  renderTurmaInputs();
  save();
  render();
}

function toggleSubject(id) {
  if (editingSubjectId !== null) return;
  for (var i = 0; i < subjects.length; i++) {
    if (subjects[i].id === id) {
      subjects[i].active = !subjects[i].active;
      break;
    }
  }
  save();
  render();
}

function changeOffer(id, idx) {
  if (editingSubjectId !== null) return;
  for (var i = 0; i < subjects.length; i++) {
    if (subjects[i].id === id) {
      subjects[i].selectedOfferIdx = Number(idx);
      break;
    }
  }
  save();
  render();
}

function deleteSubject(id) {
  if (editingSubjectId !== null) return;
  subjects = subjects.filter(function(x) { return x.id !== id; });
  save();
  render();
}

function openClearModal() {
  if (editingSubjectId !== null) return;
  var desc = document.getElementById('clearModalDesc');
  if (!subjects.length) {
    desc.textContent = 'Não há nenhuma disciplina cadastrada no momento.';
  } else {
    desc.textContent = 'Isso vai remover ' + subjects.length + ' disciplina(s) e suas turmas da simulação atual.';
  }
  document.getElementById('clearModal').classList.add('open');
}

function closeClearModal() {
  document.getElementById('clearModal').classList.remove('open');
}

function handleBackdropClick(event) {
  if (event.target && event.target.id === 'clearModal') {
    closeClearModal();
  }
}

function confirmClearAll() {
  subjects = [];
  clearPersistedGrade();
  sessionBannerOpen = true;
  cancelEdit();
  scheduleSessionBannerAutoHide();
  closeClearModal();
}

var NOTICE_AUTO_CLOSE_MS = 4500;
var noticeTimerId = null;
var noticeRafId = null;

function clearNoticeTimers() {
  if (noticeTimerId !== null) {
    clearTimeout(noticeTimerId);
    noticeTimerId = null;
  }
  if (noticeRafId !== null) {
    cancelAnimationFrame(noticeRafId);
    noticeRafId = null;
  }
}

function openNoticeModal(title, message, autoCloseMs) {
  var duration = typeof autoCloseMs === 'number' && autoCloseMs > 0 ? autoCloseMs : NOTICE_AUTO_CLOSE_MS;
  var titleEl = document.getElementById('noticeModalTitle');
  var descEl = document.getElementById('noticeModalDesc');
  var barEl = document.getElementById('noticeProgressBar');
  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = message;

  clearNoticeTimers();
  document.getElementById('noticeModal').classList.add('open');

  if (barEl) {
    barEl.style.transition = 'none';
    barEl.style.transform = 'scaleX(1)';
    noticeRafId = requestAnimationFrame(function() {
      noticeRafId = requestAnimationFrame(function() {
        barEl.style.transition = 'transform ' + duration + 'ms linear';
        barEl.style.transform = 'scaleX(0)';
      });
    });
  }

  noticeTimerId = setTimeout(function() {
    closeNoticeModal();
  }, duration);
}

function closeNoticeModal() {
  clearNoticeTimers();
  var barEl = document.getElementById('noticeProgressBar');
  if (barEl) {
    barEl.style.transition = 'none';
    barEl.style.transform = 'scaleX(1)';
  }
  document.getElementById('noticeModal').classList.remove('open');
}

function handleNoticeBackdropClick(event) {
  if (event.target && event.target.id === 'noticeModal') {
    closeNoticeModal();
  }
}

document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape') {
    closeClearModal();
    closeNoticeModal();
  }
});

function autoResolve() {
  if (editingSubjectId !== null) return;
  var sorted = subjects.slice().sort(function(a, b) {
    var wa = getWeight(a);
    var wb = getWeight(b);
    if (wb !== wa) return wb - wa;
    return a.offers.length - b.offers.length;
  });

  var bestScore = -1;
  var bestChoice = {};

  function search(idx, occupied, currentScore, choiceMap) {
    var maxRemaining = 0;
    for (var r = idx; r < sorted.length; r++) maxRemaining += getWeight(sorted[r]);
    if (currentScore + maxRemaining <= bestScore) return;

    if (idx === sorted.length) {
      if (currentScore > bestScore) {
        bestScore = currentScore;
        bestChoice = Object.assign({}, choiceMap);
      }
      return;
    }

    var subj = sorted[idx];
    var w = getWeight(subj);

    for (var o = 0; o < subj.offers.length; o++) {
      var offer = subj.offers[o];
      var conflict = false;
      for (var s = 0; s < offer.slots.length; s++) {
        if (occupied[offer.slots[s].key]) {
          conflict = true;
          break;
        }
      }
      if (!conflict) {
        for (var s2 = 0; s2 < offer.slots.length; s2++) occupied[offer.slots[s2].key] = true;
        choiceMap[subj.id] = o;
        search(idx + 1, occupied, currentScore + w, choiceMap);
        delete choiceMap[subj.id];
        for (var s3 = 0; s3 < offer.slots.length; s3++) delete occupied[offer.slots[s3].key];
      }
    }

    search(idx + 1, occupied, currentScore, choiceMap);
  }

  search(0, {}, 0, {});

  for (var i = 0; i < subjects.length; i++) {
    var id = subjects[i].id;
    if (bestChoice.hasOwnProperty(id)) {
      subjects[i].active = true;
      subjects[i].selectedOfferIdx = bestChoice[id];
    } else {
      subjects[i].active = false;
    }
  }
  save();
  render();
}

function buildCellMap() {
  var cellMap = {};
  for (var a = 0; a < subjects.length; a++) {
    var subj = subjects[a];
    if (!subj.active) continue;
    var offer = subj.offers[subj.selectedOfferIdx] || subj.offers[0];
    for (var b = 0; b < offer.slots.length; b++) {
      var sl = offer.slots[b];
      if (!cellMap[sl.key]) cellMap[sl.key] = [];
      cellMap[sl.key].push({ subj: subj, offer: offer });
    }
  }
  return cellMap;
}

function render() {
  syncEditFocusState();
  var isEditing = editingSubjectId !== null;
  var listEl = document.getElementById('subjectList');
  var listHtml = '';
  var activeCount = 0;

  for (var i = 0; i < subjects.length; i++) {
    var s = subjects[i];
    if (s.active) activeCount++;
    var palette = getSubjectPalette(s);
    var activeOffer = s.offers[s.selectedOfferIdx] || s.offers[0];
    var isObr = (s.category || 'obr') === 'obr';
    var pLvl = s.priorityLevel || 'media';
    var isCurrentEdit = editingSubjectId === s.id;
    var editCls = isCurrentEdit ? ' editing' : (isEditing ? ' dimmed' : '');
    var disabledAttr = isEditing ? ' disabled' : '';

    var turmaControl = '';
    if (s.offers.length > 1) {
      var opts = s.offers.map(function(of, idx) {
        var sel = idx === s.selectedOfferIdx ? 'selected' : '';
        return '<option value="' + idx + '" ' + sel + '>Turma ' + escapeHtml(of.label) + ' (' + escapeHtml(of.schedule) + ')</option>';
      }).join('');
      turmaControl = '<select class="turma-select"' + disabledAttr + ' onchange="changeOffer(' + s.id + ', this.value)">' + opts + '</select>';
    } else {
      turmaControl = '<div class="subject-meta">Turma única: <strong>' + escapeHtml(activeOffer.label) + ' (' + escapeHtml(activeOffer.schedule) + ')</strong></div>';
    }

    var prioBadge = isObr
      ? '<span class="badge prio-' + pLvl + '">' + escapeHtml(getPriorityLabel(s)) + '</span>'
      : '';

    listHtml +=
      '<div class="subject-item ' + (s.active ? '' : 'inactive') + editCls + '">' +
        '<div class="subject-top">' +
          '<input type="checkbox" style="width:auto"' + (s.active ? ' checked' : '') + disabledAttr + ' onchange="toggleSubject(' + s.id + ')" />' +
          '<div class="subject-info">' +
            '<div class="subject-title">' +
              '<span class="color-dot" style="background:' + palette.dot + ';color:' + palette.border + ';" title="Cor da disciplina na grade"></span>' +
              '<span>' + escapeHtml(s.code) + ' - ' + escapeHtml(s.name) + '</span>' +
            '</div>' +
            '<div class="subject-meta">' +
              '<span class="badge ' + (isObr ? 'cat-obr' : 'cat-opt') + '">' + (isObr ? 'Obrigatória' : 'Optativa') + '</span>' +
              prioBadge +
              (s.kind === 'lab' ? '<span class="badge lab-badge">Lab (' + s.offers.length + ' turmas)</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="item-actions">' +
            '<button class="edit-btn" title="Editar disciplina"' + disabledAttr + ' onclick="editSubject(' + s.id + ')">✏️</button>' +
            '<button class="del-btn" title="Excluir disciplina"' + disabledAttr + ' onclick="deleteSubject(' + s.id + ')">✕</button>' +
          '</div>' +
        '</div>' +
        turmaControl +
      '</div>';
  }
  listEl.innerHTML = listHtml;

  var cellMap = buildCellMap();

  var conflicts = [];
  var keys = Object.keys(cellMap);
  for (var c = 0; c < keys.length; c++) {
    var key = keys[c];
    var list = cellMap[key];
    if (list.length > 1) {
      var parts = key.split('-');
      conflicts.push({ day: DAYS[parts[0]], slot: parts[1], entries: list });
    }
  }

  var cBox = document.getElementById('conflictBox');
  if (activeCount === 0) {
    cBox.style.display = 'none';
    cBox.className = '';
    cBox.innerHTML = '';
  } else if (conflicts.length === 0) {
    cBox.style.display = 'block';
    cBox.className = 'conflict-panel ok';
    cBox.innerHTML = '<h3>✅ Nenhum conflito de horário entre as matérias ativas!</h3>';
  } else {
    cBox.style.display = 'block';
    cBox.className = 'conflict-panel';
    var conflictItems = conflicts.map(function(cf) {
      var names = cf.entries.map(function(en) {
        var isO = (en.subj.category || 'obr') === 'obr';
        var tag = isO ? 'Obrig. ' + getPriorityLabel(en.subj) : 'Optativa';
        var altTip = en.subj.offers.length > 1 ? ' [tem ' + en.subj.offers.length + ' turmas!]' : '';
        return escapeHtml(en.subj.code) + ' (' + escapeHtml(en.offer.label) + ' • ' + escapeHtml(tag) + escapeHtml(altTip) + ')';
      }).join(' ⚔️ ');
      return '<li><strong>' + escapeHtml(cf.day) + ' (' + escapeHtml(cf.slot) + ')</strong>: ' + names + '</li>';
    }).join('');
    cBox.innerHTML =
      '<h3>🚨 Atenção: ' + conflicts.length + ' choque(s) de horário encontrado(s)!</h3>' +
      '<ul>' + conflictItems + '</ul>';
  }

  var table = document.getElementById('scheduleTable');
  var headCells = DAY_KEYS.map(function(d) { return '<th>' + DAYS[d] + '</th>'; }).join('');
  var html = '<thead><tr><th>Horário</th>' + headCells + '</tr></thead><tbody>';

  for (var r = 0; r < SLOTS.length; r++) {
    var slot = SLOTS[r];
    if (slot.breakRow) {
      html += '<tr class="break-row ' + (slot.major ? 'major' : '') + '"><td colspan="' + (DAY_KEYS.length + 1) + '">' + slot.label + '</td></tr>';
      continue;
    }
    html += '<tr>';
    html += '<td class="slot-col">' + slot.id + '<span>' + slot.time + '</span></td>';
    for (var col = 0; col < DAY_KEYS.length; col++) {
      var dKey = DAY_KEYS[col];
      var items = cellMap[dKey + '-' + slot.id] || [];
      var isConflict = items.length > 1;
      var pills = items.map(function(en) {
        var p = getSubjectPalette(en.subj);
        var labCls = en.subj.kind === 'lab' ? ' is-lab' : '';
        var labelTag = en.subj.offers.length > 1 ? ' (' + escapeHtml(en.offer.label) + ')' : '';
        var kindLabel = en.subj.kind === 'lab' ? ' [Lab]' : '';
        var styleAttr = 'background:' + p.bg + ';border-color:' + p.border + ';color:' + p.text + ';';
        return '<div class="cell-pill' + labCls + '" style="' + styleAttr + '" title="' + escapeHtml(en.subj.name) + ' - ' + escapeHtml(en.offer.label) + kindLabel + '">' + escapeHtml(en.subj.code) + labelTag + '</div>';
      }).join('');
      html += '<td class="' + (isConflict ? 'conflict-cell' : '') + '">' + pills + '</td>';
    }
    html += '</tr>';
  }
  html += '</tbody>';
  table.innerHTML = html;

  syncSessionBannerUI();
}

syncPriorityOptions();
renderTurmaInputs();
render();
scheduleSessionBannerAutoHide();
