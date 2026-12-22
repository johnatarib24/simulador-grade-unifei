// Persistência temporária da simulação (sessionStorage)
var GRADE_STORAGE_KEY = 'unifei_grade_v4';

function loadSubjects() {
  try { localStorage.removeItem(GRADE_STORAGE_KEY); } catch (e) {}

  try {
    var raw = sessionStorage.getItem(GRADE_STORAGE_KEY);
    var parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function clearPersistedGrade() {
  try { sessionStorage.removeItem(GRADE_STORAGE_KEY); } catch (e) {}
  try { localStorage.removeItem(GRADE_STORAGE_KEY); } catch (e) {}
}

function saveSubjectsToSession(list) {
  try {
    sessionStorage.setItem(GRADE_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {}
}
