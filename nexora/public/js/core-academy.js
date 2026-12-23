// ─── NEXORA ACADEMY · Мост общих модулей ────────────────────────────────────
// Единая точка импорта для страниц Академии: ядро (core.js) + хранилище
// обучения (academy-store.js). Избегаем циклических импортов в страницах.

export {
  $, $$, esc, uid, debounce, icon, store, toast, confirmDialog,
  downloadText, downloadBlob, buildZip, fileToDataUrl, copyText, currentUser, logoutUser,
  openAuth, initChrome, updateHeaderAuth, ensureAuthModal
} from './core.js?v=authfix13';

export {
  LEVEL_NAMES, ACHIEVEMENTS, ACHIEVEMENT_MAP, levelInfo,
  loadState, saveState, computeStreak, recordActivity,
  addXP, statRun, completeLessonPart, saveQuizResult,
  enrollCourse, finishCourseIfDone, unlockAchievement,
  setDraft, getDraft, setNote, getNote,
  getSettings, updateSettings,
  listNotifications, unreadCount, markNotificationsRead,
  toggleBookmark, mountAcademyHeader,
  bumpQuest, dailyQuests, weeklyMinutes, scheduleReview,
  NEX_REWARDS, WELCOME_BONUS_NEX, PROMO_CODES,
  getNexBalance, addNex, listNexLedger, ownsCourse, ownedCourseSlugs, buyCourse, buyBundle, claimPromo,
  FREEZE_PRICE_NEX, DAILY_BONUS_NEX, CASE_PRICE_NEX, findStreakGap, buyFreeze, claimDailyBonus,
  answerDailyQuiz, dailyQuizDone, openCase, listMistakes, clearMistake,
  referralCodeFor, applyReferralFromUrl, claimReferralCredits, pendingReferralCount,
  cosmeticState, getEquippedCosmetic, buyCosmetic, equipCosmetic, shopFrameClass,
  applyUiMode, recordCertificate, getCertificates
} from './academy-store.js?v=store10k';

import { SHOP_ITEMS } from './shop-data.js';
import { loadState as _loadStateForTheme, cosmeticState as _cosmeticStateForTheme } from './academy-store.js?v=store10k';

/** Применить тему оформления: data-theme на <html> + анимированный градиент-слой для платных. */
export function applyTheme(state = null) {
  try {
    const s = state || _loadStateForTheme();
    const cos = _cosmeticStateForTheme(s);
    let item = SHOP_ITEMS.find(i => i.id === cos.equipped.theme && i.slot === 'theme') || null;
    if (!item || (item.price > 0 && !cos.owned[item.id])) {
      item = SHOP_ITEMS.find(i => i.id === 'theme-izumrud') || null;
    }
    if (!item) return;
    const root = document.documentElement;
    root.dataset.theme = String(item.id).replace(/^theme-/, '');
    root.classList.toggle('theme-anim', !!item.premium);
    let layer = document.getElementById('themeBgLayer');
    if (item.premium) {
      if (!layer) {
        layer = document.createElement('div');
        layer.id = 'themeBgLayer';
        layer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(layer);
      }
    } else if (layer) {
      layer.remove();
    }
  } catch { /* тема необязательна */ }
}
applyTheme();
try { window.addEventListener('nexora:shop', () => applyTheme()); } catch { /* noop */ }
