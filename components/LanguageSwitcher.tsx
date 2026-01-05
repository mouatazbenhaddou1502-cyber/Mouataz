import React from 'react';
import { Language } from '../types';

interface LanguageSwitcherProps {
  sourceLang: Language;
  targetLang: Language;
  onSwap: () => void;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ sourceLang, targetLang, onSwap }) => {
  return (
    <div className="flex items-center justify-center gap-6 mb-6">
      <div className="flex flex-col items-center gap-1 transition-transform hover:scale-105">
        <div className="w-16 h-16 rounded-full overflow-hidden shadow-md border-2 border-white dark:border-gray-700 relative">
          <img 
            src={sourceLang === Language.Darija ? "https://flagcdn.com/w160/ma.png" : "https://flagcdn.com/w160/us.png"} 
            alt={sourceLang}
            className="w-full h-full object-cover"
          />
        </div>
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1 uppercase tracking-wide">
          {sourceLang === Language.Darija ? 'Darija' : 'English'}
        </span>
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

      <div className="flex flex-col items-center gap-1 transition-transform hover:scale-105">
        <div className="w-16 h-16 rounded-full overflow-hidden shadow-md border-2 border-white dark:border-gray-700 relative">
          <img 
             src={targetLang === Language.Darija ? "https://flagcdn.com/w160/ma.png" : "https://flagcdn.com/w160/us.png"} 
             alt={targetLang}
             className="w-full h-full object-cover"
          />
        </div>
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1 uppercase tracking-wide">
          {targetLang === Language.Darija ? 'Darija' : 'English'}
        </span>
      </div>
    </div>
  );
};