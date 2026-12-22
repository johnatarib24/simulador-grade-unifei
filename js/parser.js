// Validação e parsing de códigos de horário SIGAA + CSV
function validateShiftPattern(dayLabel, shift, numsStr) {
  var uniqueNums = [];
  var seenNum = {};
  for (var i = 0; i < numsStr.length; i++) {
    var ch = numsStr[i];
    if (!seenNum[ch]) {
      seenNum[ch] = true;
      uniqueNums.push(Number(ch));
    }
  }
  uniqueNums.sort(function(a, b) { return a - b; });
  var seq = uniqueNums.join('');

  if (shift === 'M') {
    if (uniqueNums.length === 4 && seq !== '2345') {
      return 'Na manhã (' + dayLabel + '), bloco de 4 horários só pode ser 2345 (M2-M3-M4-M5).';
    }
    if (uniqueNums.length === 3 && seq !== '123') {
      return 'Na manhã (' + dayLabel + '), aula de 3 horários só pode ser 123 (M1-M2-M3).';
    }
    if (uniqueNums.length === 2 && seq !== '23' && seq !== '45') {
      return 'Na manhã (' + dayLabel + '), aula de 2 horários só pode ser 23 (M2-M3) ou 45 (M4-M5).';
    }
  } else if (shift === 'T') {
    if (uniqueNums.length === 4 && seq !== '1234') {
      return 'Na tarde (' + dayLabel + '), bloco de 4 horários só pode ser 1234 (T1-T2-T3-T4).';
    }
    if (uniqueNums.length === 3 && seq !== '345') {
      return 'Na tarde (' + dayLabel + '), aula de 3 horários só pode ser 345 (T3-T4-T5).';
    }
    if (uniqueNums.length === 2 && seq !== '12' && seq !== '34') {
      return 'Na tarde (' + dayLabel + '), aula de 2 horários só pode ser 12 (T1-T2) ou 34 (T3-T4).';
    }
  }

  return null;
}

function parseSigaa(raw) {
  var tokens = raw.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return { error: 'Digite um código de horário.' };

  var parsed = [];
  var seen = {};
  for (var t = 0; t < tokens.length; t++) {
    var tok = tokens[t];
    var match = tok.match(/^([2-7]+)([MTN])([1-5]+)$/);
    if (!match) return { error: 'Formato inválido em "' + tok + '". Use ex: 24M23 ou 5T345.' };
    var daysStr = match[1];
    var shift = match[2];
    var numsStr = match[3];
    for (var d = 0; d < daysStr.length; d++) {
      var dayCode = daysStr[d];
      var ruleErr = validateShiftPattern(DAYS[dayCode] || dayCode, shift, numsStr);
      if (ruleErr) {
        return { error: ruleErr };
      }
      for (var n = 0; n < numsStr.length; n++) {
        var slotId = shift + numsStr[n];
        if (!VALID_SLOT_IDS[slotId]) {
          return { error: 'Horário "' + slotId + '" não existe nesse turno.' };
        }
        var key = dayCode + '-' + slotId;
        if (!seen[key]) {
          seen[key] = true;
          parsed.push({ day: dayCode, slot: slotId, key: key });
        }
      }
    }
  }
  return { slots: parsed };
}

function splitCSVRows(text) {
  var clean = String(text || '').replace(/^\uFEFF/, '');
  var firstLine = (clean.split(/\r?\n/)[0] || '');
  var semiCount = (firstLine.match(/;/g) || []).length;
  var commaCount = (firstLine.match(/,/g) || []).length;
  var delim = semiCount >= commaCount ? ';' : ',';

  var rows = [];
  var curRow = [];
  var curVal = '';
  var inQuotes = false;

  for (var i = 0; i < clean.length; i++) {
    var ch = clean[i];
    var next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        curVal += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        curVal += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        curRow.push(curVal.trim());
        curVal = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && next === '\n') i++;
        curRow.push(curVal.trim());
        rows.push(curRow);
        curRow = [];
        curVal = '';
      } else {
        curVal += ch;
      }
    }
  }
  if (curVal.length > 0 || curRow.length > 0) {
    curRow.push(curVal.trim());
    rows.push(curRow);
  }
  return rows;
}

