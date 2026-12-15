import API_BASE from './api';
import { fetchJsonCached } from './offlineCache';
const API_URL = `${API_BASE}/api/quiz`;

/**
 * Fetch the quiz for a specific story
 * @param {string} storyId 
 * @returns {Promise<Object>} The quiz data containing questions and options (without answers)
 */
export const getQuiz = async (storyId, lang = 'ur') => {
  // Network-first with offline-pack cache fallback (Phase 14). Submitting
  // answers still needs the server for grading.
  const { data } = await fetchJsonCached(`${API_URL}/${storyId}?lang=${lang}`);
  return data;
};

/**
 * Submit quiz answers for grading
 * @param {string} storyId 
 * @param {Array<{questionId: string, selectedIndex: number}>} answers 
 * @param {string} lang The language of the quiz (ur or en)
 * @returns {Promise<Object>} The grading results, including the score and explanations
 */
export const submitQuiz = async (storyId, answers, lang = 'ur') => {
  const response = await fetch(`${API_URL}/${storyId}/submit?lang=${lang}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ answers }),
  });
  if (!response.ok) {
    throw new Error('Failed to submit quiz');
  }
  return response.json();
};

