import React, { useState, useCallback, useEffect, useRef } from 'react';
import html2pdf from 'html2pdf.js';
import { Header } from './components/Header';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { ResultCard } from './components/ResultCard';
import { HighlightableText } from './components/HighlightableText';
import { Language, TranslationResponse, GrammarResponse, EditorResponse, IdiomResponse, IELTSResponse, WordDetailsResponse, PhrasalVerbLookupResponse, AppMode, Complexity, QuizDifficulty, QuizQuestion, IELTSReadingTestResponse, IELTSSection, QuizResponse, StudyListItem, IELTSGuideResponse, ImageQuizItem, IELTSVocabResponse, ReadingStudioResponse, ImageDescriptionResponse, FormalVocabResponse, SlangResponse, TopicPracticeResponse, ChatMessage, ExpressionsResponse } from './types';
import { translateText, checkGrammar, improveWriting, explainIdiom, evaluateIELTSTask1, evaluateIELTSTask2, exploreWord, lookupPhrasalVerbs, playTextToSpeech, generateQuiz, generateIELTSGuide, generateIELTSReadingTest, generateStudyList, generateImageQuizData, generateImage, generateIELTSVocabulary, generateReadingMaterial, generateImageDescription, generateRandomScene, generateFormalAlternatives, generateSlangAlternatives, generateIELTSTask1Prompt, generateIELTSTask2Prompt, generateWritingTopic, evaluateWritingPractice, chatLearnLanguage, generateExpressions } from './services/geminiService';

const GRAMMAR_TOPICS = [
  "Verb Tenses (All)",
  "Present Simple vs Continuous",
  "Past Simple vs Continuous",
  "Present Perfect",
  "Future Forms",
  "Conditionals (0, 1, 2, 3)",
  "Specific Prepositions (In, On, At)",
  "Prepositions of Place & Movement",
  "Passive Voice",
  "Reported Speech",
  "Modals (Must, Should, Can)",
  "Articles (A/An/The)",
  "Adjectives vs Adverbs",
  "Comparatives & Superlatives",
  "Gerunds & Infinitives",
  "Countable vs Uncountable Nouns",
  "Pronouns & Possessives",
  "Relative Clauses",
  "Conjunctions & Linking Words",
  "Common Spelling Mistakes",
  "Idioms & Expressions",
  "Phrasal Verbs",
  "Synonyms & Antonyms",
  "Basic vs Advanced Vocabulary",
  "Basic Expressions vs Native Speaker Expressions",
  "Formal vs Informal Language",
  "American vs British English"
];

const FRENCH_QUIZ_TOPICS = [
  "Le Présent de l'Indicatif",
  "Passé Composé vs Imparfait",
  "Le Futur (Simple et Proche)",
  "Le Conditionnel",
  "Le Subjonctif",
  "Les Pronoms Relatifs (qui, que, dont, où)",
  "Les Pronoms Personnels (COD/COI)",
  "Les Prépositions",
  "Les Articles (Définis, Indéfinis, Partitifs)",
  "L'Accord du Participe Passé",
  "Vocabulaire: La Vie Quotidienne",
  "Vocabulaire: Le Travail et les Études",
  "Synonymes et Antonymes",
  "Expressions Idiomatiques Françaises",
  "Anglicismes à Éviter",
  "Vocabulaire Basique vs Avancé",
  "Langage Formel vs Informel",
  "Expressions Basiques vs Locuteurs Natifs",
  "Fautes d'Orthographe Courantes"
];

const IELTS_VOCAB_TOPICS = [
  "Common Word Upgrades (Band 7+ Synonyms)",
  "Environment & Climate Change",
  "Education & Schooling",
  "Technology & AI",
  "Health & Medicine",
  "Work & Careers",
  "Travel & Tourism",
  "Crime & Punishment",
  "Government & Politics",
  "Media & Advertising",
  "Culture & Society",
  "Globalization",
  "Family & Relationships"
];

const READING_TYPES = [
  "Academic Article (IELTS Style)",
  "Blog Post",
  "Everyday Conversation",
  "Conversation professionnelle",
  "Conversation informal",
  "News Report",
  "Short Story",
  "Opinion Piece",
  "Case Study",
  "Guide",
  "Learning"
];

