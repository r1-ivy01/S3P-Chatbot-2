import { LanguageStyle } from '@/types/s3p';

// Detect language style from text
export function detectLanguageStyle(text: string): LanguageStyle {
  const hindiChars = /[\u0900-\u097F]/;
  const tamilChars = /[\u0B80-\u0BFF]/;
  
  // Check for Tamil script or Tamil-English mix patterns
  if (tamilChars.test(text)) return 'tanglish';
  
  // Tanglish patterns (Tamil words in English script)
  const tanglishWords = /\b(enna|sollu|podu|pannunga|theriyala|konjam|romba|nalla|epdi|ethu|oru|enna|aana|ippo|approm|seri|illa|thaan|panna|vaanga|ponga|da|di|pa|ma|bro|na|la|ah)\b/i;
  if (tanglishWords.test(text)) return 'tanglish';
  
  // Check for Hindi script  
  if (hindiChars.test(text)) return 'hinglish';
  
  // Hinglish patterns (Hindi words in English script)
  const hinglishWords = /\b(kya|hai|kaise|samjhao|batao|mujhe|yeh|woh|kuch|nahi|bhi|aur|par|toh|matlab|kyun|kab|kaun|kahan|accha|theek|haan|naa|dekho|suno|bata|kar|hoga|tha|ki|ka|ke|ko|se|mein|pe|wala|chahiye|karo|raha|rahi|rahe)\b/i;
  if (hinglishWords.test(text)) return 'hinglish';
  
  return 'simple-english';
}

// Format formula for display - convert raw LaTeX-like syntax to cleaner text
export function cleanFormulaText(text: string): string {
  let cleaned = text;
  // Remove \text{} wrappers
  cleaned = cleaned.replace(/\\text\{([^}]+)\}/g, '$1');
  // Convert \rightarrow to →
  cleaned = cleaned.replace(/\\rightarrow/g, '→');
  cleaned = cleaned.replace(/\\leftarrow/g, '←');
  cleaned = cleaned.replace(/\\leftrightarrow/g, '⇌');
  // Convert superscripts
  cleaned = cleaned.replace(/\^{([^}]+)}/g, (_, p) => toSuperscript(p));
  cleaned = cleaned.replace(/\^(\d)/g, (_, p) => toSuperscript(p));
  // Convert subscripts
  cleaned = cleaned.replace(/_{([^}]+)}/g, (_, p) => toSubscript(p));
  cleaned = cleaned.replace(/_(\d)/g, (_, p) => toSubscript(p));
  // Remove remaining LaTeX artifacts
  cleaned = cleaned.replace(/\\\[|\\\]|\\\(|\\\)/g, '');
  cleaned = cleaned.replace(/\$/g, '');
  return cleaned.trim();
}

const superscriptMap: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', 'n': 'ⁿ',
};

const subscriptMap: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋',
};

function toSuperscript(s: string): string {
  return s.split('').map(c => superscriptMap[c] || c).join('');
}

function toSubscript(s: string): string {
  return s.split('').map(c => subscriptMap[c] || c).join('');
}

// Speak text using browser speech synthesis
export function speakText(text: string, onEnd?: () => void) {
  window.speechSynthesis.cancel();
  // Clean markdown/formula artifacts for speech
  let speakable = text
    .replace(/[#*`_~\[\](){}]/g, '')
    .replace(/\$[^$]+\$/g, 'formula')
    .replace(/→/g, 'gives')
    .replace(/⇌/g, 'is in equilibrium with');
  
  const utterance = new SpeechSynthesisUtterance(speakable);
  utterance.rate = 0.9;
  utterance.pitch = 1;
  if (onEnd) utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  window.speechSynthesis.cancel();
}
