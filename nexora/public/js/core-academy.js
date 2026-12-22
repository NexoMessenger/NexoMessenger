// ─── NEXORA ACADEMY · Мост общих модулей ────────────────────────────────────
// Единая точка импорта для страниц Академии: ядро (core.js) + хранилище
// обучения (academy-store.js). Избегаем циклических импортов в страницах.

export {
  $, $$, esc, uid, debounce, icon, store, toast, confirmDialog,
  downloadText, downloadBlob, buildZip, fileToDataUrl, copyText, currentUser, logoutUser,
  openAuth, initChrome, updateHeaderAuth, ensureAuthModal
} from './core.js';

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
} from './academy-store.js';
