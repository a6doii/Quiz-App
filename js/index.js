/**
 * ============================================
 * MAIN ENTRY POINT (index.js)
 * ============================================
 * DOM references, form validation, loading/error states,
 * and starting the quiz.
 */

import Question from './question.js';
import Quiz from './quiz.js';
import { soundManager } from './sounds.js';
import { MIN_QUESTIONS, MAX_QUESTIONS, DEFAULT_DIFFICULTY } from './constants.js';

// ============================================
// DOM Element References
// ============================================
const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyOptions = document.getElementById('difficultyOptions');
const questionsNumber = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.querySelector('.questions-container');

// Current quiz instance
let currentQuiz = null;

// ============================================
// Loading / Error states
// ============================================
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  questionsContainer.querySelector('.loading-overlay')?.remove();
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message"></p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;
  questionsContainer.querySelector('.error-message').textContent = message;
  questionsContainer.querySelector('.retry-btn').addEventListener('click', resetToStart);
}

// ============================================
// Form validation
// ============================================
/** @returns {{isValid: boolean, error: string|null}} */
function validateForm() {
  const value = parseInt(questionsNumber.value, 10);

  if (!questionsNumber.value || isNaN(value)) {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }
  if (value < MIN_QUESTIONS) {
    return { isValid: false, error: `Minimum ${MIN_QUESTIONS} question required.` };
  }
  if (value > MAX_QUESTIONS) {
    return { isValid: false, error: `Maximum ${MAX_QUESTIONS} questions allowed.` };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  quizOptionsForm.querySelector('.form-error')?.remove();

  const errorDiv = document.createElement('div');
  errorDiv.className = 'form-error';
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;
  startQuizBtn.parentNode.insertBefore(errorDiv, startQuizBtn);

  // Fade out and remove after 3 seconds
  setTimeout(() => {
    errorDiv.style.opacity = '0';
    errorDiv.style.transform = 'translateY(-10px)';
    setTimeout(() => errorDiv.remove(), 300);
  }, 3000);
}

// ============================================
// Reset / Start
// ============================================
function resetToStart() {
  questionsContainer.innerHTML = '';
  categoryInput.value = '';
  difficultyOptions.value = DEFAULT_DIFFICULTY;
  questionsNumber.value = '';
  quizOptionsForm.classList.remove('hidden');
  currentQuiz = null;
}

async function startQuiz() {
  // 1-2. Validate
  const validation = validateForm();
  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  // Audio must be initialized after a user gesture
  soundManager.init();

  // 3. Form values
  const playerName = playerNameInput.value.trim() || 'Player';
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = parseInt(questionsNumber.value, 10);

  // 4. Create quiz
  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  // 5-6. Hide form, show loading
  quizOptionsForm.classList.add('hidden');
  showLoading();

  // 7-8. Fetch and display first question
  try {
    await currentQuiz.getQuestions();
    hideLoading();

    if (currentQuiz.questions.length === 0) {
      throw new Error('No questions received from the API.');
    }

    const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
    firstQuestion.displayQuestion();
  } catch (error) {
    hideLoading();
    showError(error.message || 'Failed to load questions. Please try again.');
  }
}

// ============================================
// Event Listeners
// ============================================
startQuizBtn.addEventListener('click', startQuiz);

questionsNumber.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    startQuiz();
  }
});