function normalizeHeader(h) {
  return String(h || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function inferPriorityLevel(prioStr) {
  var p = String(prioStr || '').toLowerCase();
  if (p.indexOf('alta') !== -1) return 'alta';
  if (p.indexOf('baixa') !== -1) return 'baixa';
  return 'media';
}

function inferActiveStatus(statusStr) {
  var s = String(statusStr || '').trim().toLowerCase();
  if (!s) return true;
  if (s.indexOf('ocult') !== -1 || s.indexOf('inativ') !== -1 || s.indexOf('desativ') !== -1 || s === 'false' || s === '0') {
    return false;
  }
  return true;
}

function parseCSVText(text) {
  var rows = splitCSVRows(text).filter(function(r) {
    return r.some(function(cell) { return cell !== ''; });
  });
  if (!rows.length) return { error: 'Arquivo CSV vazio.' };

  var headerRow = rows[0];
  var colMap = {};
  for (var c = 0; c < headerRow.length; c++) {
    var nh = normalizeHeader(headerRow[c]);
    if (!nh) continue;
    if (nh === 'codigo' || nh === 'code' || nh === 'cod') colMap.code = c;
    else if (nh === 'disciplina' || nh === 'nome' || nh === 'materia' || nh === 'name') colMap.name = c;
    else if (nh === 'turma' || nh === 'class' || nh === 'offer') colMap.turma = c;
    else if (nh === 'horariosigaa' || nh === 'horario' || nh === 'horarios' || nh === 'schedule' || nh === 'sigaa') colMap.schedule = c;
    else if (nh === 'natureza' || nh === 'categoria' || nh === 'category') colMap.category = c;
    else if (nh === 'prioridade' || nh === 'priority') colMap.priority = c;
    else if (nh === 'status' || nh === 'estado' || nh === 'ativo' || nh === 'visibilidade') colMap.status = c;
  }

  var importedByKey = {};
  var order = [];

  function ensureSubject(code, name, turmaLabel, category, priorityLevel, isActive) {
    var cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return null;
    var mapKey = cleanCode + '::' + (turmaLabel || 'T01').trim().toUpperCase();
    if (!importedByKey[mapKey]) {
      var isLab = cleanCode.slice(-1) === 'L' || (name && name.toLowerCase().indexOf('lab') !== -1);
      importedByKey[mapKey] = {
        id: Date.now() + order.length + Math.floor(Math.random() * 1000),
        code: cleanCode,
        kind: isLab ? 'lab' : 'teo',
        name: (name && name.trim()) || cleanCode,
        category: category || 'obr',
        priorityLevel: priorityLevel || 'media',
        active: typeof isActive === 'boolean' ? isActive : true,
        selectedOfferIdx: 0,
        offers: [],
        _slotKeys: {}
      };
      order.push(importedByKey[mapKey]);
    }
    return importedByKey[mapKey];
  }

  var hasStructuredCols = (colMap.code !== undefined || colMap.schedule !== undefined);

  if (hasStructuredCols) {
    for (var r = 1; r < rows.length; r++) {
      var row = rows[r];
      var codeVal = colMap.code !== undefined ? row[colMap.code] : '';
      var schedVal = colMap.schedule !== undefined ? row[colMap.schedule] : '';
      if (!codeVal && !schedVal) continue;
      if (!codeVal) return { error: 'Linha ' + (r + 1) + ': Código da disciplina é obrigatório.' };

      var nameVal = colMap.name !== undefined ? row[colMap.name] : '';
      if (!nameVal) return { error: 'Linha ' + (r + 1) + ': Nome da disciplina é obrigatório para ' + codeVal + '.' };

      var turmaVal = (colMap.turma !== undefined && row[colMap.turma]) ? row[colMap.turma] : 'T01';
      var catRaw = colMap.category !== undefined ? String(row[colMap.category] || '').toLowerCase() : '';
      var catVal = catRaw.indexOf('opt') !== -1 ? 'opt' : 'obr';
      var prioVal = catVal === 'opt'
        ? 'padrao'
        : (colMap.priority !== undefined && row[colMap.priority] ? inferPriorityLevel(row[colMap.priority]) : 'media');
      var statusRaw = colMap.status !== undefined ? row[colMap.status] : '';
      var isActiveVal = inferActiveStatus(statusRaw);

      var subjObj = ensureSubject(codeVal, nameVal, turmaVal, catVal, prioVal, isActiveVal);
      if (!schedVal) return { error: 'Linha ' + (r + 1) + ': Horário SIGAA é obrigatório para ' + codeVal + '.' };

      var parsed = parseSigaa(schedVal);
      if (parsed.error) {
        return { error: 'Linha ' + (r + 1) + ' (' + codeVal + '): ' + parsed.error };
      }
      subjObj.offers.push({
        label: turmaVal.trim().toUpperCase(),
        schedule: schedVal.trim().toUpperCase(),
        slots: parsed.slots
      });
    }
  } else {
    var dayColToKey = {};
    for (var c2 = 0; c2 < headerRow.length; c2++) {
      var nh2 = normalizeHeader(headerRow[c2]);
      if (nh2.indexOf('seg') === 0) dayColToKey[c2] = '2';
      else if (nh2.indexOf('ter') === 0) dayColToKey[c2] = '3';
      else if (nh2.indexOf('qua') === 0) dayColToKey[c2] = '4';
      else if (nh2.indexOf('qui') === 0) dayColToKey[c2] = '5';
      else if (nh2.indexOf('sex') === 0) dayColToKey[c2] = '6';
      else if (nh2.indexOf('sab') === 0) dayColToKey[c2] = '7';
    }
    for (var r2 = 1; r2 < rows.length; r2++) {
      var row2 = rows[r2];
      var slotId = String(row2[0] || '').trim().toUpperCase();
      if (!VALID_SLOT_IDS[slotId]) continue;
      var dCols = Object.keys(dayColToKey);
      for (var dc = 0; dc < dCols.length; dc++) {
        var colIdx = Number(dCols[dc]);
        var dayCode = dayColToKey[colIdx];
        var cellText = String(row2[colIdx] || '').trim();
        if (!cellText) continue;
        var parts = cellText.split('/').map(function(s) { return s.trim(); }).filter(Boolean);
        for (var pIdx = 0; pIdx < parts.length; pIdx++) {
          var m = parts[pIdx].match(/^([A-Z0-9_-]+)(?:\s*\(([^)]+)\))?$/i);
          if (!m) continue;
          var cCode = m[1].toUpperCase();
          var tLbl = (m[2] || 'T01').toUpperCase();
          var sObj = ensureSubject(cCode, cCode, tLbl, 'obr', 'media', true);
          var k = dayCode + '-' + slotId;
          if (!sObj._slotKeys[k]) {
            sObj._slotKeys[k] = true;
            if (!sObj.offers.length) {
              sObj.offers.push({ label: tLbl, schedule: '', slots: [] });
            }
            sObj.offers[0].slots.push({ day: dayCode, slot: slotId, key: k });
          }
        }
      }
    }
    for (var oIdx = 0; oIdx < order.length; oIdx++) {
      var item = order[oIdx];
      if (item.offers[0] && !item.offers[0].schedule) {
        item.offers[0].schedule = item.offers[0].slots.map(function(sl) { return sl.day + sl.slot; }).join(' ');
      }
    }
  }

  var groupedByCode = {};
  var finalList = [];
  for (var k = 0; k < order.length; k++) {
    var entry = order[k];
    delete entry._slotKeys;
    if (!entry.offers.length) {
      return { error: 'A disciplina ' + entry.code + ' não possui horário válido.' };
    }
    if (!groupedByCode[entry.code]) {
      groupedByCode[entry.code] = entry;
      finalList.push(entry);
    } else {
      var existing = groupedByCode[entry.code];
      var prevOffersLen = existing.offers.length;
      existing.offers = existing.offers.concat(entry.offers);
      if (entry.active && !existing.active) {
        existing.active = true;
        existing.selectedOfferIdx = prevOffersLen;
      }
      if (existing.offers.length > 1) {
        existing.kind = 'lab';
      }
    }
  }

  if (!finalList.length) {
    return { error: 'Nenhuma disciplina válida encontrada no CSV.' };
  }

  return { subjects: finalList };
}
