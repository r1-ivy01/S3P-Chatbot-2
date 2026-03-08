import { ChatSettings, TopicMastery, StudySession, DailyChallenge } from '@/types/s3p';

const STORAGE_KEYS = {
  CHAT_SETTINGS: 's3p_chat_settings',
  TOPIC_MASTERY: 's3p_topic_mastery',
  STUDY_SESSIONS: 's3p_study_sessions',
  DAILY_CHALLENGE: 's3p_daily_challenge',
  STREAK: 's3p_streak',
} as const;

export function getChatSettings(): ChatSettings {
  const stored = localStorage.getItem(STORAGE_KEYS.CHAT_SETTINGS);
  if (stored) return JSON.parse(stored);
  return { studentClass: '10', subject: 'science', explanationMode: 'easy', languageStyle: 'simple-english' };
}

export function saveChatSettings(settings: ChatSettings) {
  localStorage.setItem(STORAGE_KEYS.CHAT_SETTINGS, JSON.stringify(settings));
}

export function getTopicMastery(): TopicMastery[] {
  const stored = localStorage.getItem(STORAGE_KEYS.TOPIC_MASTERY);
  return stored ? JSON.parse(stored) : [];
}

export function updateTopicMastery(topic: string, update: Partial<TopicMastery>) {
  const mastery = getTopicMastery();
  const idx = mastery.findIndex(m => m.topic === topic);
  if (idx >= 0) {
    mastery[idx] = { ...mastery[idx], ...update, lastStudiedAt: new Date().toISOString() };
  } else {
    mastery.push({
      topic,
      subject: update.subject || 'science',
      studentClass: update.studentClass || '10',
      strength: 'weak',
      doubtsAsked: 0,
      practiceCorrect: 0,
      practiceWrong: 0,
      challengesSolved: 0,
      lastStudiedAt: new Date().toISOString(),
      confidenceScore: 0,
      ...update,
    });
  }
  // Recalculate strength
  const item = mastery[idx >= 0 ? idx : mastery.length - 1];
  const total = item.practiceCorrect + item.practiceWrong;
  const accuracy = total > 0 ? item.practiceCorrect / total : 0;
  if (accuracy > 0.8 && total >= 3) item.strength = 'strong';
  else if (accuracy > 0.5) item.strength = 'improving';
  else if (total > 0) item.strength = 'weak';
  else item.strength = 'needs-revision';
  item.confidenceScore = Math.round(accuracy * 100);
  localStorage.setItem(STORAGE_KEYS.TOPIC_MASTERY, JSON.stringify(mastery));
}

export function getStudySessions(): StudySession[] {
  const stored = localStorage.getItem(STORAGE_KEYS.STUDY_SESSIONS);
  return stored ? JSON.parse(stored) : [];
}

export function recordStudyActivity(type: 'concept' | 'practice-correct' | 'practice-wrong') {
  const sessions = getStudySessions();
  const today = new Date().toISOString().split('T')[0];
  let session = sessions.find(s => s.date === today);
  if (!session) {
    session = { date: today, conceptsStudied: 0, practiceAttempts: 0, correctAnswers: 0, wrongAnswers: 0 };
    sessions.push(session);
  }
  if (type === 'concept') session.conceptsStudied++;
  else if (type === 'practice-correct') { session.practiceAttempts++; session.correctAnswers++; }
  else { session.practiceAttempts++; session.wrongAnswers++; }
  localStorage.setItem(STORAGE_KEYS.STUDY_SESSIONS, JSON.stringify(sessions));
}

export function getDailyChallenge(): DailyChallenge | null {
  const stored = localStorage.getItem(STORAGE_KEYS.DAILY_CHALLENGE);
  if (!stored) return null;
  const challenge: DailyChallenge = JSON.parse(stored);
  const today = new Date().toISOString().split('T')[0];
  if (challenge.date !== today) return null;
  return challenge;
}

export function saveDailyChallenge(challenge: DailyChallenge) {
  localStorage.setItem(STORAGE_KEYS.DAILY_CHALLENGE, JSON.stringify(challenge));
}

export function getStreak(): number {
  const stored = localStorage.getItem(STORAGE_KEYS.STREAK);
  return stored ? JSON.parse(stored) : 0;
}

export function updateStreak() {
  const streak = getStreak();
  localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streak + 1));
}
