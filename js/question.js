/**
 * ============================================
 * QUESTION CLASS (question.js)
 * ============================================
 * Displays a single question, handles answers (click + keys 1-4),
 * the countdown timer, sounds, and the transition to the next question.
 */

import {
  ANIMATION_DURATION,
  QUESTION_TRANSITION_DELAY,
  TIMER_DURATION,
  TIMER_WARNING_THRESHOLD,
  ANSWER_KEYS,
} from './constants.js';
import { soundManager } from './sounds.js';

export default class Question {
  /**
   * @param {import('./quiz.js').default} quiz
   * @param {HTMLElement} container
   * @param {Function} onQuizEnd - called when the player presses "Play Again"
   */
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((a) => this.decodeHtml(a));
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = TIMER_DURATION;
    this.keyboardHandler = null;
  }

  /** Decode HTML entities (&amp; -> &, &quot; -> ", &#039; -> ') */
  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  /** Escape text so it can be safely placed inside HTML / attributes */
  escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Fisher-Yates shuffle of all answers */
  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }
    return answers;
  }

  /** @returns {number} progress percentage */
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  /** Font Awesome icon for the difficulty badge */
  getDifficultyIcon() {
    const icons = {
      easy: 'fa-face-smile',
      medium: 'fa-face-meh',
      hard: 'fa-skull',
    };
    return icons[this.quiz.difficulty] || 'fa-gauge-high';
  }

  /** Render the question card and start interaction */
  displayQuestion() {
    const total = this.quiz.numberOfQuestions;
    const current = this.index + 1;
    const progress = this.getProgress();

    const answersMarkup = this.allAnswers
      .map((choice, i) => {
        const safe = this.escapeHtml(choice);
        return `
          <button
            class="answer-btn"
            role="option"
            tabindex="0"
            data-index="${i}"
            data-answer="${safe}"
            aria-label="Answer ${i + 1}: ${safe}. Press ${i + 1} to select."
          >
            <span class="answer-key">${i + 1}</span>
            <span class="answer-text">${safe}</span>
          </button>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div class="game-card question-card" role="region" aria-label="Round ${current} of ${total}">

        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Round ${current}/${total}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progress}%" role="progressbar"
              aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.escapeHtml(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${this.quiz.difficulty}">
            <i class="fa-solid ${this.getDifficultyIcon()}"></i>
            <span>${this.quiz.difficulty}</span>
          </div>
          <div class="stat-badge timer" aria-live="polite" aria-label="Time remaining">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${current}/${total}</span>
          </div>
        </div>

        <h2 class="question-text" id="questionText">${this.escapeHtml(this.question)}</h2>

        <div class="answers-grid" role="listbox" aria-labelledby="questionText">
          ${answersMarkup}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.addEventListeners();
    this.startTimer();
  }

  /** Click, Enter/Space on focused button, and number keys 1-4 */
  addEventListeners() {
    const allChoices = this.container.querySelectorAll('.answer-btn');

    allChoices.forEach((choice) => {
      choice.addEventListener('click', () => this.checkAnswer(choice));

      choice.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          this.checkAnswer(choice);
        }
      });
    });

    this.keyboardHandler = (event) => {
      if (!ANSWER_KEYS.includes(event.key)) return;
      const index = parseInt(event.key, 10) - 1;
      if (index < allChoices.length) {
        this.checkAnswer(allChoices[index]);
      }
    };

    document.addEventListener('keydown', this.keyboardHandler);
  }

  /** Remove the global keyboard listener */
  removeEventListeners() {
    if (this.keyboardHandler) {
      document.removeEventListener('keydown', this.keyboardHandler);
      this.keyboardHandler = null;
    }
  }

  /** 15s countdown; warning class + beep in the last 5 seconds */
  startTimer() {
    const timerDisplay = this.container.querySelector('.timer-value');
    const timerBadge = this.container.querySelector('.stat-badge.timer');

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;

      if (timerDisplay) timerDisplay.textContent = this.timeRemaining;

      if (this.timeRemaining <= TIMER_WARNING_THRESHOLD) {
        timerBadge?.classList.add('warning');
        soundManager.playWarning();
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        if (!this.answered) {
          soundManager.playTimeUp();
          this.handleTimeUp();
        }
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /** Timer hit 0: reveal answer, show TIME'S UP!, move on */
  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();

    this.container.querySelectorAll('.answer-btn').forEach((choice) => {
      if (choice.dataset.answer === this.correctAnswer) {
        choice.classList.add('correct');
      } else {
        choice.classList.add('disabled');
      }
    });

    const scorePanel = this.container.querySelector('.question-card .score-panel');
    if (scorePanel) {
      const timeUpMsg = document.createElement('div');
      timeUpMsg.className = 'time-up-message';
      timeUpMsg.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
      scorePanel.before(timeUpMsg);
    }

    this.animateQuestion(ANIMATION_DURATION);
  }

  /** Validate the selected answer */
  checkAnswer(choiceElement) {
    if (this.answered) return;

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect = selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    this.container.querySelectorAll('.answer-btn').forEach((choice) => {
      if (choice !== choiceElement) choice.classList.add('disabled');
    });

    if (isCorrect) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      soundManager.playCorrect();
    } else {
      choiceElement.classList.add('wrong');
      soundManager.playWrong();
      this.highlightCorrectAnswer();
    }

    this.animateQuestion(ANIMATION_DURATION);
  }

  /** Reveal the correct answer after a wrong pick */
  highlightCorrectAnswer() {
    this.container.querySelectorAll('.answer-btn').forEach((choice) => {
      if (choice.dataset.answer === this.correctAnswer) {
        choice.classList.add('correct-reveal');
        choice.classList.remove('disabled');
      }
    });
  }

  /** Show next question or the results screen */
  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const nextQuestion = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQuestion.displayQuestion();
      return;
    }

    this.container.innerHTML = this.quiz.endQuiz();

    const playAgainBtn = this.container.querySelector('.btn-restart');
    playAgainBtn?.addEventListener('click', () => {
      playAgainBtn.classList.add('loading');
      playAgainBtn.innerHTML = '<i class="fa-solid fa-spinner"></i> Loading...';
      setTimeout(() => this.onQuizEnd(), 500);
    });
  }

  /** Wait, play the exit animation, then go to the next question */
  animateQuestion(duration) {
    setTimeout(() => {
      this.container.querySelector('.question-card')?.classList.add('exit');
      setTimeout(() => this.getNextQuestion(), duration);
    }, QUESTION_TRANSITION_DELAY);
  }
}
