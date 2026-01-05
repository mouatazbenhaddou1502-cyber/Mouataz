import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { ResultCard } from './components/ResultCard';
import { HighlightableText } from './components/HighlightableText';
import { Language, TranslationResponse, GrammarResponse, EditorResponse, IdiomResponse, IELTSResponse, WordDetailsResponse, PhrasalVerbLookupResponse, AppMode, Complexity, QuizDifficulty, QuizQuestion, GrammarLessonResponse, IELTSReadingTestResponse, IELTSSection, QuizResponse } from './types';
import { translateText, checkGrammar, improveWriting, explainIdiom, evaluateIELTSTask1, evaluateIELTSTask2, exploreWord, lookupPhrasalVerbs, playTextToSpeech, generateQuiz, generateGrammarLesson, generateIELTSReadingTest } from './services/geminiService';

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
  "Basic Expressions vs Native Speaker Expressions"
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
  const [targetLang, setTargetLang] = useState<Language>(Language.English);
  const [complexity, setComplexity] = useState<Complexity>(Complexity.Standard);
  
  const [inputText, setInputText] = useState('');
  const [ieltsPrompt, setIeltsPrompt] = useState(''); 
  const [ieltsImage, setIeltsImage] = useState<{ data: string, mimeType: string } | null>(null);
  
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

  // Grammar Guide State
  const [grammarGuideLevel, setGrammarGuideLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [selectedGrammarTopic, setSelectedGrammarTopic] = useState<string | null>(null);
  const [grammarLesson, setGrammarLesson] = useState<GrammarLessonResponse | null>(null);

  // Practice & Quiz State
  const [quizTopic, setQuizTopic] = useState<string>(GRAMMAR_TOPICS[0]);
  const [quizDifficulty, setQuizDifficulty] = useState<QuizDifficulty>(QuizDifficulty.Basic);
  const [quizData, setQuizData] = useState<QuizResponse | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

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
    AppMode.GrammarGuide
  ].includes(m);
  
  const isVocabMode = (m: AppMode) => [
    AppMode.WordExplorer, 
    AppMode.Idioms, 
    AppMode.PhrasalVerbs
  ].includes(m);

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

  const clearResults = () => {
    setTransResult(null);
    setGrammarResult(null);
    setEditorResult(null);
    setIdiomResult(null);
    setIeltsResult(null);
    setWordResult(null);
    setPhrasalVerbResult(null);
    setError(null);
  };

  const handleProcess = useCallback(async () => {
    if (!inputText.trim() && mode !== AppMode.IELTS_Task1 && mode !== AppMode.GrammarGuide && mode !== AppMode.IELTS_Reading && mode !== AppMode.Practice) return;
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
      } else if (mode === AppMode.WordExplorer) {
         const res = await exploreWord(inputText, Language.English);
         setWordResult(res);
      } else if (mode === AppMode.PhrasalVerbs) {
         const res = await lookupPhrasalVerbs(inputText);
         setPhrasalVerbResult(res);
      }
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [inputText, ieltsPrompt, ieltsImage, sourceLang, targetLang, mode, complexity]);

  const handleStartQuiz = async () => {
    setLoading(true);
    setError(null);
    setQuizData(null);
    setQuizAnswers({});
    setQuizSubmitted(false);

    try {
       const res = await generateQuiz(quizTopic, quizDifficulty);
       setQuizData(res);
    } catch (err: any) {
       console.error(err);
       setError("Failed to generate quiz. Please try again.");
    } finally {
       setLoading(false);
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

  const handleModeChange = (newMode: AppMode) => {
     setMode(newMode);
     setInputText('');
     setIeltsPrompt('');
     setIeltsImage(null);
     clearResults();
     setGrammarLesson(null);
     setSelectedGrammarTopic(null);
     setReadingTest(null);
     setReadingTestSubmitted(false);
     setQuizData(null);
  };

  const MainTabButton = ({ isActive, onClick, label, icon }: { isActive: boolean, onClick: () => void, label: string, icon: React.ReactNode }) => (
    <button onClick={onClick} className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 border-b-2 ${isActive ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-900/20' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
      {icon}<span>{label}</span>
    </button>
  );

  const SubTabButton = ({ id, label }: { id: AppMode, label: string }) => (
     <button onClick={() => handleModeChange(id)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex-1 md:flex-none text-center whitespace-nowrap ${mode === id ? 'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 shadow-sm ring-1 ring-emerald-200 dark:ring-emerald-800' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800/50'}`}>
       {label}
     </button>
  );

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-800 dark:text-gray-200 pb-10 relative overflow-hidden transition-colors duration-300">
      <div className="bg-blob w-[500px] h-[500px] bg-green-200 dark:bg-emerald-900 rounded-full -top-20 -right-20 animate-pulse"></div>
      <div className="bg-blob w-[400px] h-[400px] bg-blue-200 dark:bg-blue-900 rounded-full top-40 -left-20 animate-pulse delay-700"></div>
      
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      
      <main className="flex-1 container mx-auto px-4 pt-8 max-w-5xl relative z-10">
        
        {/* Navigation Tabs */}
        <div className="bg-white dark:bg-gray-900 rounded-t-2xl shadow-sm border border-b-0 border-gray-200 dark:border-gray-800 flex overflow-x-auto scrollbar-hide transition-colors">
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
            isActive={mode === AppMode.IELTS_Reading} onClick={() => handleModeChange(AppMode.IELTS_Reading)} label="IELTS Reading" 
            icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
          />
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-b-2xl shadow-xl border border-gray-100 dark:border-gray-800 p-6 min-h-[400px] transition-colors">
          
          {/* Sub-Navigations */}
          {isWritingMode(mode) && (
            <div className="flex flex-col md:flex-row gap-2 mb-6 p-1.5 bg-gray-100 dark:bg-gray-800 rounded-xl overflow-x-auto">
               <SubTabButton id={AppMode.Grammar} label="Grammar Check" />
               <SubTabButton id={AppMode.Editor} label="Smart Editor" />
               <SubTabButton id={AppMode.IELTS_Task1} label="IELTS Task 1" />
               <SubTabButton id={AppMode.IELTS_Task2} label="IELTS Task 2" />
               <SubTabButton id={AppMode.GrammarGuide} label="Grammar Guide" />
            </div>
          )}
           {isVocabMode(mode) && (
            <div className="flex flex-col md:flex-row gap-2 mb-6 p-1.5 bg-gray-100 dark:bg-gray-800 rounded-xl">
               <SubTabButton id={AppMode.WordExplorer} label="Word Explorer" />
               <SubTabButton id={AppMode.Idioms} label="Idioms & Phrases" />
               <SubTabButton id={AppMode.PhrasalVerbs} label="Phrasal Verbs" />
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
                <LanguageSwitcher sourceLang={sourceLang} targetLang={targetLang} onSwap={handleSwapLanguages} />
             </div>
          )}

          {/* === PRACTICE & QUIZ === */}
          {mode === AppMode.Practice && (
            <div className="animate-fade-in">
              {!quizData ? (
                 <div className="max-w-xl mx-auto space-y-8 py-10">
                    <div className="text-center">
                       <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Practice & Quiz</h2>
                       <p className="text-gray-500 dark:text-gray-400">Test your English skills with AI-generated quizzes.</p>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-800 p-8 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-6 shadow-sm">
                       {/* Topic Selection */}
                       <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Select Topic</label>
                          <select 
                            value={quizTopic} 
                            onChange={(e) => setQuizTopic(e.target.value)} 
                            className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                          >
                            {GRAMMAR_TOPICS.map(topic => <option key={topic} value={topic}>{topic}</option>)}
                          </select>
                       </div>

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
                         className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex justify-center items-center gap-2"
                       >
                         {loading ? <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span> : 'Start Quiz'}
                       </button>
                    </div>
                 </div>
              ) : (
                <div className="max-w-3xl mx-auto">
                   <div className="flex justify-between items-center mb-6">
                      <button onClick={() => setQuizData(null)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 font-medium flex items-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" /></svg>
                        Exit Quiz
                      </button>
                      <div className="text-sm font-bold text-gray-500 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">
                         {quizTopic} • {quizDifficulty}
                      </div>
                   </div>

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

                   {!quizSubmitted && (
                     <div className="mt-8 flex justify-end">
                        <button 
                           onClick={() => setQuizSubmitted(true)}
                           disabled={Object.keys(quizAnswers).length < quizData.questions.length}
                           className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 px-10 rounded-xl shadow-lg transition-all"
                        >
                           Submit Quiz
                        </button>
                     </div>
                   )}
                   
                   {quizSubmitted && (
                      <div className="mt-8 p-6 bg-gray-900 text-white rounded-xl text-center shadow-lg">
                         <h3 className="text-2xl font-bold mb-2">Quiz Complete!</h3>
                         <p className="text-xl">Your Score: <span className="text-emerald-400 font-bold">{Object.keys(quizAnswers).filter(idx => quizAnswers[parseInt(idx)] === quizData.questions[parseInt(idx)].correctAnswer).length}</span> / {quizData.questions.length}</p>
                         <button onClick={handleStartQuiz} className="mt-6 bg-white text-gray-900 font-bold py-3 px-6 rounded-lg hover:bg-gray-100 transition-colors">
                            Take Another Quiz
                         </button>
                      </div>
                   )}
                </div>
              )}
            </div>
          )}

          {/* === IELTS READING === */}
          {mode === AppMode.IELTS_Reading && (
            <div className="animate-fade-in space-y-8">
              {!readingTest && !loading && (
                  <div className="bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-900/20 dark:to-gray-800 rounded-2xl p-6 border border-indigo-100 dark:border-indigo-800 shadow-sm text-center">
                      <h2 className="text-2xl font-bold text-indigo-900 dark:text-indigo-100 mb-4">IELTS Academic Reading Practice</h2>
                      <p className="text-gray-700 dark:text-gray-300 mb-6">Generates a complete 3-section Academic Reading Test (40 questions).</p>
                      <button onClick={handleGenerateIELTSReadingTest} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all">Generate Full Mock Test</button>
                  </div>
              )}
              {loading && !readingTest && (
                 <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-16 h-16 border-4 border-indigo-200 dark:border-indigo-900 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
                    <h3 className="text-xl font-bold">Generating Full Mock Test...</h3>
                    <p className="text-sm text-gray-500 mt-2">Generating 3 distinct sections. This may take 20-30 seconds.</p>
                 </div>
              )}
              {readingTest && (
                <div className="flex flex-col h-[80vh]">
                   {/* Simplified Reading View for Brevity - Real imp would be split screen */}
                   <div className="flex justify-between items-center mb-4">
                     <button onClick={() => setReadingTest(null)} className="text-sm font-bold text-gray-500">&larr; Exit</button>
                     <div className="flex gap-2">
                       {readingTest.sections.map((s, i) => <button key={i} onClick={() => setActiveSectionIndex(i)} className={`px-3 py-1 rounded ${activeSectionIndex === i ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-700'}`}>Section {s.sectionNumber}</button>)}
                     </div>
                   </div>
                   <div className="flex-1 flex gap-6 overflow-hidden">
                      <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-800 p-6 rounded-xl">
                         <h2 className="text-xl font-bold mb-4">{readingTest.sections[activeSectionIndex].title}</h2>
                         <HighlightableText content={readingTest.sections[activeSectionIndex].passage} onContentChange={updatePassageContent} />
                      </div>
                      <div className="flex-1 overflow-y-auto pr-2">
                         {readingTest.sections[activeSectionIndex].questions?.map(q => (
                           <div key={q.id} className="bg-white dark:bg-gray-800 p-4 mb-4 rounded-xl border border-gray-200 dark:border-gray-700">
                              <div className="flex justify-between items-start mb-2">
                                <span className="font-bold text-gray-500 block mb-1">Question {q.id}</span>
                                {q.instruction && (
                                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-1 rounded border border-emerald-100 dark:border-emerald-800">
                                    {q.instruction}
                                  </span>
                                )}
                              </div>
                              <HighlightableText className="text-lg font-medium mb-2" content={q.questionText} onContentChange={(nc) => updateQuestionText(q.id, nc)} tagName="div" />
                              {q.options && q.options.length > 0 ? (
                                <div className="space-y-2">{q.options.map(opt => <label key={opt} className="flex gap-2 cursor-pointer"><input type="radio" name={`q${q.id}`} checked={readingUserAnswers[q.id] === opt} onChange={() => setReadingUserAnswers({...readingUserAnswers, [q.id]: opt})} /><span>{opt}</span></label>)}</div>
                              ) : <input type="text" className="w-full p-2 border rounded" placeholder="Answer..." value={readingUserAnswers[q.id]||''} onChange={e => setReadingUserAnswers({...readingUserAnswers, [q.id]: e.target.value})} />}
                              {readingTestSubmitted && (
                                <div className={`mt-2 p-2 text-sm rounded ${readingUserAnswers[q.id]?.toLowerCase() === q.correctAnswer.toLowerCase() ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                  Answer: {q.correctAnswer} <br/> {q.explanation}
                                </div>
                              )}
                           </div>
                         ))}
                         {!readingTestSubmitted && activeSectionIndex === 2 && (
                           <button onClick={() => setReadingTestSubmitted(true)} className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold">Submit Test</button>
                         )}
                      </div>
                   </div>
                </div>
              )}
            </div>
          )}

          {/* === MAIN INPUT AREA FOR OTHER MODES === */}
          {mode !== AppMode.GrammarGuide && mode !== AppMode.IELTS_Reading && mode !== AppMode.Practice && (
          <div className="space-y-4">
             {/* Mode Specific Inputs */}
             {mode === AppMode.IELTS_Task1 && (
                <div className="relative border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-6 text-center">
                   <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                   <div className="flex flex-col items-center gap-2">
                     {ieltsImage ? <span className="text-green-600 font-bold">Image Loaded!</span> : <span className="text-gray-500">Upload Chart/Graph</span>}
                   </div>
                </div>
             )}
             {mode === AppMode.IELTS_Task2 && (
                <textarea value={ieltsPrompt} onChange={(e) => setIeltsPrompt(e.target.value)} placeholder="Enter Essay Prompt/Topic..." className="w-full h-24 p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none resize-none" />
             )}

             <div className="relative">
               <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Enter text..."
                  className="w-full min-h-[160px] p-5 pb-12 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none resize-none text-lg shadow-inner text-gray-900 dark:text-gray-100"
                />
                
                {/* Clear Button - Top Right */}
                {inputText && (
                  <button 
                    onClick={() => { setInputText(''); clearResults(); }} 
                    className="absolute top-4 right-4 text-gray-400 hover:text-red-500 p-1 bg-white dark:bg-gray-700 rounded-full shadow-sm transition-colors"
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
                    className="absolute bottom-4 left-4 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 p-2 bg-white dark:bg-gray-700 rounded-full shadow-sm transition-colors disabled:opacity-50"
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
            
            <button onClick={handleProcess} disabled={loading} className="w-full mt-6 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-3 text-lg">
              {loading ? "Processing..." : "Generate"}
            </button>
            
            {/* ERROR DISPLAY */}
            {error && <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}

            {/* === RESULT DISPLAY SECTION === */}
            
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
                       <p className="text-2xl text-emerald-700 dark:text-emerald-400 font-bold my-2" dir="rtl">{idiomResult.equivalent}</p>
                       <p className="text-sm text-gray-500 dark:text-gray-400" dir="rtl">{idiomResult.meaningDarija}</p>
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
                        <p className="text-emerald-100 text-2xl mt-2 font-serif" dir="rtl">{wordResult.mainWord.translation}</p>
                        <p className="mt-4 text-emerald-50 text-lg opacity-90 leading-relaxed max-w-2xl">{wordResult.mainWord.definition}</p>
                        <div className="mt-4 p-3 bg-white/10 rounded-lg border border-white/20 inline-block">
                           <p className="text-white italic text-lg font-serif">"{wordResult.mainWord.example}"</p>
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
                                    <div className="text-sm text-emerald-600 dark:text-emerald-400 text-right font-medium" dir="rtl">{syn.meaningDarija}</div>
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
                                    <div className="text-sm text-emerald-600 dark:text-emerald-400 text-right font-medium" dir="rtl">{syn.meaningDarija}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                       </div>

                       {/* RIGHT COLUMN: ANTONYMS */}
                       <div>
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-6">
                             <span className="w-2 h-6 bg-red-500 rounded-full"></span> Antonyms
                          </h3>
                          <div className="space-y-3">
                              {wordResult.antonyms?.map((ant, i) => (
                                <div key={i} className="bg-red-50 dark:bg-red-900/10 p-4 rounded-xl border border-red-100 dark:border-red-900/30 transition-all hover:translate-x-1">
                                    <div className="flex justify-between items-center mb-2">
                                      <h4 className="text-lg font-bold text-red-700 dark:text-red-400">{ant.word}</h4>
                                      <span className="text-xs bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200 px-2 py-0.5 rounded font-bold">{ant.level}</span>
                                    </div>
                                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-2 leading-relaxed">{ant.meaningEnglish}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 italic mb-2">"{ant.example}"</p>
                                    <p className="text-emerald-600 dark:text-emerald-400 text-sm text-right font-bold" dir="rtl">{ant.meaningDarija}</p>
                                </div>
                              ))}
                          </div>
                       </div>
                    </div>

                    {/* BOTTOM SECTION: PHRASAL VERBS */}
                    {wordResult.commonPhrasalVerbs && wordResult.commonPhrasalVerbs.length > 0 && (
                      <div className="pt-8 border-t border-gray-100 dark:border-gray-700">
                         <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-6">
                            <span className="w-2 h-6 bg-amber-500 rounded-full"></span> Common Phrasal Verbs
                         </h3>
                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {wordResult.commonPhrasalVerbs?.map((pv, i) => (
                              <div key={i} className="bg-amber-50 dark:bg-amber-900/10 p-4 rounded-xl border border-amber-100 dark:border-amber-900/30 hover:shadow-md transition-all">
                                 <div className="flex justify-between items-center mb-2">
                                    <span className="font-bold text-amber-800 dark:text-amber-200 text-lg">{pv.verb}</span>
                                    <span className="text-xs bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 px-2 py-0.5 rounded">{pv.level}</span>
                                 </div>
                                 <p className="text-sm text-gray-800 dark:text-gray-200 mb-2 h-10 overflow-y-auto">{pv.meaningEnglish}</p>
                                 <p className="text-sm text-gray-500 dark:text-gray-400 italic mb-3 text-xs">"{pv.example}"</p>
                                 <p className="text-emerald-600 dark:text-emerald-400 text-sm text-right font-bold" dir="rtl">{pv.meaningDarija}</p>
                              </div>
                            ))}
                         </div>
                      </div>
                    )}
                 </div>
              </div>
            )}

            {/* 7. Phrasal Verbs Lookup */}
            {phrasalVerbResult && (
              <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 animate-fade-in">
                 <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Phrasal Verbs with "{phrasalVerbResult.base}"</h3>
                 <div className="grid gap-4">
                    {phrasalVerbResult.list?.map((item, i) => (
                      <div key={i} className="p-4 bg-gray-50 dark:bg-gray-700/30 rounded-lg border border-gray-100 dark:border-gray-700">
                         <div className="flex justify-between items-center mb-1">
                            <h4 className="text-lg font-bold text-emerald-600">{item.verb}</h4>
                            <span className="text-xs bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded text-gray-600 dark:text-gray-300">{item.cefr}</span>
                         </div>
                         <p className="text-gray-800 dark:text-gray-200 font-medium mb-1">{item.meaning}</p>
                         <p className="text-gray-500 dark:text-gray-400 text-sm italic">"{item.example}"</p>
                         <p className="text-emerald-600 dark:text-emerald-400 text-sm mt-2 text-right font-bold" dir="rtl">{item.translation}</p>
                      </div>
                    ))}
                 </div>
              </div>
            )}
            
          </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;