/**
 * ============================================
 * CONSTANTS (constants.js)
 * ============================================
 * Single source of truth for the app configuration.
 * Values match the original QuizMaster website.
 */

// Animation timings (ms)
export const ANIMATION_DURATION = 500;
export const QUESTION_TRANSITION_DELAY = ANIMATION_DURATION * 2; // 1000ms

// Timer settings (seconds)
export const TIMER_DURATION = 15;
export const TIMER_WARNING_THRESHOLD = 5;

// Quiz settings
export const MIN_QUESTIONS = 1;
export const MAX_QUESTIONS = 50;
export const DEFAULT_DIFFICULTY = 'easy';

// LocalStorage
export const STORAGE_KEY_HIGH_SCORES = 'quizApp_highScores';
export const MAX_HIGH_SCORES = 10;

// API
export const API_BASE_URL = 'https://opentdb.com/api.php';
export const API_SUCCESS_CODE = 0;

// Keyboard shortcuts for answers
export const ANSWER_KEYS = ['1', '2', '3', '4'];
