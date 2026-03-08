// Types for S3P application
export type LanguageStyle = 'hinglish' | 'tanglish' | 'simple-english';
export type ExplanationMode = 'easy' | 'medium' | 'exam-style';
export type StudentClass = '9' | '10';
export type Subject = 'science' | 'mathematics';
export type QuestionType = 'mcq' | 'descriptive';
export type Difficulty = 'easy' | 'mid' | 'hard';
export type TopicStrength = 'strong' | 'improving' | 'weak' | 'needs-revision';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatSettings {
  studentClass: StudentClass;
  subject: Subject;
  explanationMode: ExplanationMode;
  languageStyle: LanguageStyle;
}

export interface PracticeQuestion {
  question: string;
  type: QuestionType;
  difficulty: Difficulty;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
}

export interface TopicMastery {
  topic: string;
  subject: Subject;
  studentClass: StudentClass;
  strength: TopicStrength;
  doubtsAsked: number;
  practiceCorrect: number;
  practiceWrong: number;
  challengesSolved: number;
  lastStudiedAt: string;
  confidenceScore: number;
}

export interface DailyChallenge {
  id: string;
  date: string;
  topic: string;
  question: string;
  type: QuestionType;
  difficulty: Difficulty;
  options?: string[];
  completed: boolean;
  correct?: boolean;
  explanation?: string;
}

export interface StudySession {
  date: string;
  conceptsStudied: number;
  practiceAttempts: number;
  correctAnswers: number;
  wrongAnswers: number;
}
