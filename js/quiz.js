/**
 * ============================================
 * QUIZ CLASS (quiz.js)
 * ============================================
 * Manages the whole quiz game state: API calls, score,
 * question index, high scores (localStorage) and the results screen.
 */

import {
  API_BASE_URL,
  API_SUCCESS_CODE,
  STORAGE_KEY_HIGH_SCORES,
  MAX_HIGH_SCORES,
} from './constants.js';
import { soundManager } from './sounds.js';

export default class Quiz {
  /**
   * @param {string} category - Category ID ('' = random)
   * @param {string} difficulty - easy | medium | hard
   * @param {number} numberOfQuestions
   * @param {string} playerName
   */
  constructor(category, difficulty, numberOfQuestions, playerName = 'Player') {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = parseInt(numberOfQuestions, 10);
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  /**
   * Fetch questions from the Open Trivia DB API
   * @returns {Promise<Array>}
   */
  async getQuestions() {
    const response = await fetch(this.buildApiUrl());

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();

    if (data.response_code !== API_SUCCESS_CODE) {
      throw new Error(this.getApiErrorMessage(data.response_code));
    }

    this.questions = data.results;
    return this.questions;
  }

  /** Build the API URL, e.g. https://opentdb.com/api.php?amount=10&difficulty=easy */
  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });

    if (this.category) {
      params.append('category', this.category);
    }

    return `${API_BASE_URL}?${params.toString()}`;
  }

  /** Human readable message for API response codes */
  getApiErrorMessage(code) {
    const errorMessages = {
      1: 'Not enough questions available for your criteria. Try reducing the number or changing category.',
      2: 'Invalid parameter in request.',
      3: 'Session token not found.',
      4: 'Session token exhausted. Please try again.',
      5: 'Too many requests. Please wait a few seconds and try again.',
    };
    return errorMessages[code] || 'An unknown error occurred.';
  }

  incrementScore() {
    this.score += 1;
  }

  /** @returns {object|null} */
  getCurrentQuestion() {
    if (this.currentQuestionIndex < this.questions.length) {
      return this.questions[this.currentQuestionIndex];
    }
    return null;
  }

  /** Move to the next question. @returns {boolean} true if there is one */
  nextQuestion() {
    this.currentQuestionIndex += 1;
    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  /** @returns {number} 0-100 */
  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  /** Save current result into the top-10 leaderboard */
  saveHighScore() {
    const highScores = this.getHighScores();

    highScores.push({
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      category: this.category || 'Any',
      date: new Date().toLocaleDateString(),
    });

    highScores.sort((a, b) => b.percentage - a.percentage);
    highScores.splice(MAX_HIGH_SCORES);

    localStorage.setItem(STORAGE_KEY_HIGH_SCORES, JSON.stringify(highScores));
  }

  /** @returns {Array} saved high scores */
  getHighScores() {
    try {
      const scores = localStorage.getItem(STORAGE_KEY_HIGH_SCORES);
      return scores ? JSON.parse(scores) : [];
    } catch {
      return [];
    }
  }

  /** True if fewer than 10 saved, or current % beats the lowest saved */
  isHighScore() {
    const highScores = this.getHighScores();
    if (highScores.length < MAX_HIGH_SCORES) return true;
    return this.getScorePercentage() > highScores[highScores.length - 1].percentage;
  }

  /** Escape user-provided text before injecting it into HTML */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /** Build the leaderboard markup */
  buildLeaderboard(highScores) {
    if (highScores.length === 0) return '';

    const rankClasses = ['gold', 'silver', 'bronze'];

    const items = highScores
      .slice(0, MAX_HIGH_SCORES)
      .map(
        (hs, i) => `
          <li class="leaderboard-item ${rankClasses[i] || ''}">
            <span class="leaderboard-rank">#${i + 1}</span>
            <span class="leaderboard-name">${this.escapeHtml(hs.name)}</span>
            <span class="leaderboard-score">${hs.percentage}%</span>
          </li>
        `
      )
      .join('');

    return `
      <div class="leaderboard">
        <h4 class="leaderboard-title">
          <i class="fa-solid fa-trophy"></i> Leaderboard
        </h4>
        <ul class="leaderboard-list">${items}</ul>
      </div>
    `;
  }

  /** Play the fanfare, save score if needed, and return the results HTML */
  endQuiz() {
    soundManager.playComplete();

    const percentage = this.getScorePercentage();
    const isNewHighScore = this.isHighScore();

    // Save FIRST so the new score appears in the leaderboard
    if (isNewHighScore) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();

    return `
      <div class="game-card results-card" role="dialog" aria-labelledby="gameResult">
        <h2 id="gameResult" class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          isNewHighScore
            ? `<div class="new-record-badge">
                 <i class="fa-solid fa-star"></i> New High Score!
               </div>`
            : ''
        }

        ${this.buildLeaderboard(highScores)}

        <div class="action-buttons">
          <button class="btn-restart" aria-label="Play again">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