const App: React.FC = () => {
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
             (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  // App State
  const [mode, setMode] = useState<AppMode>(AppMode.Translator);
  const [sourceLang, setSourceLang] = useState<Language>(Language.Darija);
  const [targetLang, setTargetLang] = useState<Language>(Language.French);
  const [complexity, setComplexity] = useState<Complexity>(Complexity.Standard);
  
  const [inputText, setInputText] = useState('');
  const [ieltsPrompt, setIeltsPrompt] = useState(''); 
  const [ieltsTask1Description, setIeltsTask1Description] = useState<string>('');
  const [ieltsImage, setIeltsImage] = useState<{ data: string, mimeType: string, url?: string } | null>(null);
  
  const [writingTopic, setWritingTopic] = useState<string>('');
  const [writingPracticeResult, setWritingPracticeResult] = useState<TopicPracticeResponse | null>(null);

  // Chat State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode === AppMode.Chat) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isChatLoading, mode]);

  const [loading, setLoading] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Results State
  const [transResult, setTransResult] = useState<TranslationResponse | null>(null);
  const [grammarResult, setGrammarResult] = useState<GrammarResponse | null>(null);
  const [editorResult, setEditorResult] = useState<EditorResponse | null>(null);
  const [idiomResult, setIdiomResult] = useState<IdiomResponse | null>(null);
  const [ieltsResult, setIeltsResult] = useState<IELTSResponse | null>(null);
  const [wordResult, setWordResult] = useState<WordDetailsResponse | null>(null);
  const [phrasalVerbResult, setPhrasalVerbResult] = useState<PhrasalVerbLookupResponse | null>(null);
  const [studyListResult, setStudyListResult] = useState<StudyListItem[] | null>(null);
  const [expressionsResult, setExpressionsResult] = useState<ExpressionsResponse | null>(null);
  const [expressionsTopic, setExpressionsTopic] = useState<string>('');
  const [expressionsType, setExpressionsType] = useState<string>('expressions');
  
  // New Results State
  const [formalVocabResult, setFormalVocabResult] = useState<FormalVocabResponse | null>(null);
  const [slangResult, setSlangResult] = useState<SlangResponse | null>(null);

  // IELTS Guide State
  const [ieltsGuideTask, setIeltsGuideTask] = useState<'Task 1' | 'Task 2'>('Task 1');
  const [ieltsGuideResult, setIeltsGuideResult] = useState<IELTSGuideResponse | null>(null);

  // IELTS Vocabulary State
  const [ieltsVocabTopic, setIeltsVocabTopic] = useState<string>(IELTS_VOCAB_TOPICS[0]);
  const [ieltsVocabModule, setIeltsVocabModule] = useState<'Speaking' | 'Writing'>('Speaking');
  const [ieltsVocabResult, setIeltsVocabResult] = useState<IELTSVocabResponse | null>(null);

  // Reading Studio State
  const [readingType, setReadingType] = useState<string>(READING_TYPES[0]);
  const [readingLevel, setReadingLevel] = useState<'A1-A2' | 'B1' | 'B2' | 'C1'>('B2');
  const [readingTopic, setReadingTopic] = useState<string>('');
  const [readingLanguage, setReadingLanguage] = useState<'English' | 'French'>('English');
  const [readingResult, setReadingResult] = useState<ReadingStudioResponse | null>(null);
  const readingContentRef = useRef<HTMLDivElement>(null);

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const handleDownloadPDF = async () => {
    if (!readingContentRef.current || !readingResult) return;
    
    setIsGeneratingPDF(true);
    setTimeout(() => {
      const element = readingContentRef.current;
      const opt = {
        margin:       [0.4, 0.4, 0.4, 0.4] as [number, number, number, number],
        filename:     `${readingResult.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`,
        image:        { type: 'jpeg' as const, quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'in' as const, format: 'letter', orientation: 'portrait' as const }
      };
      // We know html2pdf returns a promise if using .save() natively, or we can use .from(element).save().then()
      if (element) {
        html2pdf().set(opt).from(element).save().then(() => {
           setIsGeneratingPDF(false);
        }).catch((err: any) => {
           console.error("PDF generation failed:", err);
           setIsGeneratingPDF(false);
        });
      } else {
        setIsGeneratingPDF(false);
      }
    }, 400); // 400ms delay to allow scrollbars to be removed for the print layout
  };

  // Image Description State
  const [descImage, setDescImage] = useState<string | null>(null);
  const [descImageMime, setDescImageMime] = useState<string>('image/png');
  const [userImageDescription, setUserImageDescription] = useState<string>('');
  const [imageDescResult, setImageDescResult] = useState<ImageDescriptionResponse | null>(null);

  // Practice & Quiz State
  const [quizLanguage, setQuizLanguage] = useState<'English' | 'French'>('English');
  const [quizType, setQuizType] = useState<'text' | 'image'>('text');
  const [quizTopic, setQuizTopic] = useState<string>(GRAMMAR_TOPICS[0]);
  const [quizDifficulty, setQuizDifficulty] = useState<QuizDifficulty>(QuizDifficulty.Basic);
  
  // Text Quiz State
  const [quizData, setQuizData] = useState<QuizResponse | null>(null);
  
  // Image Quiz State
  const [imageQuizItems, setImageQuizItems] = useState<ImageQuizItem[]>([]);
  const [currentImageQuizIndex, setCurrentImageQuizIndex] = useState(0);
  const [currentQuizImageUrl, setCurrentQuizImageUrl] = useState<string | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [imageQuizAnswer, setImageQuizAnswer] = useState<string | null>(null); // For single question logic
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Vocabulary Difficulty State
  const [vocabDifficulty, setVocabDifficulty] = useState<QuizDifficulty>(QuizDifficulty.Intermediate);

  // IELTS Reading Test State
  const [readingTest, setReadingTest] = useState<IELTSReadingTestResponse | null>(null);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0); 
  const [readingUserAnswers, setReadingUserAnswers] = useState<Record<number, string>>({});
  const [readingTestSubmitted, setReadingTestSubmitted] = useState(false);

  // Helper to determine modes
  const isWritingMode = (m: AppMode) => [
    AppMode.Grammar, 
    AppMode.Editor, 
    AppMode.IELTS_Task1, 
    AppMode.IELTS_Task2, 
    AppMode.IELTS_Guide,
    AppMode.TopicPractice
  ].includes(m);
  
  const isVocabMode = (m: AppMode) => [
    AppMode.WordExplorer, 
    AppMode.Idioms, 
    AppMode.PhrasalVerbs,
    AppMode.IELTS_Vocabulary,
    AppMode.ImageDesc,
    AppMode.FormalVocab,
    AppMode.Slang,
    AppMode.Expressions
  ].includes(m);

  const calculateReadingScore = () => {
     if (!readingTest) return 0;
     let score = 0;
     readingTest.sections.forEach(sec => {
        sec.questions.forEach(q => {
           const userAns = readingUserAnswers[q.id];
           if (userAns) {
              // Simple check: Exact match for options, case-insensitive trimmed match for text
              if (q.options && q.options.length > 0) {
                 if (userAns === q.correctAnswer) score++;
              } else {
                 if (userAns.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim()) score++;
              }
           }
        });
     });
     return score;
  };

  const handleSwapLanguages = useCallback(() => {
    setSourceLang((prev) => (prev === Language.English ? Language.Darija : Language.English));
    setTargetLang((prev) => (prev === Language.Darija ? Language.English : Language.Darija));
    setTransResult(null);
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        setIeltsImage({ data: base64Data, mimeType: file.type });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDescImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // setDescImage needs full Data URL for <img> src, but we also extract base64 for API
        setDescImage(base64String);
        const mime = file.type;
        setDescImageMime(mime);
        setImageDescResult(null);
        setUserImageDescription('');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateRandomScene = async () => {
    setLoading(true);
    setError(null);
    setDescImage(null);
    setImageDescResult(null);
    setUserImageDescription('');
    try {
      const imageUrl = await generateRandomScene();
      
      // Preload image
      await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => reject(new Error("Failed to load generated scene image"));
        img.src = imageUrl;
      });

      setDescImage(imageUrl);
      setDescImageMime('image/jpeg'); // Pollinations returns jpeg
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate image.");
    } finally {
      setLoading(false);
    }
  };

  const handleDescribeImage = async () => {
    if (!descImage) return;
    setLoading(true);
    setError(null);
    try {
      let base64Data = '';
      let mime = descImageMime;

      if (descImage.startsWith('http')) {
        const response = await fetch(descImage);
        const blob = await response.blob();
        mime = blob.type;
        base64Data = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
             const result = reader.result as string;
             resolve(result.split(',')[1]);
          };
          reader.readAsDataURL(blob);
        });
      } else {
        base64Data = descImage.split(',')[1];
      }
      
      const res = await generateImageDescription(base64Data, mime, userImageDescription);
      setImageDescResult(res);
    } catch (err: any) {
      console.error(err);
      setError("Failed to describe image.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTask1 = async () => {
    setLoading(true);
    setError(null);
    setIeltsTask1Description('');
    setIeltsImage(null);
    setIeltsResult(null);
    try {
      const res = await generateIELTSTask1Prompt();
      setIeltsTask1Description(res.description);
      
      // Fetch the generated image and convert to base64
      const response = await fetch(res.imageUrl);
      const blob = await response.blob();
      const mime = blob.type;
      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
           const result = reader.result as string;
           resolve(result.split(',')[1] || "");
        };
        reader.readAsDataURL(blob);
      });
      
      setIeltsImage({ data: base64Data, mimeType: mime || 'image/jpeg', url: res.imageUrl });
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate Task 1 prompt.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTask2 = async () => {
    setLoading(true);
    setError(null);
    setIeltsPrompt('');
    setIeltsResult(null);
    try {
      const prompt = await generateIELTSTask2Prompt();
      setIeltsPrompt(prompt);
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate Task 2 prompt.");
    } finally {
      setLoading(false);
    }
  };

  const clearResults = () => {
    setTransResult(null);
    setGrammarResult(null);
    setEditorResult(null);
    setIdiomResult(null);
    setIeltsResult(null);
    setWordResult(null);
    setPhrasalVerbResult(null);
    setStudyListResult(null);
    setIeltsVocabResult(null);
    setReadingResult(null);
    setImageDescResult(null);
    setFormalVocabResult(null);
    setSlangResult(null);
    setExpressionsResult(null);
    setWritingPracticeResult(null);
    setError(null);
  };

  const handleGenerateWritingTopic = async () => {
    setLoading(true);
    setError(null);
    setWritingTopic('');
    setWritingPracticeResult(null);
    try {
      const topic = await generateWritingTopic();
      setWritingTopic(topic);
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate topic.");
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluateWritingPractice = async () => {
    if (!writingTopic || !inputText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await evaluateWritingPractice(writingTopic, inputText);
      setWritingPracticeResult(res);
    } catch (err: any) {
      console.error(err);
      setError("Failed to evaluate writing.");
    } finally {
      setLoading(false);
    }
  };

  const handleChatSubmit = async () => {
    if (!inputText.trim()) return;

    const userMessage: ChatMessage = { role: 'user', content: inputText };
    const updatedHistory = [...chatHistory, userMessage];
    
    setChatHistory(updatedHistory);
    setInputText('');
    setIsChatLoading(true);
    setError(null);

    try {
      // Map to history format required by chatLearnLanguage
      const apiHistory = chatHistory.map(h => ({ role: h.role, content: h.content }));
      
      const response = await chatLearnLanguage(apiHistory, inputText, targetLang, sourceLang);
      
      const newHistory = [...updatedHistory];
      newHistory[newHistory.length - 1] = {
        ...newHistory[newHistory.length - 1],
        correction: response.correction
      };

      const aiMessage: ChatMessage = { 
        role: 'ai', 
        content: response.reply,
        translation: response.translation,
      };
      
      setChatHistory([...newHistory, aiMessage]);
    } catch (err: any) {
      setError(err?.message || "Failed to get AI response. Please try again.");
      console.error(err);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleGenerateExpressions = async () => {
    setLoading(true);
    setError(null);
    clearResults();
    try {
      const res = await generateExpressions(expressionsTopic, expressionsType);
      setExpressionsResult(res);
    } catch (err: any) {
      setError(err?.message || "Failed to generate expressions.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = useCallback(async () => {
    if (!inputText.trim() && mode !== AppMode.IELTS_Task1 && mode !== AppMode.IELTS_Guide && mode !== AppMode.IELTS_Reading && mode !== AppMode.Practice && mode !== AppMode.IELTS_Vocabulary && mode !== AppMode.Reading_Studio && mode !== AppMode.ImageDesc && mode !== AppMode.Expressions) return;
    if (mode === AppMode.IELTS_Task1 && (!inputText.trim() || !ieltsImage)) {
      setError("Please provide both the report text and the chart/graph image.");
      return;
    }
    
    setLoading(true);
    clearResults();
    
    try {
      if (mode === AppMode.Translator) {
        const res = await translateText(inputText, sourceLang, targetLang, complexity);
        setTransResult(res);
      } else if (mode === AppMode.Grammar) {
        const res = await checkGrammar(inputText);
        setGrammarResult(res);
      } else if (mode === AppMode.Editor) {
        const res = await improveWriting(inputText);
        setEditorResult(res);
      } else if (mode === AppMode.Idioms) {
        const res = await explainIdiom(inputText, Language.Darija);
        setIdiomResult(res);
      } else if (mode === AppMode.IELTS_Task2) {
        if (!ieltsPrompt.trim()) {
           setError("Please enter the essay prompt or topic.");
           setLoading(false);
           return;
        }
        const res = await evaluateIELTSTask2(ieltsPrompt, inputText);
        setIeltsResult(res);
      } else if (mode === AppMode.IELTS_Task1) {
        const res = await evaluateIELTSTask1(ieltsImage!, inputText);
        setIeltsResult(res);
      } else if (mode === AppMode.TopicPractice) {
        if (!writingTopic) {
          setError("Please generate a topic first.");
          setLoading(false);
          return;
        }
        const res = await evaluateWritingPractice(writingTopic, inputText);
        setWritingPracticeResult(res);
      } else if (mode === AppMode.WordExplorer) {
         const res = await exploreWord(inputText, Language.English);
         setWordResult(res);
      } else if (mode === AppMode.PhrasalVerbs) {
         const res = await lookupPhrasalVerbs(inputText);
         setPhrasalVerbResult(res);
      } else if (mode === AppMode.FormalVocab) {
         const res = await generateFormalAlternatives(inputText);
         setFormalVocabResult(res);
      } else if (mode === AppMode.Slang) {
         const res = await generateSlangAlternatives(inputText);
         setSlangResult(res);
      }
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [inputText, ieltsPrompt, ieltsImage, sourceLang, targetLang, mode, complexity]);

  const handleGenerateStudyList = async () => {
    setLoading(true);
    setError(null);
    clearResults();

    try {
       let type: 'words' | 'idioms' | 'phrasal_verbs' = 'words';
       if (mode === AppMode.Idioms) type = 'idioms';
       if (mode === AppMode.PhrasalVerbs) type = 'phrasal_verbs';

       const res = await generateStudyList(type, vocabDifficulty);
       setStudyListResult(res);
    } catch (err: any) {
       console.error(err);
       setError("Failed to generate list. Please try again.");
    } finally {
       setLoading(false);
    }
  };

  const handleGenerateIELTSVocabulary = async () => {
    setLoading(true);
    setError(null);
    setIeltsVocabResult(null);

    try {
       const res = await generateIELTSVocabulary(ieltsVocabTopic, ieltsVocabModule);
       setIeltsVocabResult(res);
    } catch (err: any) {
       console.error(err);
       setError("Failed to generate IELTS vocabulary. Please try again.");
    } finally {
       setLoading(false);
    }
  };

  const handleGenerateReadingMaterial = async () => {
    setLoading(true);
    setError(null);
    setReadingResult(null);

    try {
       const res = await generateReadingMaterial(readingType, readingLevel, readingTopic, readingLanguage);
       setReadingResult(res);
    } catch (err: any) {
       console.error(err);
       if (err.message?.includes('503') || err.message?.includes('high demand')) {
         setError("The AI is currently under high demand. Please try again in a few moments.");
       } else {
         setError("Failed to generate reading material. Please check your connection or try again.");
       }
    } finally {
       setLoading(false);
    }
  };

  const handleGenerateIELTSGuide = async () => {
    setLoading(true);
    setError(null);
    setIeltsGuideResult(null);

    try {
       const res = await generateIELTSGuide(ieltsGuideTask);
       setIeltsGuideResult(res);
    } catch (err: any) {
       console.error(err);
       setError("Failed to generate guide. Please try again.");
    } finally {
       setLoading(false);
    }
  };

  const loadQuizImage = async (prompt: string) => {
    setIsImageLoading(true);
    setCurrentQuizImageUrl(null);
    try {
      const url = await generateImage(prompt);
      
      // Preload image with retry to handle flaky external image APIs
      await new Promise((resolve, reject) => {
        const img = new Image();
        let retries = 2;
        img.onload = () => resolve(true);
        img.onerror = () => {
          if (retries > 0) {
            retries--;
            // Append a timestamp to bypass cache and try again
            img.src = url + "&retry=" + Date.now();
          } else {
            reject(new Error("Failed to load image from URL"));
          }
        };
        img.src = url;
      });

      setCurrentQuizImageUrl(url);
    } catch (err) {
      console.error(err);
      setError("Failed to load image. Moving to text fallback.");
    } finally {
      setIsImageLoading(false);
    }
  };

  const handleStartQuiz = async () => {
    setLoading(true);
    setError(null);
    setQuizData(null);
    setImageQuizItems([]);
    setCurrentImageQuizIndex(0);
    setCurrentQuizImageUrl(null);
    setQuizAnswers({});
    setImageQuizAnswer(null);
    setQuizSubmitted(false);

    try {
       if (quizType === 'text') {
         const res = await generateQuiz(quizTopic, quizDifficulty, quizLanguage);
         setQuizData(res);
       } else {
         const items = await generateImageQuizData(quizDifficulty, quizLanguage);
         setImageQuizItems(items);
         // Load first image
         if (items.length > 0) {
           await loadQuizImage(items[0].imagePrompt);
         }
       }
    } catch (err: any) {
       console.error(err);
       setError("Failed to generate quiz. Please try again.");
    } finally {
       setLoading(false);
    }
  };

  const handleNextImageQuestion = async () => {
    if (currentImageQuizIndex < imageQuizItems.length - 1) {
      const nextIndex = currentImageQuizIndex + 1;
      setCurrentImageQuizIndex(nextIndex);
      setImageQuizAnswer(null); 
      // Load next image
      await loadQuizImage(imageQuizItems[nextIndex].imagePrompt);
    } else {
      setQuizSubmitted(true);
    }
  };

  const handleGenerateIELTSReadingTest = async () => {
    setLoading(true);
    setError(null);
    setReadingTest(null);
    setReadingTestSubmitted(false);
    setReadingUserAnswers({});
    setActiveSectionIndex(0);

    try {
      const result = await generateIELTSReadingTest();
      // Format passages
      const formattedSections = result.sections.map(section => {
        let paragraphs = (section.passage || '').split('||||');
        if (paragraphs.length <= 1) paragraphs = (section.passage || '').split(/\n\s*\n/);
        const formattedPassage = paragraphs
          .filter(p => p.trim().length > 0)
          .map(p => {
             const styledP = p.trim().replace(/^((Paragraph|Passage|Section) [A-Z0-9]+:)/i, '<span class="text-red-600 dark:text-red-400 font-extrabold text-xl block mb-3 border-b border-red-200 dark:border-red-900/50 pb-1">$1</span>');
             return `<div class="mb-10 text-justify font-serif text-gray-800 dark:text-gray-200 leading-8 bg-white dark:bg-gray-800/40 p-4 rounded-lg shadow-sm border border-gray-100 dark:border-gray-800">${styledP}</div>`;
          })
          .join('');
        return { ...section, passage: formattedPassage };
      });
      setReadingTest({ ...result, sections: formattedSections });
    } catch(err: any) {
      console.error(err);
      setError(err?.message || "Failed to generate mock test. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updatePassageContent = (newContent: string) => {
    if (!readingTest) return;
    const newSections = [...readingTest.sections];
    newSections[activeSectionIndex] = { ...newSections[activeSectionIndex], passage: newContent };
    setReadingTest({ ...readingTest, sections: newSections });
  };

  const updateQuestionText = (questionId: number, newContent: string) => {
    if (!readingTest) return;
    const newSections = [...readingTest.sections];
    const section = newSections[activeSectionIndex];
    const qIdx = section.questions.findIndex(q => q.id === questionId);
    if (qIdx !== -1) {
      section.questions[qIdx].questionText = newContent;
      newSections[activeSectionIndex] = section;
      setReadingTest({ ...readingTest, sections: newSections });
    }
  };

  const handlePlayAudio = useCallback(async (text: string) => {
    if (!text) return;
    setIsAudioLoading(true);
    try {
      const hasArabic = /[\u0600-\u06FF]/.test(text);
      const langToUse = hasArabic ? Language.Darija : Language.English;
      await playTextToSpeech(text, langToUse); 
    } catch (err) {
      console.error(err);
    } finally {
      setIsAudioLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === AppMode.TopicPractice && !writingTopic && !loading) {
      handleGenerateWritingTopic();
    }
  }, [mode]);

  const handleModeChange = (newMode: AppMode) => {
     setMode(newMode);
     setInputText('');
     setIeltsPrompt('');
     setIeltsTask1Description('');
     setIeltsImage(null);
     clearResults();
     setIeltsGuideResult(null);
     setReadingTest(null);
     setReadingTestSubmitted(false);
     setQuizData(null);
     setImageQuizItems([]);
     setIeltsVocabResult(null);
     setReadingResult(null);
     setDescImage(null);
     setImageDescResult(null);
     setUserImageDescription('');
     setFormalVocabResult(null);
     setSlangResult(null);
     setWritingTopic('');
     setWritingPracticeResult(null);
  };

  const MainTabButton = ({ isActive, onClick, label, icon }: { isActive: boolean, onClick: () => void, label: string, icon: React.ReactNode }) => (
    <button onClick={onClick} className={`px-4 md:px-6 md:flex-1 shrink-0 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 border-b-2 whitespace-nowrap ${isActive ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-900/20' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
      {icon}<span>{label}</span>
    </button>
  );

  const SubTabButton = ({ id, label }: { id: AppMode, label: string }) => (
     <button onClick={() => handleModeChange(id)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex-1 shrink-0 md:flex-none text-center whitespace-nowrap ${mode === id ? 'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 shadow-sm ring-1 ring-emerald-200 dark:ring-emerald-800' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800/50'}`}>
       {label}
     </button>
  );

  return (
    <div className="h-[100dvh] flex flex-col font-sans text-gray-800 dark:text-gray-200 relative overflow-hidden transition-colors duration-300">
      <div className="bg-blob w-[500px] h-[500px] bg-green-200 dark:bg-emerald-900 rounded-full -top-20 -right-20 animate-pulse hidden md:block"></div>
      <div className="bg-blob w-[400px] h-[400px] bg-blue-200 dark:bg-blue-900 rounded-full top-40 -left-20 animate-pulse delay-700 hidden md:block"></div>
      
      <div className="print:hidden">
        <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      </div>
      
      <main className="flex-1 flex flex-col w-full mx-auto px-2 md:px-6 pt-2 md:pt-4 max-w-[1600px] relative z-10 overflow-hidden print:pt-0 print:px-0">
        
        {/* Navigation Tabs */}
        <div className="print:hidden bg-white dark:bg-gray-900 rounded-t-2xl shadow-sm border border-b-0 border-gray-200 dark:border-gray-800 flex overflow-x-auto scrollbar-hide transition-colors shrink-0">
          <MainTabButton 
            isActive={mode === AppMode.Translator} onClick={() => handleModeChange(AppMode.Translator)} label="Translate" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.204 8.845l-4.387 2.245 4.387 2.245M21 21l-4.357-9.965-4.357 9.965M16.643 15.035h-3.286" /></svg>}
          />
          <MainTabButton 
            isActive={isWritingMode(mode)} onClick={() => handleModeChange(AppMode.Grammar)} label="Writing Studio" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>}
          />
          <MainTabButton 
            isActive={isVocabMode(mode)} onClick={() => handleModeChange(AppMode.WordExplorer)} label="Vocabulary Studio" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
          />
           <MainTabButton 
            isActive={mode === AppMode.Practice} onClick={() => handleModeChange(AppMode.Practice)} label="Practice & Quiz" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>}
          />
          <MainTabButton 
            isActive={mode === AppMode.Reading_Studio} onClick={() => handleModeChange(AppMode.Reading_Studio)} label="Reading Studio" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
          />
           <MainTabButton 
            isActive={mode === AppMode.IELTS_Reading} onClick={() => handleModeChange(AppMode.IELTS_Reading)} label="IELTS Reading" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
          />
          <MainTabButton 
            isActive={mode === AppMode.Chat} onClick={() => handleModeChange(AppMode.Chat)} label="Chat AI" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>}
          />
        </div>

        <div className={`bg-white dark:bg-gray-900 rounded-b-2xl shadow-xl border border-gray-100 dark:border-gray-800 flex-1 flex flex-col min-h-0 transition-colors ${mode === AppMode.Chat ? 'mb-0' : 'mb-2 md:mb-6'} ${mode === AppMode.Chat ? 'overflow-hidden p-0' : mode === AppMode.IELTS_Reading ? 'overflow-hidden p-0 sm:p-2 md:p-4' : 'overflow-y-auto scrollbar-hide p-4 md:p-6'}`}>
          
          {/* Sub-Navigations */}
          {isWritingMode(mode) && (
            <div className="flex gap-2 mb-6 p-1.5 bg-gray-100 dark:bg-gray-800 rounded-xl overflow-x-auto scrollbar-hide">
               <SubTabButton id={AppMode.Grammar} label="Grammar Check" />
               <SubTabButton id={AppMode.Editor} label="Smart Editor" />
               <SubTabButton id={AppMode.IELTS_Task1} label="IELTS Task 1" />
               <SubTabButton id={AppMode.IELTS_Task2} label="IELTS Task 2" />
               <SubTabButton id={AppMode.IELTS_Guide} label="IELTS Guide" />
               <SubTabButton id={AppMode.TopicPractice} label="Topic Practice" />
            </div>
          )}
           {isVocabMode(mode) && (
            <div className="flex gap-2 mb-6 p-1.5 bg-gray-100 dark:bg-gray-800 rounded-xl overflow-x-auto scrollbar-hide">
               <SubTabButton id={AppMode.WordExplorer} label="Word Explorer" />
               <SubTabButton id={AppMode.Idioms} label="Idioms & Phrases" />
               <SubTabButton id={AppMode.PhrasalVerbs} label="Phrasal Verbs" />
               <SubTabButton id={AppMode.IELTS_Vocabulary} label="IELTS Vocabulary" />
               <SubTabButton id={AppMode.ImageDesc} label="Image Description" />
               <SubTabButton id={AppMode.FormalVocab} label="Formal Vocabulary" />
               <SubTabButton id={AppMode.Slang} label="Slang & Informal" />
               <SubTabButton id={AppMode.Expressions} label="French Exps & Verbs" />
            </div>
          )}
          
          {/* Controls */}
          {mode === AppMode.Translator && (
             <div className="flex flex-col items-center">
                <div className="flex justify-center mb-6">
                  <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-full flex relative">
                    <button onClick={() => setComplexity(Complexity.Standard)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${complexity === Complexity.Standard ? 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>Standard</button>
                    <button onClick={() => setComplexity(Complexity.Advanced)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${complexity === Complexity.Advanced ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>Advanced</button>
                  </div>
                </div>
                <LanguageSwitcher 
                  sourceLang={sourceLang} 
                  targetLang={targetLang} 
                  onSwap={handleSwapLanguages} 
                  onChangeSource={setSourceLang}
                  onChangeTarget={setTargetLang}
                />
             </div>
          )}

          {/* === IMAGE DESCRIPTION MODE === */}
          {mode === AppMode.ImageDesc && (
             <div className="animate-fade-in w-full mx-auto">
                <div className="text-center mb-8">
                   <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Describe an Image</h2>
                   <p className="text-gray-500 dark:text-gray-400">Practice describing scenes and get AI feedback.</p>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-8">
                   <button 
                     onClick={handleGenerateRandomScene} 
                     disabled={loading}
                     className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-6 px-4 rounded-xl shadow-lg transition-all flex flex-col items-center gap-2"
                   >
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                     <span>Generate Random Scene</span>
                     <span className="text-xs font-normal opacity-80">Standard Exam Style</span>
                   </button>

                   <label className="bg-white dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-emerald-500 dark:hover:border-emerald-500 cursor-pointer rounded-xl flex flex-col items-center justify-center p-6 transition-all group">
                      <input type="file" accept="image/*" onChange={handleDescImageUpload} className="hidden" />
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400 group-hover:text-emerald-500 transition-colors mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      <span className="font-bold text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200">Upload Your Own Image</span>
                   </label>
                </div>

                {descImage && (
                   <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm animate-fade-in">
                      <div className="flex flex-col md:flex-row gap-8">
                         {/* Left Side: Image and User Input */}
                         <div className="w-full md:w-1/2 flex flex-col gap-4">
                            <div className="rounded-lg overflow-hidden shadow-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                               <img src={descImage} alt="Scene to describe" className="w-full h-auto max-h-[400px] object-contain mx-auto" />
                            </div>
                            
                            {!imageDescResult ? (
                               <div className="animate-fade-in">
                                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Try describing this image first:</label>
                                  <textarea
                                    value={userImageDescription}
                                    onChange={(e) => setUserImageDescription(e.target.value)}
                                    placeholder="Write 2-3 sentences describing what you see..."
                                    className="w-full p-4 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-emerald-500 outline-none h-32 resize-none"
                                  />
                                  <button 
                                    onClick={handleDescribeImage}
                                    disabled={loading}
                                    className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg shadow transition-all flex items-center justify-center gap-2"
                                  >
                                    {loading ? (
                                      <>
                                        <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                                        Analyzing...
                                      </>
                                    ) : (
                                      "Analyze & Show Correct Descriptions"
                                    )}
                                  </button>
                               </div>
                            ) : (
                               <div className="p-4 bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-100 dark:border-yellow-900/30 rounded-xl">
                                  <h4 className="font-bold text-yellow-800 dark:text-yellow-500 mb-2">Your Attempt</h4>
                                  <p className="text-gray-700 dark:text-gray-300 italic">"{userImageDescription || '(No input provided)'}"</p>
                                  <button onClick={() => setImageDescResult(null)} className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-2 hover:underline">Edit & Retry</button>
                               </div>
                            )}
                         </div>

                         {/* Right Side: Results */}
                         <div className="w-full md:w-1/2 space-y-6">
                            {imageDescResult ? (
                               <>
                                  {/* Feedback Section */}
                                  <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border-l-4 border-yellow-400 shadow-sm">
                                     <div className="flex justify-between items-start mb-2">
                                        <h4 className="font-bold text-gray-900 dark:text-white">Feedback & Corrections</h4>
                                        <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded">{imageDescResult.feedback.score}</span>
                                     </div>
                                     <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{imageDescResult.feedback.comment}</p>
                                     <ul className="space-y-1">
                                        {imageDescResult.feedback.corrections.map((corr, i) => (
                                           <li key={i} className="text-sm text-red-500 dark:text-red-400 flex gap-2">
                                              <span>•</span> {corr}
                                           </li>
                                        ))}
                                     </ul>
                                  </div>

                                  <div className="bg-white dark:bg-gray-700/30 p-4 rounded-xl border border-blue-100 dark:border-blue-900/30 relative">
                                     <span className="absolute -top-3 left-4 bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded">B2 - Upper Intermediate</span>
                                     <p className="mt-2 text-gray-700 dark:text-gray-300 leading-relaxed">{imageDescResult.b2.description}</p>
                                  </div>
                                  
                                  <div className="bg-white dark:bg-gray-700/30 p-4 rounded-xl border border-purple-100 dark:border-purple-900/30 relative">
                                     <span className="absolute -top-3 left-4 bg-purple-600 text-white text-xs font-bold px-2 py-1 rounded">C1 - Advanced</span>
                                     <p className="mt-2 text-gray-700 dark:text-gray-300 leading-relaxed">{imageDescResult.c1.description}</p>
                                  </div>

                                  <div>
                                     <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-500" viewBox="0 0 20 20" fill="currentColor"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                                        Key Vocabulary (Darija)
                                     </h4>
                                     <div className="space-y-2">
                                        {imageDescResult.vocabulary.map((item, idx) => (
                                           <div key={idx} className="flex justify-between items-center text-sm p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-700">
                                              <div>
                                                 <span className="font-bold text-emerald-600 dark:text-emerald-400 text-lg">{item.word}</span>
                                                 <p className="text-gray-500 dark:text-gray-400 text-xs">{item.definition}</p>
                                                 {item.example && <p className="text-gray-500 dark:text-gray-400 text-xs italic mt-1">"{item.example}"</p>}
                                                 {item.exampleDarijaArabic && <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium not-italic mt-1" dir="rtl">✨ {item.exampleDarijaArabic}</p>}
                                              </div>
                                              <div className="flex flex-col gap-1 text-right">
                                                 <span className="block font-bold text-gray-800 dark:text-gray-200" dir="rtl">{item.translationArabic}</span>
                                                 <span className="text-gray-600 dark:text-gray-400 text-xs">{item.translationLatin}</span>
                                                 <span className="text-xs bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded font-bold text-gray-500 self-end">{item.level}</span>
                                              </div>
                                           </div>
                                        ))}
                                     </div>
                                  </div>
                                  
                                  <button onClick={() => { setDescImage(null); setImageDescResult(null); setUserImageDescription(''); }} className="w-full py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">
                                     Try Another Image
                                  </button>
                               </>
                            ) : (
                               <div className="h-full flex items-center justify-center text-gray-400 italic border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl min-h-[200px]">
                                  Results will appear here...
                               </div>
                            )}
                         </div>
                      </div>
                   </div>
                )}
             </div>
          )}

          {/* === EXPRESSIONS MODE === */}
          {mode === AppMode.Expressions && (
             <div className="animate-fade-in w-full mx-auto">
                <div className="text-center mb-8">
                   <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Expressions en Français</h2>
                   <p className="text-gray-500 dark:text-gray-400">Improve your vocabulary and oral communication with popular French expressions translated into Moroccan Darija.</p>
                </div>

                <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 mb-8 shadow-sm">
                   <div className="grid md:grid-cols-2 gap-6 mb-6">
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Topic (Optional)</label>
                         <input 
                            type="text" 
                            value={expressionsTopic}
                            onChange={(e) => setExpressionsTopic(e.target.value)}
                            placeholder="e.g., Work, Travel, Food, Technology..."
                            className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                         />
                      </div>
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Type</label>
                         <select 
                           value={expressionsType} 
                           onChange={(e) => setExpressionsType(e.target.value)} 
                           className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                         >
                           <option value="expressions">Expressions & Phrases</option>
                           <option value="verbs">Verbes</option>
                           <option value="mots">Mots (Vocabulaire)</option>
                           <option value="adjectifs">Adjectifs</option>
                           <option value="collocations">Collocations</option>
                         </select>
                      </div>
                   </div>
                   <button 
                      onClick={handleGenerateExpressions} 
                      disabled={loading}
                      className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all transform active:scale-[0.98] disabled:scale-100 disabled:opacity-70 flex justify-center items-center gap-2"
                   >
                     {loading ? <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
                     Generate {expressionsType.charAt(0).toUpperCase() + expressionsType.slice(1)}
                   </button>
                </div>

                {expressionsResult && (
                   <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-lg animate-fade-in">
                      <div className="bg-emerald-600 p-6 text-white text-center">
                         <h3 className="text-2xl font-bold">{expressionsType.charAt(0).toUpperCase() + expressionsType.slice(1)}: {expressionsResult.topic}</h3>
                      </div>
                      <div className="p-6">
                         <ul className="space-y-6">
                            {expressionsResult.expressions.map((exp, idx) => (
                               <li key={idx} className="p-5 border border-gray-100 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 shadow-sm relative overflow-hidden group">
                                  <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                                      <span className="text-4xl font-serif text-emerald-500">"{idx + 1}"</span>
                                  </div>
                                  <div className="flex flex-col md:flex-row md:items-start gap-4 justify-between mb-4 relative z-10">
                                     <div>
                                        <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                                           {exp.expression}
                                        </h4>
                                        <p className="text-gray-600 dark:text-gray-400 italic mb-2">{exp.meaningFrench}</p>
                                     </div>
                                     <div className="flex flex-col gap-2 shrink-0 md:items-end">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold border max-w-max ${exp.level === 'Advanced' ? 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300' : 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300'}`}>
                                          {exp.level}
                                        </span>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold border max-w-max ${exp.popularity === 'Popular' ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300'}`}>
                                          {exp.popularity}
                                        </span>
                                     </div>
                                  </div>
                                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 relative z-10 space-y-4">
                                     <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 relative">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 rounded-l-xl"></div>
                                        <span className="text-xs uppercase font-bold text-gray-500 mb-1 block">Darija (Arabic)</span>
                                        <p className="text-gray-800 dark:text-gray-200 font-medium font-serif" dir="rtl">{exp.translationDarijaArabic}</p>
                                     </div>
                                     <div className="flex flex-col space-y-3 pl-4 border-l-2 border-emerald-200 dark:border-emerald-800">
                                        <div>
                                           <span className="text-xs uppercase font-bold text-emerald-600 dark:text-emerald-400 block mb-1">Example</span>
                                           <p className="text-gray-700 dark:text-gray-300 italic">"{exp.exampleFrench}"</p>
                                        </div>
                                        <div>
                                           <span className="text-xs uppercase font-bold text-gray-500 block mb-1">Darija Example</span>
                                           <p className="text-gray-800 dark:text-gray-400 font-medium whitespace-pre-line font-serif" dir="rtl">"{exp.exampleDarijaArabic}"</p>
                                        </div>
                                     </div>
                                  </div>
                               </li>
                            ))}
                         </ul>
                      </div>
                   </div>
                )}
             </div>
          )}

          {/* === IELTS VOCABULARY MODE === */}
          {mode === AppMode.IELTS_Vocabulary && (
             <div className="animate-fade-in w-full mx-auto">
                <div className="text-center mb-8">
                   <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">IELTS Band 7+ Vocabulary</h2>
                   <p className="text-gray-500 dark:text-gray-400">Master high-scoring vocabulary tailored for Speaking and Writing.</p>
                </div>

                <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 mb-8 shadow-sm">
                   <div className="grid md:grid-cols-2 gap-6 mb-6">
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Select Topic</label>
                         <select 
                           value={ieltsVocabTopic} 
                           onChange={(e) => setIeltsVocabTopic(e.target.value)} 
                           className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                         >
                           {IELTS_VOCAB_TOPICS.map(topic => <option key={topic} value={topic}>{topic}</option>)}
                         </select>
                      </div>
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Target Module</label>
                         <div className="flex gap-2 p-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-600">
                            <button 
                              onClick={() => setIeltsVocabModule('Speaking')}
                              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${ieltsVocabModule === 'Speaking' ? 'bg-orange-500 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                            >
                              Speaking (Fluency)
                            </button>
                            <button 
                              onClick={() => setIeltsVocabModule('Writing')}
                              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${ieltsVocabModule === 'Writing' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                            >
                              Writing (Academic)
                            </button>
                         </div>
                      </div>
                   </div>
                   
                   <button 
                     onClick={handleGenerateIELTSVocabulary} 
                     disabled={loading}
                     className={`w-full text-white font-bold py-4 rounded-xl shadow-lg transition-all flex justify-center items-center gap-2 ${ieltsVocabModule === 'Speaking' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                   >
                     {loading ? (
                        <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                     ) : (
                        `Generate ${ieltsVocabModule} Vocabulary`
                     )}
                   </button>
                </div>

                {ieltsVocabResult && (
                   <div className="animate-fade-in grid gap-4 md:grid-cols-2">
                      {ieltsVocabResult.items.map((item, idx) => (
                         <div key={idx} className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                            <div className={`absolute top-0 left-0 w-1.5 h-full ${ieltsVocabModule === 'Speaking' ? 'bg-orange-500' : 'bg-blue-500'}`}></div>
                            
                            <div className="pl-4">
                               <div className="flex justify-between items-start mb-2">
                                  <div>
                                     <h3 className="text-xl font-bold text-gray-900 dark:text-white">{item.word}</h3>
                                     <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{item.type}</span>
                                  </div>
                                  <div className="flex flex-col gap-1 text-right">
                                     <span className="text-emerald-600 dark:text-emerald-400 font-bold text-lg" dir="rtl">{item.translationArabic}</span>
                                     <span className="text-emerald-600/80 dark:text-emerald-400/80 text-sm">{item.translationLatin}</span>
                                  </div>
                               </div>
                               
                               <p className="text-gray-700 dark:text-gray-300 mb-3 leading-snug text-sm">{item.definition}</p>
                               
                               <div className={`p-3 rounded-lg border ${ieltsVocabModule === 'Speaking' ? 'bg-orange-50 dark:bg-orange-900/10 border-orange-100 dark:border-orange-800/30' : 'bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800/30'} mb-3`}>
                                  <p className="text-gray-600 dark:text-gray-400 italic text-sm">"{item.example}"</p>
                                  {item.exampleDarijaArabic && (
                                    <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium not-italic mt-2 pt-2 border-t border-gray-200/50 dark:border-gray-700/50" dir="rtl">✨ {item.exampleDarijaArabic}</p>
                                  )}
                               </div>

                               <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700/50 py-1.5 px-3 rounded-full w-fit">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                  </svg>
                                  {item.bandNote}
                               </div>
                            </div>
                         </div>
                      ))}
                   </div>
                )}
             </div>
          )}

          {/* === READING STUDIO MODE === */}
          {mode === AppMode.Reading_Studio && (
             <div className="animate-fade-in w-full mx-auto">
                <div className="text-center mb-8 print:hidden">
                   <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Reading Studio</h2>
                   <p className="text-gray-500 dark:text-gray-400">Improve your comprehension with AI-generated texts and vocabulary analysis.</p>
                </div>

                <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 mb-8 shadow-sm print:hidden">
                   <div className="grid md:grid-cols-2 gap-6 mb-6">
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Content Type</label>
                         <select 
                           value={readingType} 
                           onChange={(e) => setReadingType(e.target.value)} 
                           className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                         >
                           {READING_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                         </select>
                      </div>
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Level</label>
                         <div className="flex gap-2 p-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-600 flex-wrap">
                            <button 
                              onClick={() => setReadingLevel('A1-A2')}
                              className={`flex-1 min-w-[80px] py-2 rounded-lg text-sm font-bold transition-all ${readingLevel === 'A1-A2' ? 'bg-sky-500 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                            >
                              A1-A2 (Beginner)
                            </button>
                            <button 
                              onClick={() => setReadingLevel('B1')}
                              className={`flex-1 min-w-[80px] py-2 rounded-lg text-sm font-bold transition-all ${readingLevel === 'B1' ? 'bg-blue-500 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                            >
                              B1 (Intermediate)
                            </button>
                            <button 
                              onClick={() => setReadingLevel('B2')}
                              className={`flex-1 min-w-[80px] py-2 rounded-lg text-sm font-bold transition-all ${readingLevel === 'B2' ? 'bg-teal-500 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                            >
                              B2 (Upper Int.)
                            </button>
                            <button 
                              onClick={() => setReadingLevel('C1')}
                              className={`flex-1 min-w-[80px] py-2 rounded-lg text-sm font-bold transition-all ${readingLevel === 'C1' ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                            >
                              C1 (Advanced)
                            </button>
                         </div>
                      </div>
                   </div>
                   
                   <div className="grid md:grid-cols-2 gap-6 mb-6">
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Language</label>
                         <select 
                           value={readingLanguage} 
                           onChange={(e) => setReadingLanguage(e.target.value as 'English' | 'French')} 
                           className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                         >
                           <option value="English">English</option>
                           <option value="French">French</option>
                         </select>
                      </div>
                      <div>
                         <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Topic (Optional)</label>
                         <input 
                            type="text" 
                            value={readingTopic}
                            onChange={(e) => setReadingTopic(e.target.value)}
                            placeholder="e.g., Artificial Intelligence, Climate Change..."
                            className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                         />
                      </div>
                   </div>
                   
                   <button 
                     onClick={handleGenerateReadingMaterial} 
                     disabled={loading}
                     className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex justify-center items-center gap-2"
                   >
                     {loading ? (
                        <>
                          <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                          Generating...
                        </>
                     ) : (
                        `Generate ${readingType}`
                     )}
                   </button>
                </div>

                {readingResult && (
                   <div className="animate-fade-in">
                      <div className="flex justify-end mb-4 print:hidden">
                         <button 
                           onClick={handleDownloadPDF}
                           disabled={isGeneratingPDF}
                           className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-lg shadow-sm transition-all flex items-center gap-2 disabled:bg-indigo-400"
                         >
                           {isGeneratingPDF ? (
                             <>
                               <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                               Generating...
                             </>
                           ) : (
                             <>
                               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                               Download as PDF
                             </>
                           )}
                         </button>
                      </div>
                      <div ref={readingContentRef} className={`flex ${isGeneratingPDF ? 'flex-col gap-8 p-0' : 'flex-col lg:flex-row gap-6 p-4'} bg-white dark:bg-gray-800 rounded-xl`}>
                         {/* Left: Content */}
                         <div className={`${isGeneratingPDF ? 'w-full p-0 border-none shadow-none' : 'lg:w-2/3 p-4 md:p-8 border border-gray-200 dark:border-gray-700 shadow-sm'} bg-white dark:bg-gray-800 rounded-xl`}>
                         <div className="border-b border-gray-100 dark:border-gray-700 pb-4 mb-6">
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 leading-tight">{readingResult.title}</h3>
                            <div className="flex gap-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                               <span>{readingLanguage}</span>
                               <span>•</span>
                               <span>{readingResult.type}</span>
                               <span>•</span>
                               <span>Level {readingResult.level}</span>
                            </div>
                         </div>
                         <div 
                           className="prose dark:prose-invert max-w-none font-serif text-lg leading-relaxed text-gray-800 dark:text-gray-200 [&_b]:bg-indigo-100 [&_b]:dark:bg-indigo-900/40 [&_b]:text-indigo-900 [&_b]:dark:text-indigo-200 [&_b]:font-bold [&_b]:px-1.5 [&_b]:py-0.5 [&_b]:rounded [&_b]:shadow-sm"
                           dangerouslySetInnerHTML={{ __html: readingResult.content }}
                         />
                      </div>

                      {/* Right: Vocabulary */}
                      <div className={`${isGeneratingPDF ? 'w-full' : 'lg:w-1/3'} space-y-4`}>
                         <div className={`bg-indigo-50 dark:bg-indigo-900/20 rounded-xl ${isGeneratingPDF ? 'p-0 border-none bg-transparent' : 'p-4 border border-indigo-100 dark:border-indigo-800 sticky top-24'}`}>
                            <h4 className="text-lg font-bold text-indigo-800 dark:text-indigo-200 mb-1 flex items-center gap-2">
                               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                               Key Vocabulary ({readingResult.vocabulary.length})
                            </h4>
                            <p className="text-xs text-indigo-600 dark:text-indigo-400 opacity-80 mb-4">Difficult words highlighted in text</p>
                            
                            <div className={`space-y-3 ${isGeneratingPDF ? 'max-h-none overflow-visible pr-0' : 'max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-indigo-200 dark:scrollbar-thumb-indigo-800'}`}>
                                {readingResult.vocabulary.map((item, idx) => (
                                   <div key={idx} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                                      <div className="flex justify-between items-baseline mb-1">
                                         <span className="font-bold text-indigo-700 dark:text-indigo-400">{item.word}</span>
                                         <div className="flex flex-col items-end">
                                            <span className="text-emerald-600 dark:text-emerald-400 text-sm font-bold" dir="rtl">{item.translationArabic}</span>
                                         </div>
                                      </div>
                                      <p className="text-sm text-gray-700 dark:text-gray-300 mb-2 leading-snug">{item.definition}</p>
                                      <div className="text-xs text-gray-500 dark:text-gray-500 italic border-l-2 border-gray-200 dark:border-gray-700 pl-2">
                                         "{item.context}"
                                         {item.exampleDarijaArabic && (
                                           <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium not-italic mt-1" dir="rtl">✨ {item.exampleDarijaArabic}</div>
                                         )}
                                      </div>
                                   </div>
                                ))}
                             </div>
                         </div>
                      </div>
                   </div>
                 </div>
                )}
             </div>
          )}

          {/* === IELTS GUIDE === */}
          {mode === AppMode.IELTS_Guide && (
             <div className="animate-fade-in w-full mx-auto">
                <div className="text-center mb-8">
                   <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Advanced IELTS Writing Guide</h2>
                   <p className="text-gray-500 dark:text-gray-400">Get high-scoring vocabulary, cohesive devices, and strategies.</p>
                </div>
                
                <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
                   <div className="flex gap-2 p-1 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                      <button 
                        onClick={() => setIeltsGuideTask('Task 1')}
                        className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${ieltsGuideTask === 'Task 1' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                      >
                        Task 1 (Report)
                      </button>
                      <button 
                        onClick={() => setIeltsGuideTask('Task 2')}
                        className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${ieltsGuideTask === 'Task 2' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                      >
                        Task 2 (Essay)
                      </button>
                   </div>
                   
                   <button 
                     onClick={handleGenerateIELTSGuide} 
                     disabled={loading}
                     className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all flex items-center gap-2"
                   >
                     {loading ? (
                        <>
                          <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                          Generating...
                        </>
                     ) : (
                        <>
                           Generate Guide
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        </>
                     )}
                   </button>
                </div>

                {ieltsGuideResult && (
                   <div className="animate-fade-in space-y-8">
                      {/* Introduction */}
                      <div className="bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-indigo-500 p-6 rounded-r-xl">
                         <h3 className="text-xl font-bold text-indigo-900 dark:text-indigo-100 mb-2">Strategic Overview</h3>
                         <p className="text-indigo-800 dark:text-indigo-200 leading-relaxed">{ieltsGuideResult.introduction}</p>
                      </div>

                      {/* Categories */}
                      {ieltsGuideResult.categories.map((cat, idx) => (
                         <div key={idx} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                            <div className="bg-gray-100 dark:bg-gray-700/50 p-4 border-b border-gray-200 dark:border-gray-700">
                               <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                  <span className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-sm font-bold">{idx + 1}</span>
                                  {cat.title}
                               </h3>
                            </div>
                            <div className="divide-y divide-gray-100 dark:divide-gray-700/50">
                               {cat.items.map((item, i) => (
                                  <div key={i} className="p-5 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                     <div className="flex flex-col md:flex-row md:items-baseline gap-2 mb-2 justify-between">
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-lg font-bold text-indigo-700 dark:text-indigo-400">{item.term}</span>
                                            <span className="text-gray-600 dark:text-gray-300 text-sm">{item.definition}</span>
                                        </div>
                                        <div className="flex flex-col gap-1 text-right md:text-left md:min-w-[200px]">
                                            <span className="text-emerald-600 dark:text-emerald-400 font-bold" dir="rtl">{item.translationArabic}</span>
                                            <span className="text-emerald-600/80 dark:text-emerald-400/80 text-sm">{item.translationLatin}</span>
                                        </div>
                                     </div>
                                     <div className="bg-indigo-50/50 dark:bg-indigo-900/10 p-3 rounded-lg border border-indigo-100 dark:border-indigo-800/30">
                                        <p className="text-gray-500 dark:text-gray-400 italic text-sm">Example: "{item.example}"</p>
                                     </div>
                                  </div>
                               ))}
                            </div>
                         </div>
                      ))}
                   </div>
                )}
             </div>
          )}

          {/* === PRACTICE & QUIZ === */}
          {mode === AppMode.Practice && (
            <div className="animate-fade-in">
              {!quizData && imageQuizItems.length === 0 ? (
                 <div className="max-w-[1200px] w-full mx-auto space-y-8 py-10">
                    <div className="text-center">
                       <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Practice & Quiz</h2>
                       <p className="text-gray-500 dark:text-gray-400">Test your {quizLanguage} skills with AI-generated quizzes.</p>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-800 p-8 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-6 shadow-sm">
                       {/* Language Selection */}
                       <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Language</label>
                          <div className="flex gap-2">
                             <button 
                               onClick={() => { setQuizLanguage('English'); setQuizTopic(GRAMMAR_TOPICS[0]); }}
                               className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${quizLanguage === 'English' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}
                             >
                               English
                             </button>
                             <button 
                               onClick={() => { setQuizLanguage('French'); setQuizTopic(FRENCH_QUIZ_TOPICS[0]); }}
                               className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${quizLanguage === 'French' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}
                             >
                               French
                             </button>
                          </div>
                       </div>

                       {/* Quiz Type Selection */}
                       <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Quiz Type</label>
                          <div className="flex gap-2">
                             <button 
                               onClick={() => setQuizType('text')}
                               className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${quizType === 'text' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}
                             >
                               Text Quiz (10 Q)
                             </button>
                             <button 
                               onClick={() => setQuizType('image')}
                               className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${quizType === 'image' ? 'bg-pink-600 text-white shadow-md' : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}
                             >
                               Image Quiz (10 Q)
                             </button>
                          </div>
                       </div>

                       {/* Topic Selection (Only for Text Quiz) */}
                       {quizType === 'text' && (
                         <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Select Topic</label>
                            <select 
                              value={quizTopic} 
                              onChange={(e) => setQuizTopic(e.target.value)} 
                              className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                            >
                              {(quizLanguage === 'English' ? GRAMMAR_TOPICS : FRENCH_QUIZ_TOPICS).map(topic => <option key={topic} value={topic}>{topic}</option>)}
                            </select>
                         </div>
                       )}

                       {/* Difficulty Selection */}
                       <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Select Difficulty</label>
                          <div className="grid grid-cols-3 gap-2">
                             {[QuizDifficulty.Basic, QuizDifficulty.Intermediate, QuizDifficulty.Advanced].map((diff) => (
                                <button
                                  key={diff}
                                  onClick={() => setQuizDifficulty(diff)}
                                  className={`py-3 rounded-lg text-sm font-bold transition-all ${quizDifficulty === diff ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'}`}
                                >
                                  {diff}
                                </button>
                             ))}
                          </div>
                       </div>
                       
                       <button 
                         onClick={handleStartQuiz} 
                         disabled={loading}
                         className={`w-full text-white font-bold py-4 rounded-xl shadow-lg transition-all flex justify-center items-center gap-2 ${quizType === 'text' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-pink-600 hover:bg-pink-700'}`}
                       >
                         {loading ? <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span> : (quizType === 'text' ? 'Start Text Quiz' : 'Start Image Quiz')}
                       </button>
                    </div>
                 </div>
              ) : (
                <div className="w-full mx-auto animate-fade-in">
                   {/* Header / Exit */}
                   <div className="flex justify-between items-center mb-6">
                      <button 
                        onClick={() => { 
                           setQuizData(null); 
                           setImageQuizItems([]); 
                           setQuizSubmitted(false); 
                           setQuizAnswers({});
                           setImageQuizAnswer(null);
                        }} 
                        className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 font-medium flex items-center gap-1"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" /></svg>
                        Exit Quiz
                      </button>
                      <div className="text-sm font-bold text-gray-500 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">
                         {quizType === 'text' ? `${quizTopic} • ${quizDifficulty}` : `Visual Quiz • ${quizDifficulty}`}
                      </div>
                   </div>
                   
                   {/* TEXT QUIZ UI */}
                   {quizType === 'text' && quizData && (
                     <>
                       {/* Vocabulary List */}
                       {quizData.vocabularyList && quizData.vocabularyList.length > 0 && (
                          <div className="mb-8 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-6 border border-indigo-100 dark:border-indigo-800">
                            <h3 className="text-lg font-bold text-indigo-800 dark:text-indigo-200 mb-4 flex items-center gap-2">
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                              Key Vocabulary / Study Notes
                            </h3>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {quizData.vocabularyList.map((item, idx) => (
                                <div key={idx} className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-indigo-100 dark:border-indigo-800/50 shadow-sm">
                                   <div className="flex justify-between items-start mb-1">
                                      <div className="font-bold text-indigo-600 dark:text-indigo-400">{item.term}</div>
                                      <div className="flex flex-col items-end">
                                         <div className="text-emerald-600 dark:text-emerald-400 font-bold text-sm" dir="rtl">{item.translationArabic}</div>
                                         <div className="text-emerald-500/80 dark:text-emerald-400/80 text-xs">{item.translationLatin}</div>
                                      </div>
                                   </div>
                                   <div className="text-sm text-gray-700 dark:text-gray-300 mb-2 leading-snug">{item.definition}</div>
                                   <div className="text-xs text-gray-500 dark:text-gray-500 italic">"{item.example}"</div>
                                </div>
                              ))}
                            </div>
                          </div>
                       )}

                       {/* Questions List */}
                       <div className="space-y-6">
                          {quizData.questions.map((q, idx) => {
                            const isCorrect = quizSubmitted && quizAnswers[idx] === q.correctAnswer;
                            const isWrong = quizSubmitted && quizAnswers[idx] !== q.correctAnswer;
                            
                            return (
                              <div key={idx} className={`p-6 rounded-xl border-2 transition-all ${quizSubmitted ? (isCorrect ? 'border-green-200 bg-green-50 dark:bg-green-900/10 dark:border-green-900' : isWrong ? 'border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-900' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800') : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'}`}>
                                 <div className="flex gap-4">
                                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center text-sm">{idx + 1}</span>
                                    <div className="flex-1">
                                       <p className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{q.question}</p>
                                       <div className="space-y-2">
                                          {q.options.map((opt) => {
                                            const isSelected = quizAnswers[idx] === opt;
                                            let optionClass = "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700";
                                            
                                            if (quizSubmitted) {
                                               if (opt === q.correctAnswer) optionClass = "bg-green-100 border-green-300 text-green-800 dark:bg-green-900/40 dark:border-green-700 dark:text-green-300";
                                               else if (isSelected) optionClass = "bg-red-100 border-red-300 text-red-800 dark:bg-red-900/40 dark:border-red-700 dark:text-red-300";
                                               else optionClass = "opacity-50 border-gray-200 dark:border-gray-700";
                                            } else if (isSelected) {
                                               optionClass = "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50 dark:bg-emerald-900/20";
                                            }

                                            return (
                                              <button
                                                key={opt}
                                                onClick={() => !quizSubmitted && setQuizAnswers({...quizAnswers, [idx]: opt})}
                                                disabled={quizSubmitted}
                                                className={`w-full text-left p-3 rounded-lg border flex justify-between items-center transition-all ${optionClass}`}
                                              >
                                                <span>{opt}</span>
                                                {quizSubmitted && opt === q.correctAnswer && <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
                                                {quizSubmitted && isSelected && opt !== q.correctAnswer && <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
                                              </button>
                                            );
                                          })}
                                       </div>
                                       {quizSubmitted && (
                                         <div className="mt-4 p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/50 text-sm text-blue-800 dark:text-blue-200">
                                            <p className="font-bold mb-1 flex items-center gap-2">
                                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                              Explanation:
                                            </p>
                                            {q.explanation}
                                         </div>
                                       )}
                                    </div>
                                 </div>
                              </div>
                            );
                          })}
                       </div>

                       {/* Submit / Score */}
                       {!quizSubmitted ? (
                         <div className="mt-8 flex justify-end">
                            <button 
                               onClick={() => setQuizSubmitted(true)}
                               disabled={Object.keys(quizAnswers).length < quizData.questions.length}
                               className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 px-10 rounded-xl shadow-lg transition-all"
                            >
                               Submit Quiz
                            </button>
                         </div>
                       ) : (
                          <div className="mt-8 p-6 bg-gray-900 text-white rounded-xl text-center shadow-lg">
                             <h3 className="text-2xl font-bold mb-2">Quiz Complete!</h3>
                             <p className="text-xl">Your Score: <span className="text-emerald-400 font-bold">{Object.keys(quizAnswers).filter(idx => quizAnswers[parseInt(idx)] === quizData.questions[parseInt(idx)].correctAnswer).length}</span> / {quizData.questions.length}</p>
                             <button onClick={handleStartQuiz} className="mt-6 bg-white text-gray-900 font-bold py-3 px-6 rounded-lg hover:bg-gray-100 transition-colors">
                                Take Another Quiz
                             </button>
                          </div>
                       )}
                     </>
                   )}

                   {/* IMAGE QUIZ UI */}
                   {quizType === 'image' && imageQuizItems.length > 0 && (
                      <div className="flex flex-col items-center">
                         {/* Progress Bar */}
                         {!quizSubmitted && (
                           <div className="w-full mb-6 flex items-center gap-4">
                             <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-pink-500 transition-all duration-300"
                                  style={{ width: `${((currentImageQuizIndex + 1) / imageQuizItems.length) * 100}%` }}
                                ></div>
                             </div>
                             <span className="text-sm font-bold text-gray-500 dark:text-gray-400">
                                {currentImageQuizIndex + 1} / {imageQuizItems.length}
                             </span>
                           </div>
                         )}

                         {!quizSubmitted ? (
                           <>
                             <div className="w-full max-w-md aspect-square bg-gray-100 dark:bg-gray-800 rounded-2xl overflow-hidden shadow-xl mb-8 border-4 border-white dark:border-gray-700 flex items-center justify-center relative">
                                {isImageLoading ? (
                                   <div className="flex flex-col items-center">
                                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mb-2"></div>
                                      <span className="text-pink-600 font-bold animate-pulse">Generating Scene...</span>
                                   </div>
                                ) : currentQuizImageUrl ? (
                                   <img 
                                      src={currentQuizImageUrl} 
                                      alt="Quiz Question" 
                                      className="w-full h-full object-cover animate-fade-in"
                                   />
                                ) : (
                                   <span className="text-red-500">Image failed to load.</span>
                                )}
                             </div>

                             <div className="w-full max-w-2xl grid grid-cols-2 gap-4">
                                {imageQuizItems[currentImageQuizIndex].options.map((opt, i) => {
                                   const isSelected = imageQuizAnswer === opt;
                                   const isCorrect = opt === imageQuizItems[currentImageQuizIndex].correctAnswer;
                                   
                                   let btnClass = "bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 hover:border-pink-300 dark:hover:border-pink-700";
                                   
                                   if (imageQuizAnswer) {
                                      if (isCorrect) btnClass = "bg-green-100 dark:bg-green-900/50 border-green-500 text-green-800 dark:text-green-300";
                                      else if (isSelected) btnClass = "bg-red-100 dark:bg-red-900/50 border-red-500 text-red-800 dark:text-red-300";
                                      else btnClass = "opacity-50 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700";
                                   }

                                   return (
                                      <button
                                         key={i}
                                         onClick={() => {
                                            if (!imageQuizAnswer) {
                                               setImageQuizAnswer(opt);
                                               setQuizAnswers(prev => ({...prev, [currentImageQuizIndex]: opt}));
                                            }
                                         }}
                                         disabled={!!imageQuizAnswer || isImageLoading}
                                         className={`p-6 rounded-xl text-xl font-bold transition-all shadow-sm ${btnClass}`}
                                      >
                                         {opt}
                                      </button>
                                   );
                                })}
                             </div>

                             {imageQuizAnswer && (
                                <div className="mt-8 flex flex-col items-center animate-fade-in w-full">
                                   <p className={`text-2xl font-bold mb-4 ${imageQuizAnswer === imageQuizItems[currentImageQuizIndex].correctAnswer ? 'text-green-600' : 'text-red-600'}`}>
                                      {imageQuizAnswer === imageQuizItems[currentImageQuizIndex].correctAnswer ? 'Correct! 🎉' : `Wrong! It's "${imageQuizItems[currentImageQuizIndex].correctAnswer}"`}
                                   </p>
                                   <button 
                                      onClick={handleNextImageQuestion} 
                                      className="bg-pink-600 hover:bg-pink-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all flex items-center gap-2 w-full sm:w-auto justify-center"
                                   >
                                      {currentImageQuizIndex < imageQuizItems.length - 1 ? (
                                         <>
                                            Next Question
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                                         </>
                                      ) : "Finish Quiz"}
                                   </button>
                                </div>
                             )}
                           </>
                         ) : (
                            <div className="mt-8 p-6 bg-gray-900 text-white rounded-xl text-center shadow-lg animate-fade-in">
                               <h3 className="text-2xl font-bold mb-2">Visual Quiz Complete!</h3>
                               <p className="text-xl">Your Score: <span className="text-pink-400 font-bold">{Object.keys(quizAnswers).filter(idx => quizAnswers[parseInt(idx)] === imageQuizItems[parseInt(idx)].correctAnswer).length}</span> / {imageQuizItems.length}</p>
                               <button onClick={handleStartQuiz} className="mt-6 bg-white text-gray-900 font-bold py-3 px-6 rounded-lg hover:bg-gray-100 transition-colors">
                                  Take Another Quiz
                               </button>
                            </div>
                         )}
                      </div>
                   )}
                </div>
              )}
            </div>
          )}
          
          {/* === IELTS READING TEST MODE === */}
          {mode === AppMode.IELTS_Reading && (
             <div className="animate-fade-in w-full h-full flex flex-col">
                {!readingTest ? (
                   <div className="text-center py-12 max-w-[1200px] w-full mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 px-8">
                      <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6 text-red-600 dark:text-red-400">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                      </div>
                      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">IELTS Reading Mock Test</h2>
                      <p className="text-gray-600 dark:text-gray-300 mb-8 text-lg leading-relaxed">
                         Generate a complete 3-section academic reading test. 
                         Our AI will create authentic passages and 40 questions including Multiple Choice, True/False/Not Given, and Matching Headings.
                      </p>
                      <button 
                         onClick={handleGenerateIELTSReadingTest}
                         disabled={loading}
                         className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-10 rounded-xl shadow-lg transition-all flex items-center justify-center gap-3 mx-auto text-lg w-full sm:w-auto"
                      >
                         {loading ? (
                            <>
                              <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                              Generating Test (approx. 30s)...
                            </>
                         ) : (
                            <>
                               <span>Start Full Mock Test</span>
                               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                            </>
                         )}
                      </button>
                   </div>
                  ) : (
                   <div className="flex flex-col flex-1 min-h-0">
                      {/* Section Tabs & Timer/Score */}
                      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-4">
                         <div className="flex gap-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                            {readingTest.sections.map((sec, idx) => (
                               <button
                                  key={idx}
                                  onClick={() => setActiveSectionIndex(idx)}
                                  className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${activeSectionIndex === idx ? 'bg-white dark:bg-gray-700 text-red-600 dark:text-red-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'}`}
                               >
                                  Section {idx + 1}
                               </button>
                            ))}
                         </div>
                         {readingTestSubmitted && (
                             <div className="bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 px-4 py-2 rounded-lg font-bold">
                                Band Score: {((calculateReadingScore() / 40) * 9).toFixed(1)} <span className="text-sm opacity-75">({calculateReadingScore()}/40)</span>
                             </div>
                         )}
                      </div>
                      
                      {/* Split View */}
                      <div className="flex-1 flex flex-col md:flex-row gap-6 overflow-hidden">
                         {/* Left: Passage (Scrollable) */}
                         <div className="md:w-1/2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col overflow-hidden">
                            <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                               <h3 className="font-bold text-gray-900 dark:text-white text-lg">{readingTest.sections[activeSectionIndex].title}</h3>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                               <div 
                                  className="text-gray-800 dark:text-gray-200"
                                  dangerouslySetInnerHTML={{ __html: readingTest.sections[activeSectionIndex].passage }}
                               />
                            </div>
                         </div>
 
                         {/* Right: Questions (Scrollable) */}
                         <div className="md:w-1/2 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 shadow-inner flex flex-col overflow-hidden">
                            <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex justify-between items-center">
                               <h3 className="font-bold text-gray-900 dark:text-white">Questions {readingTest.sections[activeSectionIndex].questions[0].id} - {readingTest.sections[activeSectionIndex].questions[readingTest.sections[activeSectionIndex].questions.length-1].id}</h3>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
                               {readingTest.sections[activeSectionIndex].questions.map((q) => {
                                  const userAns = readingUserAnswers[q.id];
                                  const isCorrect = readingTestSubmitted && (
                                      q.options ? userAns === q.correctAnswer : userAns?.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim()
                                  );
                                  
                                  return (
                                     <div key={q.id} className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                                        <div className="flex gap-4 mb-3">
                                           <span className="flex-shrink-0 w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 text-sm">{q.id}</span>
                                           <div className="flex-1">
                                              {q.instruction && <p className="text-xs font-bold text-gray-500 uppercase mb-1 tracking-wider">{q.instruction}</p>}
                                              <p className="text-gray-900 dark:text-white font-medium text-lg leading-snug">{q.questionText}</p>
                                           </div>
                                        </div>
 
                                        <div className="ml-12">
                                           {q.options && q.options.length > 0 ? (
                                              <div className="space-y-2">
                                                 {q.options.map(opt => {
                                                    const cleanOpt = opt.includes(')') ? opt : opt; // Assume format usually "A) Option"
                                                    const isSelected = userAns === cleanOpt;

                                                    let optClass = "border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700";
                                                    if (readingTestSubmitted) {
                                                       if (cleanOpt === q.correctAnswer) optClass = "bg-green-100 border-green-500 text-green-800 dark:bg-green-900/30 dark:border-green-500 dark:text-green-300";
                                                       else if (isSelected) optClass = "bg-red-100 border-red-500 text-red-800 dark:bg-red-900/30 dark:border-red-500 dark:text-red-300";
                                                    } else if (isSelected) {
                                                       optClass = "bg-red-50 border-red-500 ring-1 ring-red-500 dark:bg-red-900/20 dark:border-red-500";
                                                    }
 
                                                    return (
                                                       <button 
                                                          key={opt}
                                                          onClick={() => !readingTestSubmitted && setReadingUserAnswers({...readingUserAnswers, [q.id]: cleanOpt})}
                                                          disabled={readingTestSubmitted}
                                                          className={`w-full text-left p-3 rounded-lg border text-base transition-all ${optClass}`}
                                                       >
                                                          {cleanOpt} 
                                                       </button>
                                                    )
                                                 })}
                                              </div>
                                           ) : (
                                              <input 
                                                 type="text" 
                                                 value={userAns || ''}
                                                 onChange={(e) => setReadingUserAnswers({...readingUserAnswers, [q.id]: e.target.value})}
                                                 disabled={readingTestSubmitted}
                                                 placeholder="Type your answer here..."
                                                 className={`w-full p-3 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white outline-none focus:ring-2 focus:ring-red-500 transition-all ${readingTestSubmitted ? (isCorrect ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-red-500 bg-red-50 dark:bg-red-900/20') : 'border-gray-300 dark:border-gray-600'}`}
                                              />
                                           )}
                                           
                                           {readingTestSubmitted && !isCorrect && (
                                              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 rounded-lg text-sm text-red-800 dark:text-red-200">
                                                 <p><span className="font-bold">Correct Answer:</span> {q.correctAnswer}</p>
                                                 <p className="mt-1 text-xs opacity-90">{q.explanation}</p>
                                              </div>
                                           )}
                                        </div>
                                     </div>
                                  )
                               })}
                            </div>
                            
                            {!readingTestSubmitted && (
                               <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                  <button 
                                     onClick={() => {
                                        if (Object.keys(readingUserAnswers).length < 13) {
                                           if(!window.confirm("You haven't answered many questions. Are you sure you want to submit?")) return;
                                        } else {
                                           if(!window.confirm("Are you sure you want to submit? You cannot change answers afterwards.")) return;
                                        }
                                        setReadingTestSubmitted(true);
                                     }}
                                     className="w-full bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all"
                                  >
                                     Submit Reading Test
                                  </button>
                               </div>
                            )}
                         </div>
                      </div>
                   </div>
                )}
             </div>
          )}

           {/* === CHAT AI MODE === */}
           {mode === AppMode.Chat && (
              <div className="flex flex-col flex-1 h-full overflow-hidden bg-gray-50 dark:bg-gray-800 rounded-b-2xl">
                 {/* Chat History Header */}
                 <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center shadow-sm z-10">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shadow-sm">
                          <span className="text-xl">🤖</span>
                       </div>
                       <div>
                         <h3 className="font-bold text-gray-800 dark:text-white">Veronica AI</h3>
                         <p className="text-xs text-gray-500 dark:text-gray-400">Practicing {targetLang === Language.Darija ? 'Darija' : targetLang}</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => setChatHistory([])}
                      className="text-xs font-semibold text-red-500 hover:text-red-600 dark:text-red-400 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      Clear Chat
                    </button>
                 </div>

                 {error && (
                   <div className="p-3 bg-red-100 dark:bg-red-900/30 border-b border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
                     {error}
                   </div>
                 )}

                 {/* Chat Messages */}
                 <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    {chatHistory.length === 0 && !isChatLoading && (
                       <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 dark:text-gray-400 space-y-4">
                          <div className="text-5xl opacity-50 mb-2">👋</div>
                          <p className="max-w-xs leading-relaxed">
                            Start a conversation in <strong className="text-emerald-600 dark:text-emerald-400">{targetLang === Language.Darija ? 'Darija' : targetLang}</strong>! Veronica AI will reply and delicately correct your phrasing.
                          </p>
                       </div>
                    )}
                    
                    {chatHistory.map((msg, idx) => (
                       <div key={idx} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`flex flex-col gap-1 max-w-[85%] sm:max-w-[70%] relative ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                             {/* The main message bubble */}
                             <div 
                               className={`px-5 py-3.5 shadow-sm ${msg.role === 'user' ? 'bg-emerald-600 text-white rounded-t-2xl rounded-bl-2xl rounded-br-sm' : 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-t-2xl rounded-br-2xl rounded-bl-sm border border-gray-100 dark:border-gray-600'}`}
                             >
                               <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                             </div>

                             {/* The translation if the AI provided one */}
                             {msg.role === 'ai' && msg.translation && (
                               <div className="mt-1 ml-2 text-xs text-gray-500 dark:text-gray-400 italic">
                                 {msg.translation}
                               </div>
                             )}
                             
                             {/* The correction bubble if the AI provided one */}
                             {msg.role === 'user' && msg.correction && msg.correction.toLowerCase() !== "perfect!" && (
                               <div className="mt-2 mr-4 relative bg-sky-50 dark:bg-sky-900/30 border border-sky-100 dark:border-sky-800 rounded-xl p-3 shadow-sm text-sm text-sky-800 dark:text-sky-200 before:absolute before:-top-2 before:right-4 before:w-3 before:h-3 before:bg-sky-50 dark:before:bg-sky-900/30 before:border-t before:border-l before:border-sky-100 dark:before:border-sky-800 before:rotate-45">
                                  <div className="flex items-start gap-2">
                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mt-0.5 text-sky-500 dark:text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                     </svg>
                                     <p className="text-left text-sm font-medium"><span className="font-bold mr-1">Tutor Tip:</span><span className="italic">{msg.correction}</span></p>
                                  </div>
                               </div>
                             )}
                             {/* The perfection indicator */}
                             {msg.role === 'user' && msg.correction && msg.correction.toLowerCase() === "perfect!" && (
                               <div className="mt-1 mr-4 text-xs font-semibold text-emerald-500 dark:text-emerald-400 flex flex-row-reverse items-center gap-1">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                                     <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                  </svg>
                                  Perfect!
                               </div>
                             )}
                          </div>
                       </div>
                    ))}
                    
                    {isChatLoading && (
                       <div className="flex w-full justify-start items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
                             <span className="text-sm">🤖</span>
                          </div>
                          <div className="flex gap-1 bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce"></span>
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                          </div>
                       </div>
                    )}
                    <div ref={chatEndRef} />
                 </div>

                 {/* Chat Input Area */}
                 <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10">
                    <div className="relative flex items-center shadow-sm rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
                       <textarea 
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          onKeyDown={(e) => {
                             if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleChatSubmit();
                             }
                          }}
                          placeholder={`Say something in ${targetLang === Language.Darija ? 'Darija' : targetLang}... (Press Enter to send)`}
                          className="w-full bg-transparent border-none p-4 pr-16 focus:ring-0 resize-y min-h-[60px] h-[80px] max-h-[300px] text-gray-800 dark:text-gray-200 placeholder-gray-400"
                       />
                       <button 
                         onClick={handleChatSubmit}
                         disabled={isChatLoading || !inputText.trim()}
                         className="absolute right-2 top-2 p-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 text-white shadow-sm transition-all flex items-center justify-center transform active:scale-95 disabled:scale-100 disabled:opacity-50"
                       >
                         {isChatLoading ? (
                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                         ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-0.5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
                         )}
                       </button>
                    </div>
                 </div>
              </div>
           )}

          {/* === MAIN INPUT AREA FOR OTHER MODES === */}
          {mode !== AppMode.Chat && mode !== AppMode.IELTS_Guide && mode !== AppMode.IELTS_Reading && mode !== AppMode.Practice && mode !== AppMode.IELTS_Vocabulary && mode !== AppMode.Reading_Studio && mode !== AppMode.ImageDesc && mode !== AppMode.Expressions && (
          <div className="space-y-4">
             {/* Mode Specific Inputs */}
             {mode === AppMode.IELTS_Task1 && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <button 
                      onClick={handleGenerateTask1}
                      disabled={loading}
                      className="text-sm bg-indigo-100 hover:bg-indigo-200 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                      Generate Random Task
                    </button>
                  </div>
                  
                  {ieltsTask1Description && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-100 dark:border-blue-800 mb-6 shadow-sm">
                      <h4 className="font-bold text-blue-800 dark:text-blue-300 mb-3 text-lg flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        Task Prompt
                      </h4>
                      <p className="text-gray-800 dark:text-gray-200 text-base leading-relaxed font-medium">{ieltsTask1Description}</p>
                    </div>
                  )}

                  <div className="relative border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-6 text-center transition-all hover:border-emerald-500 dark:hover:border-emerald-500 group">
                     <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                     <div className="flex flex-col items-center gap-4">
                       {ieltsImage ? (
                         <div className="space-y-4 w-full">
                           <div className="flex justify-between items-center">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                                Graph Loaded
                              </span>
                              <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Click to replace</span>
                           </div>
                           <div className="bg-white dark:bg-gray-900 p-2 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <img src={ieltsImage.url || `data:${ieltsImage.mimeType || 'image/jpeg'};base64,${ieltsImage.data}`} alt="Task 1 Chart" className="w-full max-h-[500px] object-contain mx-auto rounded" />
                           </div>
                         </div>
                       ) : (
                         <div className="py-8">
                           <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400 group-hover:text-emerald-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                           </div>
                           <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Upload Chart/Graph</h3>
                           <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">or generate a random one above</p>
                         </div>
                       )}
                     </div>
                  </div>
                </div>
             )}
             {mode === AppMode.IELTS_Task2 && (
                <div className="space-y-2">
                   <div className="flex justify-end">
                    <button 
                      onClick={handleGenerateTask2}
                      disabled={loading}
                      className="text-sm bg-indigo-100 hover:bg-indigo-200 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                      Generate Random Topic
                    </button>
                  </div>
                  <textarea value={ieltsPrompt} onChange={(e) => setIeltsPrompt(e.target.value)} placeholder="Enter Essay Prompt/Topic..." className="w-full h-24 p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none resize-none text-gray-900 dark:text-gray-100" />
                </div>
             )}

             {mode === AppMode.TopicPractice && (
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-gray-700 dark:text-gray-300">Writing Topic</h3>
                    <button 
                      onClick={handleGenerateWritingTopic}
                      disabled={loading}
                      className="text-sm bg-indigo-100 hover:bg-indigo-200 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-2"
                      title="Generate New Topic"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                      New Topic
                    </button>
                  </div>
                  
                  {writingTopic ? (
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-xl border border-indigo-100 dark:border-indigo-800 shadow-sm animate-fade-in">
                      <p className="text-gray-800 dark:text-gray-200 text-lg font-medium leading-relaxed">{writingTopic}</p>
                    </div>
                  ) : (
                    <div className="bg-gray-50 dark:bg-gray-800/50 p-8 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 text-center animate-pulse">
                      <p className="text-gray-500 dark:text-gray-400">Generating topic...</p>
                    </div>
                  )}
                </div>
             )}

             {/* Slang Description */}
             {mode === AppMode.Slang && (
                <div className="bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20 p-6 rounded-xl border border-pink-100 dark:border-pink-900/50 mb-4 animate-fade-in shadow-sm">
                   <h3 className="text-pink-700 dark:text-pink-300 font-bold mb-2 flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                      What is Slang?
                   </h3>
                   <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed text-justify">
                      Slang is highly informal vocabulary, phrases, and expressions not considered part of standard, formal English. Primarily used in speech by specific groups (teens, subcultures, regions) to establish identity, it often includes new meanings for existing words, shortened phrases, or invented terms, and is generally avoided in formal writing or professional contexts.
                   </p>
                </div>
             )}

             <div className="relative group">
                {mode === AppMode.Translator && (
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl blur opacity-10 group-focus-within:opacity-30 transition duration-500"></div>
                )}
                <textarea
                   value={inputText}
                   onChange={(e) => setInputText(e.target.value)}
                   placeholder={mode === AppMode.WordExplorer ? "Enter a word in English or French..." : mode === AppMode.Translator ? `Translate from ${sourceLang === Language.Darija ? 'Darija' : sourceLang} to ${targetLang === Language.Darija ? 'Darija' : targetLang}...` : mode === AppMode.FormalVocab || mode === AppMode.Slang ? "Enter a word or phrase (e.g. 'happy', 'I understand')" : "Enter text..."}
                   className={`relative w-full min-h-[160px] p-5 pb-12 bg-gray-50 dark:bg-gray-800 border ${mode === AppMode.Translator ? 'border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-emerald-500/50' : 'border-gray-200 dark:border-gray-700'} rounded-2xl outline-none resize-none text-lg shadow-inner text-gray-900 dark:text-gray-100 transition-all z-10`}
                 />
                
                {/* Clear Button - Top Right */}
                {inputText && (
                  <button 
                    onClick={() => { setInputText(''); clearResults(); }} 
                    className="absolute top-4 right-4 text-gray-400 hover:text-red-500 p-1 bg-white dark:bg-gray-700 rounded-full shadow-sm transition-colors z-20"
                    title="Clear text"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
                
                {/* Play Button - Bottom Left */}
                {inputText && (
                  <button
                    onClick={() => handlePlayAudio(inputText)}
                    disabled={isAudioLoading}
                    className="absolute bottom-4 left-4 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 p-2 bg-white dark:bg-gray-700 rounded-full shadow-sm transition-colors disabled:opacity-50 z-20"
                    title="Listen to input"
                  >
                    {isAudioLoading ? (
                       <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                       </svg>
                    ) : (
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                       </svg>
                    )}
                  </button>
                )}
             </div>
            
            <div className="flex gap-4 mt-6 relative z-20">
              <button 
                onClick={handleProcess} 
                disabled={loading || (!inputText.trim() && mode !== AppMode.IELTS_Task1)} 
                className={`flex-1 ${mode === AppMode.Translator ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600' : 'bg-emerald-500 hover:bg-emerald-600'} disabled:opacity-50 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-3 text-lg transition-all`}
              >
                {loading ? "Processing..." : mode === AppMode.Translator ? "Translate Text" : isVocabMode(mode) ? "Explore Meaning" : "Generate"}
              </button>

              {isVocabMode(mode) && (
                <div className="flex-none w-1/3 flex gap-0 shadow-lg rounded-xl overflow-hidden">
                  <select
                    value={vocabDifficulty}
                    onChange={(e) => setVocabDifficulty(e.target.value as QuizDifficulty)}
                    className="bg-purple-700 text-white text-sm font-bold text-center outline-none px-2 cursor-pointer hover:bg-purple-800 transition-colors border-r border-purple-500 w-1/2 md:w-auto"
                    disabled={loading}
                  >
                    <option value={QuizDifficulty.Basic}>Basic (A1-A2)</option>
                    <option value={QuizDifficulty.Intermediate}>Interm. (B1-B2)</option>
                    <option value={QuizDifficulty.Advanced}>Adv. (C1-C2)</option>
                  </select>
                  <button
                    onClick={handleGenerateStudyList}
                    disabled={loading}
                    className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold py-4 flex items-center justify-center gap-2 text-lg"
                  >
                    {loading ? (
                      <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                        <span className="hidden sm:inline">Surprise</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
            
            {/* ERROR DISPLAY */}
            {error && <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}

            {/* === RESULT DISPLAY SECTION === */}
            
            {/* 0. Study List Result (Random Vocabulary) */}
            {studyListResult && (
              <div className="mt-6 animate-fade-in">
                <div className="flex items-center gap-3 mb-6">
                   <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg text-purple-600 dark:text-purple-300">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                   </div>
                   <h3 className="text-xl font-bold text-gray-900 dark:text-white">Random Study List ({vocabDifficulty})</h3>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                   {studyListResult.map((item, idx) => (
                      <div key={idx} className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-purple-100 dark:border-purple-900/50 shadow-sm hover:shadow-md transition-shadow">
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-lg font-bold text-purple-700 dark:text-purple-400">{item.term}</span>
                            <span className="text-xs font-bold px-2 py-1 rounded bg-purple-200 dark:bg-purple-800 text-purple-800 dark:text-purple-200">
                              {item.level}
                            </span>
                          </div>
                          <p className="text-gray-700 dark:text-gray-300 mb-3 text-sm leading-relaxed">{item.definition}</p>
                          <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg border border-purple-100 dark:border-purple-900/30 mb-2">
                             <p className="text-gray-500 dark:text-gray-400 italic text-xs">"{item.example}"</p>
                             {item.exampleDarijaArabic && (
                               <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium not-italic mt-1.5 pt-1.5 border-t border-purple-200/50 dark:border-purple-800/50" dir="rtl">✨ {item.exampleDarijaArabic}</p>
                             )}
                          </div>
                          <div className="flex flex-col items-end">
                             <span className="text-emerald-600 dark:text-emerald-400 font-bold text-lg" dir="rtl">{item.translationArabic}</span>
                             <span className="text-emerald-500/80 dark:text-emerald-400/80 text-sm">{item.translationLatin}</span>
                          </div>
                      </div>
                   ))}
                </div>
              </div>
            )}
            
            {/* 14. Topic Practice Result */}
            {writingPracticeResult && (
              <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 animate-fade-in shadow-lg">
                <div className="flex justify-between items-center mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Feedback & Evaluation</h3>
                  <div className="bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-4 py-2 rounded-lg font-bold text-lg">
                    Band {writingPracticeResult.score}
                  </div>
                </div>

                <div className="mb-8">
                  <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">General Feedback</h4>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                    {writingPracticeResult.feedback}
                  </p>
                </div>

                {writingPracticeResult.correctedParagraph && (
                  <div className="mb-8">
                    <h4 className="text-sm font-bold text-green-600 dark:text-green-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                       Corrected Version
                    </h4>
                    <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-100 dark:border-green-800/30">
                       <p className="text-gray-800 dark:text-gray-200 leading-relaxed text-lg">
                          {writingPracticeResult.correctedParagraph}
                       </p>
                    </div>
                  </div>
                )}

                {writingPracticeResult.advancedBand8Version && (
                  <div className="mb-8">
                    <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.381z" clipRule="evenodd" /></svg>
                       Advanced Version (Band 8+)
                    </h4>
                    <div className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-xl border border-purple-100 dark:border-purple-800/30">
                       <p className="text-gray-800 dark:text-gray-200 leading-relaxed text-lg font-serif">
                          {writingPracticeResult.advancedBand8Version}
                       </p>
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-8">
                  {/* Advanced Vocabulary */}
                  <div>
                    <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide mb-4 flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                      Advanced Vocabulary Used/Suggested
                    </h4>
                    <div className="space-y-3">
                      {writingPracticeResult.advancedWords.map((item, idx) => (
                        <div key={idx} className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-lg border border-emerald-100 dark:border-emerald-800/30">
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-lg">{item.word}</span>
                            <div className="flex flex-col items-end gap-1">
                                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-500 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded" dir="rtl">{item.translationArabic}</span>
                                <span className="text-xs text-emerald-600/70 dark:text-emerald-400/70 font-bold">{item.translationLatin}</span>
                            </div>
                          </div>
                          <p className="text-sm text-gray-700 dark:text-gray-300 mb-1"><span className="font-semibold">Meaning:</span> {item.meaning}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-500 italic">"{item.example}"</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Improvements */}
                  <div>
                    <h4 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide mb-4 flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>
                      Specific Improvements
                    </h4>
                    <div className="space-y-3">
                      {writingPracticeResult.suggestions.map((item, idx) => (
                        <div key={idx} className="bg-indigo-50 dark:bg-indigo-900/10 p-3 rounded-lg border border-indigo-100 dark:border-indigo-800/30">
                          <div className="mb-2 pb-2 border-b border-indigo-100 dark:border-indigo-800/30">
                            <span className="text-xs text-red-500 dark:text-red-400 line-through block mb-1">{item.original}</span>
                            <span className="text-sm font-bold text-indigo-700 dark:text-indigo-300 block">{item.improved}</span>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{item.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 1. Translation Result */}
            {transResult && (
              <ResultCard result={transResult} targetLang={targetLang} onPlayAudio={() => handlePlayAudio(transResult.translatedText)} isAudioLoading={isAudioLoading} />
            )}

            {/* 2. Grammar Result */}
            {grammarResult && (
              <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 animate-fade-in">
                <h3 className="text-emerald-600 font-bold mb-3">Corrected Text</h3>
                <p className="text-lg mb-6 pb-4 border-b border-gray-100 dark:border-gray-700 text-gray-800 dark:text-gray-100">{grammarResult.correctedText}</p>
                <h3 className="text-sm font-bold text-gray-500 uppercase mb-2">Explanations</h3>
                <ul className="space-y-2">{grammarResult.explanations?.map((e, i) => <li key={i} className="flex gap-2 text-sm text-gray-600 dark:text-gray-300"><span className="text-emerald-500">•</span> {e}</li>)}</ul>
              </div>
            )}

            {/* 3. Editor Result */}
            {editorResult && (
              <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 animate-fade-in">
                <h3 className="text-indigo-600 font-bold mb-3">Polished Version</h3>
                <div 
                  className="text-lg mb-6 pb-4 border-b border-gray-100 dark:border-gray-700 text-gray-800 dark:text-gray-100 leading-relaxed [&>b]:text-indigo-600 [&>b]:dark:text-indigo-400 [&>b]:bg-indigo-50 [&>b]:dark:bg-indigo-900/40 [&>b]:px-1 [&>b]:rounded"
                  dangerouslySetInnerHTML={{ __html: editorResult.polishedText }}
                />
                <h3 className="text-sm font-bold text-gray-500 uppercase mb-4">Improvements</h3>
                <div className="space-y-4">
                  {editorResult.improvements?.map((imp, i) => (
                    <div key={i} className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800">
                       <div className="flex items-center gap-3 mb-2">
                          <span className="line-through text-red-400 dark:text-red-300/70 text-sm">{imp.original}</span>
                          <span className="text-gray-400">&rarr;</span>
                          <span className="font-bold text-indigo-700 dark:text-indigo-300">{imp.improved}</span>
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                          <p className="text-gray-600 dark:text-gray-400"><span className="font-semibold text-indigo-600 dark:text-indigo-400">Meaning:</span> {imp.meaningEnglish}</p>
                          <p className="text-gray-600 dark:text-gray-400 text-right" dir="rtl"><span className="font-semibold text-emerald-600 dark:text-emerald-400">Translation:</span> {imp.meaningArabic}</p>
                       </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Idiom Result */}
            {idiomResult && (
              <div className="mt-6 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-gray-800 dark:to-gray-800 rounded-xl p-6 border border-amber-200 dark:border-gray-700 animate-fade-in">
                 <div className="grid md:grid-cols-2 gap-6">
                    <div>
                       <span className="text-xs font-bold text-amber-600 uppercase">Meaning (English)</span>
                       <p className="text-gray-800 dark:text-gray-200 font-medium mb-4">{idiomResult.meaningEnglish}</p>
                       <span className="text-xs font-bold text-amber-600 uppercase">Example</span>
                       <p className="text-gray-600 dark:text-gray-400 italic">"{idiomResult.example}"</p>
                    </div>
                    <div className="bg-white dark:bg-gray-900/50 p-4 rounded-lg border border-amber-100 dark:border-gray-700">
                       <span className="text-xs font-bold text-emerald-600 uppercase">Moroccan Darija Equivalent</span>
                       <div className="flex flex-col gap-2 mt-2">
                           <p className="text-2xl text-emerald-700 dark:text-emerald-400 font-bold" dir="rtl">{idiomResult.equivalentArabic}</p>
                           <p className="text-xl text-emerald-600/80 dark:text-emerald-400/80 font-bold">{idiomResult.equivalentLatin}</p>
                       </div>
                       <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                           <p className="text-sm text-gray-600 dark:text-gray-300 font-medium mb-1">Meaning in Darija:</p>
                           <p className="text-sm text-gray-500 dark:text-gray-400" dir="rtl">{idiomResult.meaningDarijaArabic}</p>
                           <p className="text-sm text-gray-500/80 dark:text-gray-400/80 mt-1">{idiomResult.meaningDarijaLatin}</p>
                       </div>
                    </div>
                 </div>
              </div>
            )}

            {/* 5. IELTS Result */}
            {ieltsResult && (
              <div className="mt-6 space-y-6 animate-fade-in">
                 <div className="flex items-center gap-4 bg-gray-900 text-white p-6 rounded-xl shadow-lg">
                    <div className="text-center min-w-[80px]">
                       <span className="block text-4xl font-bold text-emerald-400">{ieltsResult.overallBand}</span>
                       <span className="text-xs text-gray-400 uppercase tracking-widest">Band Score</span>
                    </div>
                    <div className="border-l border-gray-700 pl-4">
                       <p className="text-gray-300 italic">"{ieltsResult.generalFeedback}"</p>
                    </div>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(ieltsResult.breakdown || {}).map(([key, val]) => {
                      const item = val as { score: number; comment: string } | undefined;
                      return item && (
                      <div key={key} className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                         <div className="flex justify-between items-center mb-2">
                           <span className="text-xs font-bold text-gray-500 uppercase">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                           <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-0.5 rounded">{item.score}</span>
                         </div>
                         <p className="text-sm text-gray-600 dark:text-gray-300">{item.comment}</p>
                      </div>
                    )})}
                 </div>
                 <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-xl border border-indigo-100 dark:border-indigo-800">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-2 block">Band 8+ Model Answer</span>
                    <p className="text-gray-800 dark:text-gray-200 whitespace-pre-line leading-relaxed">{ieltsResult.band8Example}</p>
                 </div>
              </div>
            )}

            {/* 6. Word Explorer */}
            {wordResult && (
              <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 animate-fade-in">
                 {/* Main Word Header */}
                 <div className="bg-emerald-600 p-6 text-white relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="flex justify-between items-end">
                           <h2 className="text-5xl font-extrabold tracking-tight">{wordResult.mainWord.word}</h2>
                           <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-bold border border-white/30">{wordResult.mainWord.cefr}</span>
                        </div>
                        <div className="flex flex-col mt-2">
                           <p className="text-emerald-100 text-2xl font-serif" dir="rtl">{wordResult.mainWord.translationArabic}</p>
                           <p className="text-emerald-200/80 text-lg font-serif">{wordResult.mainWord.translationLatin}</p>
                        </div>
                        <p className="mt-4 text-emerald-50 text-lg opacity-90 leading-relaxed max-w-2xl">{wordResult.mainWord.definition}</p>
                        <div className="mt-4 p-3 bg-white/10 rounded-lg border border-white/20 inline-block">
                           <p className="text-white italic text-lg font-serif">"{wordResult.mainWord.example}"</p>
                           {wordResult.mainWord.exampleDarijaArabic && (
                             <p className="text-emerald-200 text-base font-serif mt-1.5 pt-1.5 border-t border-white/10" dir="rtl">✨ {wordResult.mainWord.exampleDarijaArabic}</p>
                           )}
                        </div>
                    </div>
                    <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-emerald-500 rounded-full opacity-50 blur-3xl"></div>
                 </div>

                 <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                       
                       {/* LEFT COLUMN: SYNONYMS */}
                       <div className="space-y-6">
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                             <span className="w-2 h-6 bg-blue-500 rounded-full"></span> Synonyms
                          </h3>
                          
                          {/* Basic Synonyms */}
                          <div>
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 mb-3 uppercase tracking-wider">Basic</h4>
                            <div className="space-y-3">
                              {wordResult.basicSynonyms?.map((syn, i) => (
                                <div key={i} className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                                    <div className="flex justify-between items-center mb-1">
                                      <span className="font-bold text-gray-800 dark:text-gray-200">{syn.word}</span>
                                      <span className="text-xs bg-gray-200 dark:bg-gray-600 px-1.5 rounded">{syn.level}</span>
                                    </div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">{syn.meaningEnglish}</div>
                                    <div className="text-xs text-gray-500 dark:text-gray-500 italic mb-2">"{syn.example}"</div>
                                    {syn.exampleDarijaArabic && (
                                      <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium not-italic mb-2 p-1.5 bg-emerald-50/60 dark:bg-emerald-900/20 rounded border border-emerald-100 dark:border-emerald-800/30" dir="rtl">
                                        ✨ {syn.exampleDarijaArabic}
                                      </div>
                                    )}
                                    <div className="flex flex-col gap-1 mt-2">
                                        <div className="text-sm text-emerald-600 dark:text-emerald-400 text-right font-medium" dir="rtl">{syn.meaningDarijaArabic}</div>
                                        <div className="text-sm text-emerald-600/80 dark:text-emerald-400/80 text-right">{syn.meaningDarijaLatin}</div>
                                    </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Advanced Synonyms */}
                          <div>
                            <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400 mb-3 uppercase tracking-wider">Advanced</h4>
                            <div className="space-y-3">
                              {wordResult.advancedSynonyms?.map((syn, i) => (
                                <div key={i} className="bg-purple-50 dark:bg-purple-900/10 p-3 rounded-lg border border-purple-100 dark:border-purple-900/30">
                                    <div className="flex justify-between items-center mb-1">
                                      <span className="font-bold text-purple-900 dark:text-purple-100">{syn.word}</span>
                                      <span className="text-xs bg-purple-200 dark:bg-purple-800 text-purple-800 dark:text-purple-200 px-1.5 rounded">{syn.level}</span>
                                    </div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">{syn.meaningEnglish}</div>
                                    <div className="text-xs text-gray-500 dark:text-gray-500 italic mb-2">"{syn.example}"</div>
                                    {syn.exampleDarijaArabic && (
                                      <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium not-italic mb-2 p-1.5 bg-emerald-50/60 dark:bg-emerald-900/20 rounded border border-emerald-100 dark:border-emerald-800/30" dir="rtl">
                                        ✨ {syn.exampleDarijaArabic}
                                      </div>
                                    )}
                                    <div className="flex flex-col gap-1 mt-2">
                                        <div className="text-sm text-emerald-600 dark:text-emerald-400 text-right font-medium" dir="rtl">{syn.meaningDarijaArabic}</div>
                                        <div className="text-sm text-emerald-600/80 dark:text-emerald-400/80 text-right">{syn.meaningDarijaLatin}</div>
                                    </div>
                                </div>
                              ))}
                            </div>
                          </div>
                       </div>

                       {/* RIGHT COLUMN: ANTONYMS & PHRASAL VERBS */}
                       <div className="space-y-6">
                          
                           {/* Antonyms */}
                           <div>
                              <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                                <span className="w-2 h-6 bg-red-500 rounded-full"></span> Antonyms
                              </h3>
                              <div className="space-y-3">
                                {wordResult.antonyms?.map((ant, i) => (
                                  <div key={i} className="bg-red-50 dark:bg-red-900/10 p-3 rounded-lg border border-red-100 dark:border-red-900/30">
                                      <div className="flex justify-between items-center mb-1">
                                        <span className="font-bold text-red-800 dark:text-red-200">{ant.word}</span>
                                        <span className="text-xs bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200 px-1.5 rounded">{ant.level}</span>
                                      </div>
                                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">{ant.meaningEnglish}</div>
                                      <div className="text-xs text-gray-500 dark:text-gray-500 italic mb-2">"{ant.example}"</div>
                                      {ant.exampleDarijaArabic && (
                                        <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium not-italic mb-2 p-1.5 bg-emerald-50/60 dark:bg-emerald-900/20 rounded border border-emerald-100 dark:border-emerald-800/30" dir="rtl">
                                          ✨ {ant.exampleDarijaArabic}
                                        </div>
                                      )}
                                      <div className="flex flex-col gap-1 mt-2">
                                          <div className="text-sm text-emerald-600 dark:text-emerald-400 text-right font-medium" dir="rtl">{ant.meaningDarijaArabic}</div>
                                          <div className="text-sm text-emerald-600/80 dark:text-emerald-400/80 text-right">{ant.meaningDarijaLatin}</div>
                                      </div>
                                  </div>
                                ))}
                              </div>
                           </div>
                           
                           {/* Common Phrasal Verbs */}
                           {wordResult.commonPhrasalVerbs && wordResult.commonPhrasalVerbs.length > 0 && (
                             <div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                                  <span className="w-2 h-6 bg-orange-500 rounded-full"></span> Phrasal Verbs
                                </h3>
                                <div className="space-y-3">
                                  {wordResult.commonPhrasalVerbs.map((pv, i) => (
                                    <div key={i} className="bg-orange-50 dark:bg-orange-900/10 p-3 rounded-lg border border-orange-100 dark:border-orange-900/30">
                                        <div className="flex justify-between items-center mb-1">
                                          <span className="font-bold text-orange-800 dark:text-orange-200">{pv.verb}</span>
                                          <span className="text-xs bg-orange-200 dark:bg-orange-800 text-orange-800 dark:text-orange-200 px-1.5 rounded">{pv.level}</span>
                                        </div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">{pv.meaningEnglish}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-500 italic mb-2">"{pv.example}"</div>
                                        {pv.exampleDarijaArabic && (
                                          <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium not-italic mb-2 p-1.5 bg-emerald-50/60 dark:bg-emerald-900/20 rounded border border-emerald-100 dark:border-emerald-800/30" dir="rtl">
                                            ✨ {pv.exampleDarijaArabic}
                                          </div>
                                        )}
                                        <div className="flex flex-col gap-1 mt-2">
                                            <div className="text-sm text-emerald-600 dark:text-emerald-400 text-right font-medium" dir="rtl">{pv.meaningDarijaArabic}</div>
                                            <div className="text-sm text-emerald-600/80 dark:text-emerald-400/80 text-right">{pv.meaningDarijaLatin}</div>
                                        </div>
                                    </div>
                                  ))}
                                </div>
                             </div>
                           )}

                       </div>
                    </div>
                 </div>
              </div>
            )}

            {/* 7. Phrasal Verb Result */}
            {phrasalVerbResult && (
               <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 animate-fade-in">
                  <div className="bg-orange-500 p-6 text-white">
                      <h2 className="text-3xl font-bold">Phrasal Verbs for "{phrasalVerbResult.base}"</h2>
                      <p className="opacity-90 mt-1">Found {phrasalVerbResult.list.length} common phrasal verbs</p>
                  </div>
                  <div className="p-6 grid gap-4 md:grid-cols-2">
                     {phrasalVerbResult.list.map((item, idx) => (
                        <div key={idx} className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                           <div className="flex justify-between items-start mb-2">
                              <h3 className="text-lg font-bold text-orange-600 dark:text-orange-400">{item.verb}</h3>
                              <span className="bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-xs font-bold px-2 py-1 rounded">{item.cefr}</span>
                           </div>
                           <p className="text-gray-700 dark:text-gray-300 mb-2 leading-snug">{item.meaning}</p>
                           <p className="text-gray-500 dark:text-gray-400 italic text-sm mb-3">"{item.example}"</p>
                           {item.exampleDarijaArabic && (
                             <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium not-italic mb-3 p-2 bg-emerald-50/60 dark:bg-emerald-900/20 rounded border border-emerald-100 dark:border-emerald-800/30" dir="rtl">✨ {item.exampleDarijaArabic}</p>
                           )}
                           <div className="border-t border-gray-200 dark:border-gray-600 pt-2 flex flex-col gap-1 text-right">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold" dir="rtl">{item.translationArabic}</span>
                              <span className="text-emerald-600/80 dark:text-emerald-400/80 text-sm">{item.translationLatin}</span>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {/* 8. Formal Vocabulary Result */}
            {formalVocabResult && (
               <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 animate-fade-in">
                  <div className="bg-slate-800 p-6 text-white">
                      <h2 className="text-2xl font-bold flex items-center gap-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                         Formal Alternatives for "{formalVocabResult.input}"
                      </h2>
                      <p className="opacity-80 mt-1 text-sm">Professional and Academic Upgrades</p>
                  </div>
                  <div className="p-6 grid gap-4 md:grid-cols-2">
                     {formalVocabResult.alternatives.map((item, idx) => (
                        <div key={idx} className="bg-gray-50 dark:bg-gray-700/30 p-5 rounded-xl border-l-4 border-slate-600 dark:border-slate-500 shadow-sm hover:shadow-md transition-all">
                           <div className="flex justify-between items-start mb-2">
                              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">{item.word}</h3>
                              <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold px-2 py-1 rounded uppercase">{item.context}</span>
                           </div>
                           <p className="text-gray-700 dark:text-gray-300 mb-2 text-sm">{item.definition}</p>
                           <p className="text-gray-500 dark:text-gray-400 italic text-xs mb-3 border-t border-gray-200 dark:border-gray-600 pt-2">"{item.example}"</p>
                           {item.exampleDarijaArabic && (
                             <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium not-italic mb-3 p-2 bg-emerald-50/60 dark:bg-emerald-900/20 rounded border border-emerald-100 dark:border-emerald-800/30" dir="rtl">✨ {item.exampleDarijaArabic}</p>
                           )}
                           <div className="flex flex-col gap-1 text-right">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold" dir="rtl">{item.translationArabic}</span>
                              <span className="text-emerald-600/80 dark:text-emerald-400/80 text-sm">{item.translationLatin}</span>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {/* 9. Slang Result */}
            {slangResult && (
               <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 animate-fade-in">
                  <div className="bg-pink-600 p-6 text-white">
                      <h2 className="text-2xl font-bold flex items-center gap-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" /></svg>
                         Slang & Informal for "{slangResult.input}"
                      </h2>
                      <p className="opacity-80 mt-1 text-sm">Casual Expressions & Street Language</p>
                  </div>
                  <div className="p-6 grid gap-4 md:grid-cols-2">
                     {slangResult.alternatives.map((item, idx) => (
                        <div key={idx} className="bg-pink-50 dark:bg-pink-900/10 p-5 rounded-xl border border-pink-100 dark:border-pink-900/30 shadow-sm hover:shadow-md transition-all relative">
                           <div className="flex justify-between items-start mb-2">
                              <h3 className="text-xl font-extrabold text-pink-700 dark:text-pink-400">{item.term}</h3>
                              <span className="bg-pink-100 dark:bg-pink-900/50 text-pink-800 dark:text-pink-300 text-xs font-bold px-2 py-1 rounded-full">{item.region}</span>
                           </div>
                           <p className="text-gray-700 dark:text-gray-300 mb-2 text-sm"><span className="font-semibold text-gray-900 dark:text-gray-100">Meaning:</span> {item.meaning}</p>
                           <p className="text-gray-500 dark:text-gray-400 italic text-xs mb-3">"{item.example}"</p>
                           {item.exampleDarijaArabic && (
                             <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium not-italic mb-3 p-2 bg-emerald-50/60 dark:bg-emerald-900/20 rounded border border-emerald-100 dark:border-emerald-800/30" dir="rtl">✨ {item.exampleDarijaArabic}</p>
                           )}
                           <div className="flex flex-col gap-1 text-right">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold text-lg" dir="rtl">{item.translationArabic}</span>
                              <span className="text-emerald-600/80 dark:text-emerald-400/80 text-sm">{item.translationLatin}</span>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            )}
             
          </div>
          )}
        </div>
      </main>
      
      {/* Footer / Copyright */}
      {mode !== AppMode.Chat && (
        <div className="text-center py-6 text-gray-400 dark:text-gray-600 text-sm relative z-10 shrink-0">
          &copy; {new Date().getFullYear()} DariFlow. Built with Gemini AI.
        </div>
      )}
    </div>
  );
};

export default App;