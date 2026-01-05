import React from 'react';
import { TranslationResponse, Language } from '../types';

interface ResultCardProps {
  result: TranslationResponse | null;
  targetLang: Language;
  onPlayAudio: () => void;
  isAudioLoading: boolean;
}

export const ResultCard: React.FC<ResultCardProps> = ({ 
  result, 
  targetLang, 
  onPlayAudio,
  isAudioLoading 
}) => {
  if (!result) return null;

  return (
    <div className="mt-6 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/30 rounded-xl p-6 border border-emerald-100 dark:border-emerald-800 animate-fade-in shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Translation</h3>
        <button 
          onClick={onPlayAudio}
          disabled={isAudioLoading}
          className={`p-2 rounded-full transition-colors ${isAudioLoading ? 'bg-emerald-200 cursor-wait' : 'hover:bg-emerald-200/50 text-emerald-700 dark:text-emerald-400'}`}
          title="Listen"
        >
          {isAudioLoading ? (
            <svg className="animate-spin h-5 w-5 text-emerald-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          )}
        </button>
      </div>

      <div className="text-xl md:text-3xl text-gray-900 dark:text-white font-medium mb-4 min-h-[2rem] leading-relaxed" dir={targetLang === Language.Darija ? "rtl" : "ltr"}>
        {result.translatedText}
      </div>

      {result.transliteration && (
        <div className="bg-white/60 dark:bg-black/20 p-3 rounded-lg border border-emerald-100 dark:border-emerald-800/50">
           <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold block mb-1">LATIN (CHAT-DARIJA)</span>
           <p className="text-lg text-gray-800 dark:text-gray-200 font-medium font-mono tracking-wide">{result.transliteration}</p>
        </div>
      )}
    </div>
  );
};