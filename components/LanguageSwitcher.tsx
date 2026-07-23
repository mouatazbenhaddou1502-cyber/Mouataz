import React from 'react';
import { Language } from '../types';

interface LanguageSwitcherProps {
  sourceLang: Language;
  targetLang: Language;
  onSwap: () => void;
  onChangeSource: (lang: Language) => void;
  onChangeTarget: (lang: Language) => void;
}

const getFlagSrc = (lang: Language) => {
  if (lang === Language.Darija) return "https://flagcdn.com/w160/ma.png";
  if (lang === Language.French) return "https://flagcdn.com/w160/fr.png";
  return "https://flagcdn.com/w160/us.png"; // English
};

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ sourceLang, targetLang, onSwap, onChangeSource, onChangeTarget }) => {
  const languages = [Language.Darija, Language.English, Language.French];
  
  return (
    <div className="flex items-center justify-center gap-6 mb-6">
      <div className="flex flex-col items-center gap-1">
        <div className="w-16 h-16 rounded-full overflow-hidden shadow-md border-2 border-white dark:border-gray-700 relative mb-1">
          <img 
            src={getFlagSrc(sourceLang)} 
            alt={sourceLang}
            className="w-full h-full object-cover"
          />
        </div>
        <select 
          value={sourceLang}
          onChange={(e) => onChangeSource(e.target.value as Language)}
          className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide bg-transparent border-none focus:ring-0 cursor-pointer text-center"
        >
          {languages.map(lang => (
            <option key={lang} value={lang}>{lang === Language.Darija ? 'Darija' : lang}</option>
          ))}
        </select>
      </div>
      
      <button 
        onClick={onSwap}
        className="p-3 rounded-full bg-white dark:bg-gray-800 shadow-md hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-100 dark:border-gray-700 text-emerald-500 transition-all active:rotate-180 duration-300 z-10"
        aria-label="Swap languages"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
        </svg>
      </button>

      <div className="flex flex-col items-center gap-1">
        <div className="w-16 h-16 rounded-full overflow-hidden shadow-md border-2 border-white dark:border-gray-700 relative mb-1">
          <img 
             src={getFlagSrc(targetLang)} 
             alt={targetLang}
             className="w-full h-full object-cover"
          />
        </div>
        <select 
          value={targetLang}
          onChange={(e) => onChangeTarget(e.target.value as Language)}
          className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide bg-transparent border-none focus:ring-0 cursor-pointer text-center"
        >
          {languages.map(lang => (
            <option key={lang} value={lang}>{lang === Language.Darija ? 'Darija' : lang}</option>
          ))}
        </select>
      </div>
    </div>
  );
};