// Exportação e importação de grade (CSV e JSON)
function canExportGrade(formatLabel) {
  if (!subjects.length) {
    openNoticeModal(
      '⚠️ Nada para exportar',
      'A grade está vazia. Adicione ou importe pelo menos uma disciplina antes de exportar' + (formatLabel ? ' em ' + formatLabel : '') + '.'
    );
    return false;
  }

  var hasActive = subjects.some(function(s) { return !!s.active; });
  if (!hasActive) {
    openNoticeModal(
      '⚠️ Nenhuma disciplina ativa',
      'Todas as disciplinas estão ocultas. Ative ao menos uma na grade antes de exportar' + (formatLabel ? ' em ' + formatLabel : '') + '.'
    );
    return false;
  }

  return true;
}

function downloadFile(filename, content, mimeType) {
  var blob = new Blob([content], { type: mimeType });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
}

function csvEscape(val) {
  var str = String(val == null ? '' : val);
  if (str.indexOf(';') !== -1 || str.indexOf('"') !== -1 || str.indexOf('\n') !== -1) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function exportCSV() {
  if (editingSubjectId !== null) return;
  if (!canExportGrade('CSV')) return;
  var cellMap = buildCellMap();

  var catalogRows = [];
  for (var i = 0; i < subjects.length; i++) {
    var subj = subjects[i];
    var statusLabel = subj.active ? 'Ativa' : 'Oculta';
    var catLabel = (subj.category || 'obr') === 'obr' ? 'Obrigatória' : 'Optativa';
    var prioLabel = getPriorityLabel(subj);
    var offers = Array.isArray(subj.offers) && subj.offers.length
      ? subj.offers
      : [{ label: 'T01', schedule: '' }];

    for (var o = 0; o < offers.length; o++) {
      var offer = offers[o];
      catalogRows.push({
        code: subj.code,
        name: subj.name,
        offerLabel: offer.label,
        schedule: offer.schedule,
        catLabel: catLabel,
        prioLabel: prioLabel,
        statusLabel: statusLabel
      });
    }
  }

  var header = ['Horário', 'Faixa'].concat(DAY_KEYS.map(function(d) { return DAYS[d]; }));
  header = header.concat(['', 'Código', 'Disciplina', 'Turma', 'Horário SIGAA', 'Natureza', 'Prioridade', 'Status']);

  var lessonSlots = SLOTS.filter(function(s) { return !s.breakRow; });
  var totalRows = Math.max(lessonSlots.length, catalogRows.length);
  var lines = [header.map(csvEscape).join(';')];

  for (var r = 0; r < totalRows; r++) {
    var rowCols = [];
    if (r < lessonSlots.length) {
      var sl = lessonSlots[r];
      rowCols.push(sl.id, sl.time);
      for (var c = 0; c < DAY_KEYS.length; c++) {
        var dKey = DAY_KEYS[c];
        var items = cellMap[dKey + '-' + sl.id] || [];
        var text = items.map(function(en) {
          var tag = en.subj.offers.length > 1 ? ' (' + en.offer.label + ')' : '';
          return en.subj.code + tag;
        }).join(' / ');
        rowCols.push(text);
      }
    } else {
      rowCols.push('', '', '', '', '', '', '', '');
    }

    rowCols.push('');

    if (r < catalogRows.length) {
      var item = catalogRows[r];
      rowCols.push(
        item.code,
        item.name,
        item.offerLabel,
        item.schedule,
        item.catLabel,
        item.prioLabel,
        item.statusLabel
      );
    } else {
      rowCols.push('', '', '', '', '', '', '');
    }

    lines.push(rowCols.map(csvEscape).join(';'));
  }

  downloadFile('grade-unifei.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8;');
}

function handleExportSelect(selectEl) {
  var format = selectEl.value;
  selectEl.value = '';
  if (!format || editingSubjectId !== null) return;

  var label = format === 'csv' ? 'CSV' : 'JSON';
  if (!canExportGrade(label)) return;

  if (format === 'csv') exportCSV();
  else if (format === 'json') exportJSON();
}

function handleImportSelect(selectEl) {
  var format = selectEl.value;
  selectEl.value = '';
  if (!format || editingSubjectId !== null) return;

  if (format === 'csv') triggerImportCSV();
  else if (format === 'json') triggerImportJSON();
}

function triggerImportCSV() {
  if (editingSubjectId !== null) return;
  document.getElementById('csvFileInput').value = '';
  document.getElementById('csvFileInput').click();
}

function importCSV(event) {
  var file = event.target.files && event.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    var res = parseCSVText(e.target.result);
    if (res.error) {
      openNoticeModal('⚠️ Erro ao importar CSV', res.error);
      return;
    }
    editingSubjectId = null;
    document.getElementById('saveSubjectBtn').textContent = '+ Salvar Disciplina';
    document.getElementById('cancelEditBtn').style.display = 'none';
    syncEditFocusState();
    subjects = res.subjects;
    save();
    render();
    openNoticeModal('📥 CSV Importado', 'CSV importado com sucesso (' + subjects.length + ' disciplina(s))!');
  };
  reader.readAsText(file, 'UTF-8');
}

function exportJSON() {
  if (editingSubjectId !== null) return;
  if (!canExportGrade('JSON')) return;
  var payload = JSON.stringify({
    exportedAt: new Date().toISOString(),
    subjects: subjects
  }, null, 2);
  downloadFile('grade-semanal-unifei.json', payload, 'application/json;charset=utf-8;');
}

function triggerImportJSON() {
  if (editingSubjectId !== null) return;
  document.getElementById('jsonFileInput').value = '';
  document.getElementById('jsonFileInput').click();
}

function importJSON(event) {
  var file = event.target.files && event.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var data = JSON.parse(e.target.result);
      var list = Array.isArray(data) ? data : (data && Array.isArray(data.subjects) ? data.subjects : null);
      if (!list) {
        openNoticeModal('⚠️ Arquivo JSON inválido', 'Não foi possível encontrar a lista de disciplinas no arquivo JSON.');
        return;
      }
      editingSubjectId = null;
      document.getElementById('saveSubjectBtn').textContent = '+ Salvar Disciplina';
      document.getElementById('cancelEditBtn').style.display = 'none';
      syncEditFocusState();
      subjects = list;
      save();
      render();
      openNoticeModal('📂 JSON Importado', 'Grade importada com sucesso (' + subjects.length + ' disciplina(s))!');
    } catch (err) {
      openNoticeModal('⚠️ Erro ao ler JSON', 'Não foi possível ler o arquivo JSON.');
    }
  };
  reader.readAsText(file);
}
