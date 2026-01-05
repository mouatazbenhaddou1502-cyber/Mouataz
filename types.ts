
export enum Language {
  Darija = 'Moroccan Darija',
  English = 'English'
}

export enum AppMode {
  Translator = 'translator',
  Grammar = 'grammar',
  Editor = 'editor',
  Idioms = 'idioms',
  IELTS_Task1 = 'ielts_task_1',
  IELTS_Task2 = 'ielts_task_2',
  GrammarGuide = 'grammar_guide',
  IELTS_Reading = 'ielts_reading',
  WordExplorer = 'word_explorer',
  PhrasalVerbs = 'phrasal_verbs',
  Practice = 'practice'
}

export enum Complexity {
  Standard = 'Standard',
  Advanced = 'Advanced'
}

export enum QuizDifficulty {
  Basic = 'Basic',
  Intermediate = 'Intermediate',
  Advanced = 'Advanced'
}

// 1. Translator Response
export interface TranslationResponse {
  translatedText: string;
  transliteration?: string; // For Darija
}

// 2. Grammar Response
export interface GrammarResponse {
  correctedText: string;
  explanations: string[];
}

// 3. Editor/Improver Response
export interface ImprovementItem {
  original: string;
  improved: string;
  meaningEnglish: string;
  meaningArabic: string;
}

export interface EditorResponse {
  polishedText: string; // Contains HTML tags for highlighting
  improvements: ImprovementItem[];
}

// 4. Idioms Response
export interface IdiomResponse {
  meaningEnglish: string;
  meaningDarija: string;
  equivalent: string; // The translation/equivalent in Darija
  example: string; // The example usage in English
}

// 5. IELTS Response
export interface IELTSResponse {
  overallBand: number;
  breakdown: {
    // Task 1 uses Task Achievement, Task 2 uses Task Response
    taskAchievement?: { score: number; comment: string };
    taskResponse?: { score: number; comment: string };
    
    coherenceCohesion: { score: number; comment: string };
    lexicalResource: { score: number; comment: string };
    grammaticalRange: { score: number; comment: string };
  };
  generalFeedback: string;
  band8Example: string;
}

// 6. Word Explorer Response
export interface WordDetailItem {
  word: string;
  level: string; // CEFR
  meaningEnglish: string;
  meaningDarija: string;
  example: string;
}

export interface PhrasalVerbDetail {
  verb: string;
  level: string; // CEFR
  meaningEnglish: string;
  meaningDarija: string;
  example: string;
}

export interface WordDetailsResponse {
  mainWord: {
    word: string;
    translation: string; // Arabic/Darija translation
    cefr: string; // A1, A2, B1, B2, C1, C2
    definition: string;
    example: string;
  };
  basicSynonyms: WordDetailItem[];
  advancedSynonyms: WordDetailItem[];
  antonyms: WordDetailItem[];
  commonPhrasalVerbs: PhrasalVerbDetail[];
}

// 7. Phrasal Verbs Lookup Response
export interface PhrasalVerbLookupResponse {
  base: string; // The verb being analyzed (e.g. "Take")
  list: {
    verb: string; // e.g. "Take off"
    translation: string; // Darija translation
    meaning: string;
    example: string;
    cefr: string;
  }[];
}

// 8. Grammar Lesson Response
export interface GrammarLessonResponse {
  title: string;
  level: string;
  introduction: string;
  rules: {
    rule: string;
    example: string;
  }[];
  commonMistakes: {
    mistake: string;
    correction: string;
    explanation: string;
  }[];
  practiceTip: string;
}

// 9. Quiz Question
export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface QuizResponse {
  questions: QuizQuestion[];
}

// 10. IELTS Reading Test Response
export interface IELTSReadingQuestion {
  id: number;
  type: string; // e.g., 'Multiple Choice', 'True/False/Not Given'
  questionText: string;
  instruction?: string; // e.g., "Write NO MORE THAN TWO WORDS"
  options?: string[]; // For Multiple Choice
  correctAnswer: string;
  explanation: string;
}

export interface IELTSSection {
  sectionNumber: number;
  title: string;
  passage: string;
  questions: IELTSReadingQuestion[];
}

export interface IELTSReadingTestResponse {
  id: string;
  sections: IELTSSection[];
}

export interface AudioState {
  isPlaying: boolean;
  isLoading: boolean;
}