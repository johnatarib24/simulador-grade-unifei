// Gerenciamento de tema claro/escuro com fallback para preferência do sistema
var THEME_KEY = 'unifei_grade_theme_v1';
var mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

function getSystemTheme() {
  return mediaQuery && mediaQuery.matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  var resolved = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', resolved);
  var btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.textContent = resolved === 'dark' ? '☀️ Claro' : '🌙 Escuro';
  }
}

function initTheme() {
  var saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (e) {
    saved = null;
  }
  applyTheme(saved === 'light' || saved === 'dark' ? saved : getSystemTheme());

  if (mediaQuery && mediaQuery.addEventListener) {
    mediaQuery.addEventListener('change', function(e) {
      var manual = null;
      try {
        manual = localStorage.getItem(THEME_KEY);
      } catch (err) {
        manual = null;
      }
      if (!manual) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    });
  }
}

function toggleTheme() {
  var current = document.documentElement.getAttribute('data-theme') || getSystemTheme();
  var next = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (e) {}
  applyTheme(next);
  if (typeof render === 'function') render();
}

initTheme();
