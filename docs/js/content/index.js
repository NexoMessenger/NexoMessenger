// ─── NEXORA ACADEMY · Реестр контента ───────────────────────────────────────
// Все уроки платформы: встроенные (Python/HTML/CSS/JS) + созданные в админке.

import { PYTHON_LESSONS } from './python.js';
import { HTML_LESSONS } from './html.js';
import { CSS_LESSONS } from './css.js';
import { JS_LESSONS } from './javascript.js';
import { SQL_LESSONS } from './sql.js';
import { PYTHON_PRO_LESSONS, JS_GAMES_LESSONS } from './premium.js';
import { THREEJS_LESSONS, RACING_LESSONS } from './threejs.js';
import { GITHUB_LESSONS } from './github.js';
import { JAVA_LESSONS } from './java.js';
import { TYPESCRIPT_LESSONS } from './typescript.js';
import { CPP_LESSONS } from './cpp.js';
import { CSHARP_LESSONS } from './csharp.js';
import { PHP_LESSONS } from './php.js';
import { GO_LESSONS } from './go.js';
import { RUST_LESSONS } from './rust.js';
import { TELEGRAM_BOT_LESSONS } from './telegram-bot.js';
import { AI_PYTHON_LESSONS } from './ai-python.js';
import { WEB_STORE_LESSONS } from './web-store.js';
import { REACT_LESSONS } from './react.js';
import { BACKEND_LESSONS } from './backend.js';
import { ALGORITHMS_LESSONS } from './algorithms.js';
import { PYTHON_DATA_LESSONS } from './python-data.js';
import { THREE3D_MODELS_LESSONS } from './threejs-models.js';
import { BLENDER_LESSONS } from './blender.js';
import { UNITY_LESSONS } from './unity.js';
import { PC_BUILDER_LESSONS } from './pc-builder.js';
import { store } from '../core.js?v=authfix15';

const ADMIN_KEY = 'nexora_admin_lessons_v1';

function adminLessons() {
  try {
    const raw = store.get(ADMIN_KEY, []);
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}

export function saveAdminLessons(list) {
  store.set(ADMIN_KEY, list);
}

function buildRegistry(serverAdmin = []) {
  const map = new Map();
  for (const l of [...PYTHON_LESSONS, ...HTML_LESSONS, ...CSS_LESSONS, ...JS_LESSONS, ...SQL_LESSONS, ...PYTHON_PRO_LESSONS, ...JS_GAMES_LESSONS, ...THREEJS_LESSONS, ...RACING_LESSONS, ...GITHUB_LESSONS, ...JAVA_LESSONS, ...TYPESCRIPT_LESSONS, ...CPP_LESSONS, ...CSHARP_LESSONS, ...PHP_LESSONS, ...GO_LESSONS, ...RUST_LESSONS, ...TELEGRAM_BOT_LESSONS, ...AI_PYTHON_LESSONS, ...WEB_STORE_LESSONS, ...REACT_LESSONS, ...BACKEND_LESSONS, ...ALGORITHMS_LESSONS, ...PYTHON_DATA_LESSONS, ...THREE3D_MODELS_LESSONS, ...BLENDER_LESSONS, ...UNITY_LESSONS, ...PC_BUILDER_LESSONS]) {
    map.set(l.id, l);
  }
  for (const l of [...adminLessons(), ...(Array.isArray(serverAdmin) ? serverAdmin : [])]) {
    if (l && l.id) map.set(l.id, l);
  }
  return map;
}

let REGISTRY = buildRegistry();
export function refreshRegistry() { REGISTRY = buildRegistry(); return REGISTRY; }

// Демо-сервер может хранить админ-уроки централизованно (кабинет шлёт POST
// /api/admin-lessons). Подмешиваем серверный список один раз при загрузке
// и уведомляем страницы событием nexora:content — они перерендерятся.
try {
  if (typeof fetch === 'function' && typeof location !== 'undefined' && String(location.protocol).startsWith('http')) {
    fetch('/NexoMessenger/api/admin-lessons')
      .then(r => (r.ok ? r.json() : null))
      .then(list => {
        if (Array.isArray(list) && list.length) {
          REGISTRY = buildRegistry(list);
          if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('nexora:content'));
        }
      })
      .catch(() => {});
  }
} catch { /* без сети работает локальный список */ }

export function getLesson(id) {
  const l = REGISTRY.get(id);
  if (!l || l.hidden) return null;
  return l;
}

export function lessonsOfCourse(slug) {
  return [...REGISTRY.values()]
    .filter(l => l.course === slug && !l.hidden)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function courseModules(slug) {
  const byNum = new Map();
  for (const l of lessonsOfCourse(slug)) {
    const num = l.module || 1;
    if (!byNum.has(num)) byNum.set(num, { num, title: l.moduleTitle || `Модуль ${num}`, lessons: [] });
    byNum.get(num).lessons.push(l);
  }
  return [...byNum.values()].sort((a, b) => a.num - b.num);
}

export function courseStats(slug) {
  const lessons = lessonsOfCourse(slug);
  return {
    lessons: lessons.length,
    practical: lessons.filter(l => l.task).length,
    tests: lessons.filter(l => l.quiz?.length).length,
    projects: lessons.filter(l => l.task?.project).length,
    xp: lessons.reduce((s, l) => s + (l.xp || 60), 0) + (lessons.length ? 500 : 0),
    minutes: lessons.reduce((s, l) => s + (l.duration || 10), 0)
  };
}

export function lessonPosition(lesson) {
  const list = lessonsOfCourse(lesson.course);
  return list.findIndex(l => l.id === lesson.id) + 1;
}

export function isLessonDone(state, lessonId) {
  return !!state.completed[lessonId]?.done;
}

export function nextLessonOf(lesson) {
  if (!lesson?.nextLesson) return null;
  return getLesson(lesson.nextLesson);
}

/** Части урока, выполненные пользователем (теория/практика/тест по отдельности). */
export function completedParts(state, lessonId) {
  const c = state?.completed?.[lessonId] || {};
  return { theory: !!c.theory, practice: !!c.practice, quiz: !!c.quiz, done: !!c.done };
}

/**
 * Урок закрыт, пока в предыдущем уроке не выполнено практическое задание.
 * Практика — главный навык: именно она открывает следующий урок. Полное
 * прохождение (теория + практика + тест) нужно для прогресса курса и отметки
 * «пройден», но не держит пользователя в тупике у кнопки «Следующий урок».
 * Первый урок всегда открыт.
 */
export function isLocked(state, lesson) {
  const list = lessonsOfCourse(lesson.course);
  const idx = list.findIndex(l => l.id === lesson.id);
  if (idx <= 0) return false;
  const prev = completedParts(state, list[idx - 1].id);
  return !(prev.done || prev.practice);
}

export function completedCount(state, slug) {
  return lessonsOfCourse(slug).filter(l => isLessonDone(state, l.id)).length;
}

/** XP за практическое задание: базовая часть + премия проекту (без двойного начисления). */
export function practiceXP(lesson) {
  return Math.max(30, (lesson.xp || 60) - 30);
}

export function allAchievementsIds() {
  return [...REGISTRY.keys()];
}
