
export enum Language {
  Darija = 'Moroccan Darija',
  English = 'English',
  French = 'French'
}

export enum AppMode {
  Translator = 'translator',
  Grammar = 'grammar',
  Editor = 'editor',
  Idioms = 'idioms',
  IELTS_Task1 = 'ielts_task_1',
  IELTS_Task2 = 'ielts_task_2',
  IELTS_Guide = 'ielts_guide',
  IELTS_Reading = 'ielts_reading',
  WordExplorer = 'word_explorer',
  PhrasalVerbs = 'phrasal_verbs',
  IELTS_Vocabulary = 'ielts_vocabulary',
  Reading_Studio = 'reading_studio',
  Practice = 'practice',
  ImageDesc = 'image_description',
  FormalVocab = 'formal_vocab',
  Slang = 'slang',
  TopicPractice = 'topic_practice',
  Chat = 'chat',
  Expressions = 'expressions'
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
  meaningDarijaArabic: string;
  meaningDarijaLatin: string;
  equivalentArabic: string; // The translation/equivalent in Darija (Arabic script)
  equivalentLatin: string; // The translation/equivalent in Darija (Latin script)
  example: string; // The example usage in English
  exampleDarijaArabic?: string; // Example translation in Moroccan Darija (Arabic script)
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
  meaningDarijaArabic: string;
  meaningDarijaLatin: string;
  example: string;
  exampleDarijaArabic?: string;
}

export interface PhrasalVerbDetail {
  verb: string;
  level: string; // CEFR
  meaningEnglish: string;
  meaningDarijaArabic: string;
  meaningDarijaLatin: string;
  example: string;
  exampleDarijaArabic?: string;
}

export interface WordDetailsResponse {
  mainWord: {
    word: string;
    translationArabic: string; // Arabic/Darija translation
    translationLatin: string; // Latin/Darija translation
    cefr: string; // A1, A2, B1, B2, C1, C2
    definition: string;
    example: string;
    exampleDarijaArabic?: string;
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
    translationArabic: string; // Darija translation (Arabic script)
    translationLatin: string; // Darija translation (Latin script)
    meaning: string;
    example: string;
    exampleDarijaArabic?: string;
    cefr: string;
  }[];
}

// 8. IELTS Guide Response (Replaces Grammar Lesson)
export interface IELTSGuideItem {
  term: string;
  definition: string;
  example: string;
  exampleDarijaArabic?: string;
  translationArabic: string; // Moroccan Darija (Arabic script)
  translationLatin: string; // Moroccan Darija (Latin script)
}

export interface IELTSGuideCategory {
  title: string;
  items: IELTSGuideItem[];
}

export interface IELTSGuideResponse {
  taskType: string;
  introduction: string;
  categories: IELTSGuideCategory[];
}

// 9. Quiz Question
export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface QuizVocabularyItem {
  term: string;
  definition: string;
  example: string;
  translationArabic: string; // Moroccan Darija (Arabic script)
  translationLatin: string; // Moroccan Darija (Latin script / Arabizi)
}

export interface QuizResponse {
  questions: QuizQuestion[];
  vocabularyList?: QuizVocabularyItem[];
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

// 11. Study List Item (New Feature)
export interface StudyListItem {
  term: string;
  definition: string;
  example: string;
  exampleDarijaArabic?: string;
  translationArabic: string; // Moroccan Darija (Arabic script)
  translationLatin: string; // Moroccan Darija (Latin script / Arabizi)
  level: string; // CEFR Level (e.g., A1, B2)
}

// 12. Image Quiz Item (Updated)
export interface ImageQuizItem {
  word: string;          // The correct answer (e.g., "Running", "Apple", "Crowded")
  options: string[];     // 4 options
  correctAnswer: string; 
  imagePrompt: string;   // Description for the AI image generator
}

// 13. IELTS Vocabulary Response
export interface IELTSVocabItem {
  word: string;
  type: string; // e.g., "Verb", "Idiom", "Collocation"
  definition: string;
  translationArabic: string; // Darija (Arabic script)
  translationLatin: string; // Darija (Latin script)
  example: string; // Band 9 example sentence
  exampleDarijaArabic?: string;
  bandNote: string; // Explanation of why this is high-band
}

export interface IELTSVocabResponse {
  topic: string;
  module: 'Speaking' | 'Writing';
  items: IELTSVocabItem[];
}

// 14. Reading Studio Response
export interface ReadingVocabularyItem {
  word: string;
  definition: string;
  translationArabic: string; // Moroccan Darija (Arabic script)
  translationLatin: string; // Moroccan Darija (Latin script / Arabizi)
  context: string; // Usage example
  exampleDarijaArabic?: string;
}

export interface ReadingStudioResponse {
  title: string;
  content: string; // Formatted text
  type: string;
  level: string;
  vocabulary: ReadingVocabularyItem[];
}

// 15. Image Description Response
export interface ImageDescriptionResponse {
  feedback: {
    corrections: string[];
    score: string; // e.g. "6.5/10"
    comment: string;
  };
  b2: {
    description: string;
    keywords: string[];
  };
  c1: {
    description: string;
    keywords: string[];
  };
  vocabulary: {
    word: string;
    level: string;
    definition: string;
    translationArabic: string; // Specifically Darija (Arabic script)
    translationLatin: string; // Specifically Darija (Latin script)
    example?: string;
    exampleDarijaArabic?: string;
  }[];
}

// 16. Formal Vocabulary Response
export interface FormalAlternative {
  word: string;
  definition: string;
  context: string; // e.g., "Business", "Academic", "Legal"
  example: string;
  exampleDarijaArabic?: string;
  translationArabic: string; // Darija (Arabic script)
  translationLatin: string; // Darija (Latin script)
}

export interface FormalVocabResponse {
  input: string;
  alternatives: FormalAlternative[];
}

// 17. Slang Response
export interface SlangAlternative {
  term: string;
  meaning: string;
  region: string; // e.g., "US", "UK", "Gen Z"
  example: string;
  exampleDarijaArabic?: string;
  translationArabic: string; // Darija (Arabic script)
  translationLatin: string; // Darija (Latin script)
}

export interface SlangResponse {
  input: string;
  alternatives: SlangAlternative[];
}

export interface IELTSTask1PromptResponse {
  description: string;
  imageUrl: string;
}

export interface TopicPracticeResponse {
  topic: string;
  feedback: string;
  score: string;
  correctedParagraph: string;
  advancedBand8Version: string;
  advancedWords: {
    word: string;
    meaning: string;
    translationArabic: string; // Moroccan Darija (Arabic script)
    translationLatin: string; // Moroccan Darija (Latin script)
    example: string;
  }[];
  suggestions: {
    original: string;
    improved: string;
    reason: string;
  }[];
}

export interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
  correction?: string; // The correction of the user's phrase
  translation?: string; // Translation of the AI's reply
}

export interface AudioState {
  isPlaying: boolean;
  isLoading: boolean;
}

export interface ExpressionsResponse {
  topic: string;
  expressions: {
    expression: string;
    popularity: 'Popular' | 'Less Popular';
    level: 'Intermediate' | 'Advanced';
    meaningFrench: string;
    translationDarijaArabic: string;
    exampleFrench: string;
    exampleDarijaArabic: string;
  }[];
}