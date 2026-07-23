import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Language, Complexity, TranslationResponse, GrammarResponse, EditorResponse, IdiomResponse, IELTSResponse, WordDetailsResponse, PhrasalVerbLookupResponse, QuizResponse, QuizDifficulty, IELTSGuideResponse, IELTSReadingTestResponse, IELTSSection, StudyListItem, ImageQuizItem, IELTSVocabResponse, ReadingStudioResponse, ImageDescriptionResponse, FormalVocabResponse, SlangResponse, IELTSTask1PromptResponse, TopicPracticeResponse } from "../types";
import { decodeBase64Audio, decodeAudioData } from "./audioUtils";

const ai = {
  models: {
    generateContent: async (payload: any) => {
      const res = await fetch('/api/gemini/generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(`API error: ${res.status} ${res.statusText} ${errData ? JSON.stringify(errData) : ''}`);
      }
      return await res.json();
    }
  }
};

const cleanJson = (text: string | undefined): string => {
  if (!text) return '{}';
  try {
    let cleaned = text.trim();
    // 1. Try code block match first (most reliable)
    const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (codeBlockMatch && codeBlockMatch[1]) {
      cleaned = codeBlockMatch[1].trim();
    }

    // 2. Find start of JSON
    const firstBrace = cleaned.indexOf('{');
    const firstBracket = cleaned.indexOf('[');
    
    if (firstBrace === -1 && firstBracket === -1) {
      console.warn("No JSON brackets found in response:", cleaned);
      return '{}';
    }

    // Determine if array or object
    const isArray = firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace);
    const startIdx = isArray ? firstBracket : firstBrace;
    const endChar = isArray ? ']' : '}';

    // Find the last occurrence of the end char
    const lastIdx = cleaned.lastIndexOf(endChar);
    let finalJson = cleaned;
    if (lastIdx > startIdx) {
      finalJson = cleaned.substring(startIdx, lastIdx + 1);
    } else {
      finalJson = cleaned.substring(startIdx);
    }
    
    // Test if valid
    try {
      JSON.parse(finalJson);
      return finalJson;
    } catch(err) {
      // If it fails (e.g. unterminated string or bad control characters)
      // 1. Replace newlines with spaces
      let patched = finalJson.replace(/\n/g, ' ').replace(/\r/g, '');
      try {
        JSON.parse(patched);
        return patched;
      } catch(e2) {
        // 2. Try closing an unterminated string/object
        try {
          JSON.parse(patched + '"}');
          return patched + '"}';
        } catch(e3) {
          try {
            JSON.parse(patched + '"]}');
            return patched + '"]}';
          } catch(e4) {
            return finalJson; // Give up, return original so the caller throws real error
          }
        }
      }
    }
  } catch (e) {
    console.error("Error cleaning JSON:", e);
    return '{}';
  }
};

export const translateText = async (text: string, from: Language, to: Language, complexity: Complexity): Promise<TranslationResponse> => {
  if (!text.trim()) return { translatedText: '' };
  
  const styleInstruction = complexity === Complexity.Advanced 
    ? "formal, eloquent, and professional, using advanced vocabulary and sophisticated phrasing" 
    : "natural, clear, and standard, suitable for everyday communication";

  const prompt = `
    Act as a professional linguistic expert. Translate the following input from ${from} to ${to}.
    
    Style Requirement: ${styleInstruction}.
    
    STRICT RULES:
    1. Provide an EXACT and EXCELLENT translation of the meaning.
    2. ABSOLUTELY NO explanations, no notes, no "Here is the translation". Just the translated content.
    3. If translating TO Moroccan Darija:
       - 'translatedText' field MUST be in Arabic Script.
       - 'transliteration' field MUST be in Latin Script (Chat-Darija).
    4. If translating TO English:
       - 'transliteration' field must be null.

    Input: "${text}"
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', 
    contents: prompt,
    config: { 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
          translatedText: { type: Type.STRING, description: "The direct translation in the target language script." }, 
          transliteration: { type: Type.STRING, description: "Latin transliteration for Darija only, otherwise null." } 
        },
        required: ["translatedText"]
      } 
    }
  });
  const res = JSON.parse(cleanJson(response.text)) as TranslationResponse;
  if (res.transliteration === 'null') res.transliteration = undefined;
  return res;
};

export const checkGrammar = async (text: string): Promise<GrammarResponse> => {
  const prompt = `Check grammar (English or Darija).\n1. Fix errors.\n2. Explain corrections.\nInput: "${text}"`;
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { correctedText: { type: Type.STRING }, explanations: { type: Type.ARRAY, items: { type: Type.STRING } } } } }
  });
  return JSON.parse(cleanJson(response.text));
};

export const improveWriting = async (text: string): Promise<EditorResponse> => {
  const prompt = `
    Act as a professional editor. Rewrite the following text to make it sound Advanced and Professional.
    
    CRITICAL INSTRUCTION FOR "polishedText":
    - You MUST wrap every word or phrase you changed, upgraded, or improved in <b>...</b> tags. 
    - Example: "The movie was <b>exceptional</b> and <b>visually stunning</b>." (Instead of "The movie was good and looked nice")

    CRITICAL INSTRUCTION FOR "improvements":
    - For every <b>bolded</b> change, provide:
      1. The original word/phrase.
      2. The new improved word/phrase.
      3. Meaning in English.
      4. Meaning in Arabic (Standard or Darija).

    Input: "${text}"
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', contents: prompt,
    config: { 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
          polishedText: { type: Type.STRING, description: "Polished text with changes wrapped in <b> tags." }, 
          improvements: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: {
                 original: { type: Type.STRING },
                 improved: { type: Type.STRING },
                 meaningEnglish: { type: Type.STRING },
                 meaningArabic: { type: Type.STRING }
              } 
            } 
          } 
        } 
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const explainIdiom = async (text: string, targetLang: Language): Promise<IdiomResponse> => {
  const prompt = `Explain idiom: "${text}".\nReturn JSON: meaningEnglish, meaningDarijaArabic (Arabic script), meaningDarijaLatin (Latin script / Arabizi), equivalentArabic (Darija equivalent in Arabic script), equivalentLatin (Darija equivalent in Latin script), example (English), exampleDarijaArabic (Example translation in Moroccan Darija Arabic script).`;
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', contents: prompt,
    config: { 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
          meaningEnglish: { type: Type.STRING }, 
          meaningDarijaArabic: { type: Type.STRING }, 
          meaningDarijaLatin: { type: Type.STRING }, 
          equivalentArabic: { type: Type.STRING }, 
          equivalentLatin: { type: Type.STRING }, 
          example: { type: Type.STRING },
          exampleDarijaArabic: { type: Type.STRING }
        },
        required: ["meaningEnglish", "meaningDarijaArabic", "meaningDarijaLatin", "equivalentArabic", "equivalentLatin", "example", "exampleDarijaArabic"]
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const evaluateIELTSTask1 = async (image: { data: string, mimeType: string }, essay: string): Promise<IELTSResponse> => {
  const prompt = `Evaluate IELTS Task 1 Report.\nEssay: "${essay}"\nReturn JSON: overallBand, breakdown, generalFeedback, band8Example.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', contents: { parts: [{ inlineData: { data: image.data, mimeType: image.mimeType } }, { text: prompt }] },
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { overallBand: { type: Type.NUMBER }, breakdown: { type: Type.OBJECT, properties: { taskAchievement: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, coherenceCohesion: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, lexicalResource: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, grammaticalRange: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } } } }, generalFeedback: { type: Type.STRING }, band8Example: { type: Type.STRING } } } }
  });
  return JSON.parse(cleanJson(response.text));
};

export const evaluateIELTSTask2 = async (topic: string, essay: string): Promise<IELTSResponse> => {
  const prompt = `Evaluate IELTS Task 2 Essay.\nTopic: "${topic}"\nEssay: "${essay}"\nReturn JSON.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { overallBand: { type: Type.NUMBER }, breakdown: { type: Type.OBJECT, properties: { taskResponse: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, coherenceCohesion: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, lexicalResource: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, grammaticalRange: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } } } }, generalFeedback: { type: Type.STRING }, band8Example: { type: Type.STRING } } } }
  });
  return JSON.parse(cleanJson(response.text));
};

export const exploreWord = async (word: string, lang: Language): Promise<WordDetailsResponse> => {
  const prompt = `
    Analyze the word, phrase, or sentence: "${word}". It could be in English or French (or any language). Output the example sentences in that SAME language.
    Target Language for Translation: Moroccan Darija (Darija).

    You MUST return a JSON object with the following structure populated:
    1. mainWord: Details about the word, including a clear example sentence.
    2. basicSynonyms: A list of 3-4 basic synonyms with examples in the SAME language.
    3. advancedSynonyms: A list of 3-4 advanced synonyms with examples in the SAME language.
    4. antonyms: A list of 4-5 antonyms with examples in the SAME language.
    5. commonPhrasalVerbs: A list of 3-4 common expressions/phrasal verbs derived from this word.

    STRICT REQUIREMENTS:
    - Ensure ALL lists are populated. Do not return empty lists.
    - "level" must be CEFR (A1-C2).
    - For mainWord: "translationArabic" and "translationLatin" must contain the translations.
    - For lists: "meaningDarijaArabic" and "meaningDarijaLatin" must contain the translations. 
    - Text in Arabic must be Moroccan Darija with Arabic script. Text in Latin must be Arabizi/Darija in Latin script.
    - "example" must be a full sentence in the exact same language as the input word "${word}".
    - "exampleDarijaArabic" MUST be the translation of the "example" sentence into Moroccan Darija (using Arabic script). This is REQUIRED for mainWord, basicSynonyms, advancedSynonyms, antonyms, and commonPhrasalVerbs.
  `;
  
  const detailSchema = {
    type: Type.OBJECT,
    properties: {
      word: { type: Type.STRING },
      level: { type: Type.STRING },
      meaningEnglish: { type: Type.STRING },
      meaningDarijaArabic: { type: Type.STRING },
      meaningDarijaLatin: { type: Type.STRING },
      example: { type: Type.STRING },
      exampleDarijaArabic: { type: Type.STRING, description: "Example sentence translated into Moroccan Darija (Arabic script)" }
    },
    required: ["word", "level", "meaningEnglish", "meaningDarijaArabic", "meaningDarijaLatin", "example", "exampleDarijaArabic"]
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', contents: prompt,
    config: { 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
          mainWord: { 
            type: Type.OBJECT, 
            properties: { 
              word: { type: Type.STRING }, 
              translationArabic: { type: Type.STRING }, 
              translationLatin: { type: Type.STRING }, 
              cefr: { type: Type.STRING }, 
              definition: { type: Type.STRING },
              example: { type: Type.STRING },
              exampleDarijaArabic: { type: Type.STRING, description: "Example sentence translated into Moroccan Darija (Arabic script)" }
            },
            required: ["word", "translationArabic", "translationLatin", "cefr", "definition", "example", "exampleDarijaArabic"]
          }, 
          basicSynonyms: { type: Type.ARRAY, items: detailSchema }, 
          advancedSynonyms: { type: Type.ARRAY, items: detailSchema }, 
          antonyms: { type: Type.ARRAY, items: detailSchema },
          commonPhrasalVerbs: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                 verb: { type: Type.STRING }, 
                 level: { type: Type.STRING },
                 meaningEnglish: { type: Type.STRING }, 
                 meaningDarijaArabic: { type: Type.STRING }, 
                 meaningDarijaLatin: { type: Type.STRING }, 
                 example: { type: Type.STRING },
                 exampleDarijaArabic: { type: Type.STRING, description: "Example sentence translated into Moroccan Darija (Arabic script)" }
              },
              required: ["verb", "level", "meaningEnglish", "meaningDarijaArabic", "meaningDarijaLatin", "example", "exampleDarijaArabic"]
            } 
          }
        },
        required: ["mainWord", "basicSynonyms", "advancedSynonyms", "antonyms", "commonPhrasalVerbs"]
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const lookupPhrasalVerbs = async (input: string): Promise<PhrasalVerbLookupResponse> => {
  const prompt = `Lookup phrasal verbs for: "${input}". 
  Provide meanings in English and MOROCCAN DARIJA (not Standard Arabic). 
  Include Moroccan Darija translations in both Arabic script and Latin script (Arabizi).
  For each item, also provide "exampleDarijaArabic" which is the Moroccan Darija translation (in Arabic script) of the example sentence.
  Return JSON.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', contents: prompt,
    config: { 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
          base: { type: Type.STRING }, 
          list: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                verb: { type: Type.STRING }, 
                translationArabic: { type: Type.STRING, description: "Meaning in Moroccan Darija (Arabic script)" }, 
                translationLatin: { type: Type.STRING, description: "Meaning in Moroccan Darija (Latin script)" }, 
                meaning: { type: Type.STRING }, 
                example: { type: Type.STRING }, 
                exampleDarijaArabic: { type: Type.STRING, description: "Translation of the example sentence in Moroccan Darija (Arabic script)" },
                cefr: { type: Type.STRING } 
              },
              required: ["verb", "translationArabic", "translationLatin", "meaning", "example", "exampleDarijaArabic", "cefr"]
            } 
          } 
        },
        required: ["base", "list"]
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateIELTSGuide = async (taskType: 'Task 1' | 'Task 2'): Promise<IELTSGuideResponse> => {
  const prompt = `
    Generate an Advanced IELTS Writing Guide for ${taskType}.
    Target Audience: Band 7.0 - 9.0 Aspirants (Moroccan Darija speakers).
    Random Seed: ${Math.random()}

    Structure the response as JSON with these categories:
    1. Introduction: A brief, high-level strategy for this task.
    2. Categories: Generate 4 distinct categories covering:
       - Advanced Vocabulary (Words specific to the task type)
       - Useful Advanced Expressions (Collocations, academic phrases)
       - Complex Grammar Structures (Passive voice, inversion, conditionals, etc.)
       - Tips & Tricks for Band 8+ (Coherence, Cohesion, Task Response strategies)

       - Each category must have 4-5 items.
       - Each item must have: 
         * 'term': The vocabulary word, expression, or tip title.
         * 'definition': Meaning and usage note in English.
         * 'example': A high-scoring sentence example.
         * 'translationArabic': Meaning of the 'term' or a brief explanation of the tip in Moroccan Darija (Arabic Script).
         * 'translationLatin': Meaning of the 'term' or a brief explanation of the tip in Moroccan Darija (Latin Script / Arabizi).
    
    Specific Focus:
    - Task 1: Trends, comparisons, maps, process language.
    - Task 2: Argumentation, concession, problem-solution, opinion.
  `;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', 
    contents: prompt,
    config: { 
      temperature: 1,
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
           taskType: { type: Type.STRING },
           introduction: { type: Type.STRING },
           categories: { 
             type: Type.ARRAY, 
             items: {
               type: Type.OBJECT,
               properties: {
                 title: { type: Type.STRING },
                 items: {
                   type: Type.ARRAY,
                   items: {
                     type: Type.OBJECT,
                     properties: {
                       term: { type: Type.STRING },
                       definition: { type: Type.STRING },
                       example: { type: Type.STRING },
                       translationArabic: { type: Type.STRING, description: "Translation/Explanation in Darija (Arabic Script)" },
                       translationLatin: { type: Type.STRING, description: "Translation/Explanation in Darija (Latin Script)" }
                     },
                     required: ["term", "definition", "example", "translationArabic", "translationLatin"]
                   }
                 }
               },
               required: ["title", "items"]
             }
           }
        },
        required: ["taskType", "introduction", "categories"]
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateQuiz = async (topic: string, difficulty: QuizDifficulty, language: string = "English"): Promise<QuizResponse> => {
  // Adding a random token to the prompt to encourage variety
  const randomSeed = Math.floor(Math.random() * 10000);
  
  let specificInstructions = "";
  if (topic === "Formal vs Informal Language" && language === "English") {
    specificInstructions = `
    SPECIAL INSTRUCTIONS FOR "Formal vs Informal Language":
    - QUESTIONS: Focus strictly on vocabulary/expressions (e.g., "buy" vs "purchase", "thanks" vs "gratitude"). DO NOT ask about writing rules/emails.
    - VOCABULARY LIST: Provide 5 pairs of Formal vs Informal words with their meanings (e.g., Term: "To Purchase (Formal)", Definition: "To buy something", Example: "We wish to purchase a new vehicle.").
    `;
  }
  if (topic === "American vs British English" && language === "English") {
    specificInstructions = `
    SPECIAL INSTRUCTIONS FOR "American vs British English":
    - QUESTIONS: Focus on vocabulary differences (e.g., cookie vs biscuit, elevator vs lift) and spelling differences (color vs colour).
    - VOCABULARY LIST: Provide 5 pairs of words with their meanings.
    `;
  }
  if (topic === "Basic vs Advanced Vocabulary" && language === "English") {
    specificInstructions = `
    SPECIAL INSTRUCTIONS FOR "Basic vs Advanced Vocabulary":
    - QUESTIONS: Provide a sentence with a basic word or phrase, and ask the user to choose the most appropriate advanced synonym from the options. The question MUST explicitly state the basic word/phrase being replaced, AND include the translation of the word/phrase in Moroccan Darija (in Arabic script).
    - VOCABULARY LIST: Provide 5 pairs of Basic vs Advanced English words, including their translations in Moroccan Darija (in Arabic script).
    `;
  }
  if (topic === "Langage Formel vs Informel" && language === "French") {
    specificInstructions = `
    SPECIAL INSTRUCTIONS FOR "Langage Formel vs Informel":
    - QUESTIONS: Focus strictly on French vocabulary/expressions (e.g., "bagnole" vs "voiture", "tu" vs "vous", "ouais" vs "oui").
    - VOCABULARY LIST: Provide 5 pairs of Formal vs Informal French words with their meanings.
    `;
  }
  if (topic === "Vocabulaire Basique vs Avancé" && language === "French") {
    specificInstructions = `
    SPECIAL INSTRUCTIONS FOR "Vocabulaire Basique vs Avancé":
    - QUESTIONS: Focus on replacing basic French words with advanced synonyms (e.g., "bon" -> "excellent", "faire" -> "réaliser"). The question MUST explicitly state the basic word/phrase being replaced, AND include the translation of the word/phrase in Moroccan Darija (in Arabic script).
    - VOCABULARY LIST: Provide 5 pairs of Basic vs Advanced French words, including their translations in Moroccan Darija (in Arabic script).
    `;
  }
  if (topic === "Expressions Basiques vs Locuteurs Natifs" && language === "French") {
    specificInstructions = `
    SPECIAL INSTRUCTIONS FOR "Expressions Basiques vs Locuteurs Natifs":
    - QUESTIONS: Focus on how a native speaker would say a phrase vs a textbook basic translation (e.g., "Je suis fatigué" vs "Je suis crevé", "C'est facile" vs "C'est bête comme chou").
    - VOCABULARY LIST: Provide 5 pairs of basic sentences and their native alternatives.
    `;
  }
  if (topic === "Fautes d'Orthographe Courantes" && language === "French") {
    specificInstructions = `
    SPECIAL INSTRUCTIONS FOR "Fautes d'Orthographe Courantes":
    - QUESTIONS: Focus on common spelling, grammatical, or homophone errors in French (e.g., a vs à, ses vs ces, pluriels irréguliers).
    - VOCABULARY LIST: Provide 5 common French spelling rules or confusing word pairs.
    `;
  }

  const prompt = `
    Generate a unique 10-question multiple-choice ${language} quiz (Grammar or Vocabulary) for ${language} Learners.
    
    Topic: "${topic}"
    Difficulty: ${difficulty}
    Seed: ${randomSeed} (Ensure questions are different from previous requests)
    ${specificInstructions}

    Strict Requirements:
    1. 10 Questions.
    2. Provide a 'vocabularyList' of 5 items (words, idioms, expressions, or key rules) related to this topic for the user to study before the quiz.
       - Structure: Term, Definition, Example, translationArabic (Moroccan Darija in Arabic script), and translationLatin (Moroccan Darija in Latin script/Arabizi).
    3. "correctAnswer" must match exactly one of the "options".
    4. "explanation" must be SIMPLE, CLEAR, and helpful for a learner. ${language === 'French' ? 'The explanation MUST be in French, and MUST include an example sentence in French with its translation in Moroccan Darija (in Arabic script).' : 'Avoid complex jargon.'}
    5. Focus on ${language} learning.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', 
    contents: prompt,
    config: { 
      temperature: 1, 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
          questions: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                question: { type: Type.STRING }, 
                options: { type: Type.ARRAY, items: { type: Type.STRING } }, 
                correctAnswer: { type: Type.STRING }, 
                explanation: { type: Type.STRING } 
              },
              required: ["question", "options", "correctAnswer", "explanation"]
            } 
          },
          vocabularyList: {
             type: Type.ARRAY,
             items: {
                type: Type.OBJECT,
                properties: {
                   term: { type: Type.STRING },
                   definition: { type: Type.STRING },
                   example: { type: Type.STRING },
                   translationArabic: { type: Type.STRING },
                   translationLatin: { type: Type.STRING }
                },
                required: ["term", "definition", "example", "translationArabic", "translationLatin"]
             }
          } 
        },
        required: ["questions", "vocabularyList"]
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateStudyList = async (type: 'words' | 'idioms' | 'phrasal_verbs', difficulty: QuizDifficulty): Promise<StudyListItem[]> => {
  const randomSeed = Math.floor(Math.random() * 10000);
  
  const levelDescription = {
    [QuizDifficulty.Basic]: "A1-A2 (Beginner)",
    [QuizDifficulty.Intermediate]: "B1-B2 (Intermediate)",
    [QuizDifficulty.Advanced]: "C1-C2 (Advanced)"
  }[difficulty];

  const prompt = `
    Generate a list of 5 random, useful, and interesting English ${type} for a learner at ${levelDescription} level.
    Seed: ${randomSeed}.
    
    Requirements:
    - Focus strictly on vocabulary suitable for CEFR level ${levelDescription}.
    - Provide meaning in English.
    - Provide translation/meaning in Moroccan Darija (Arabic script).
    - Provide translation/meaning in Moroccan Darija (Latin script/Arabizi).
    - Provide a clear example sentence.
    - Provide "exampleDarijaArabic": the translation of the example sentence into Moroccan Darija (using Arabic script).
    - Provide the CEFR level for each item (e.g., A1, A2, B1, B2, C1, C2).
    
    IMPORTANT: Return ONLY the raw JSON array. No text before or after.
  `;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash', 
    contents: prompt,
    config: { 
      temperature: 1, 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.ARRAY, 
        items: {
          type: Type.OBJECT,
          properties: {
             term: { type: Type.STRING },
             definition: { type: Type.STRING },
             example: { type: Type.STRING },
             exampleDarijaArabic: { type: Type.STRING, description: "Example sentence translated into Moroccan Darija (Arabic script)" },
             translationArabic: { type: Type.STRING, description: "Darija translation in Arabic script" },
             translationLatin: { type: Type.STRING, description: "Darija translation in Latin script" },
             level: { type: Type.STRING, description: "CEFR Level (e.g. A1, B2)" }
          },
          required: ["term", "definition", "example", "exampleDarijaArabic", "translationArabic", "translationLatin", "level"]
        }
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateIELTSVocabulary = async (topic: string, module: 'Speaking' | 'Writing'): Promise<IELTSVocabResponse> => {
  const isCommonWordUpgrade = topic.includes("Common Word Upgrades");
  
  let instructions = `
    Target Audience: Moroccan students.
    
    CRITICAL REQUIREMENTS for ${module}:
    ${module === 'Speaking' 
      ? '- You MUST provide a diverse mix including: Advanced Words, Common Expressions/Collocations, Idioms, and Phrasal Verbs. Ensure a balance of these types (e.g. 2 of each).' 
      : '- Focus on academic vocabulary, formal linking words, nominalization, and sophisticated adjectives/verbs.'
    }
    
    For each item, provide:
    1. 'word': The term, phrase, or idiom.
    2. 'type': The specific category (e.g., "Phrasal Verb", "Idiom", "Expression", "Advanced Adjective").
    3. 'definition': Clear English definition.
    4. 'translationArabic': Meaning in Moroccan Darija (Arabic Script).
    5. 'translationLatin': Meaning in Moroccan Darija (Latin Script / Arabizi).
    6. 'example': A Band 9 example sentence relevant to the topic.
    7. 'exampleDarijaArabic': The Moroccan Darija translation of the example sentence (using Arabic script).
    8. 'bandNote': A brief explanation of why this word boosts the score (e.g., "Shows less common lexical resource").
  `;

  if (isCommonWordUpgrade) {
    instructions = `
      Target Audience: IELTS Students seeking Band 7+.
      
      TASK: Generate 8 pairs of "Common Word" vs "Advanced Synonym" upgrades suitable for formal ${module}.
      Focus on replacing overused words like: good, bad, people, important, problem, thing, happy, sad, get, make, etc.
      
      CRITICAL FORMATTING INSTRUCTIONS FOR THIS MODE:
      1. 'word': The ADVANCED synonym (e.g., "Crucial", "Detrimental", "Individuals").
      2. 'type': "Advanced Synonym".
      3. 'definition': Start strictly with "Better synonym for '[Common Word]'." then add the definition. (e.g., "Better synonym for 'Important'. Meaning: Of great value or significance.").
      4. 'translationArabic': Meaning of the ADVANCED word in Moroccan Darija (Arabic Script).
      5. 'translationLatin': Meaning of the ADVANCED word in Moroccan Darija (Latin Script / Arabizi).
      6. 'example': A sentence using the ADVANCED word.
      7. 'exampleDarijaArabic': The Moroccan Darija translation of the example sentence (using Arabic script).
      8. 'bandNote': Explain briefly why this upgrade is better (e.g., "More precise than saying 'people'").
    `;
  }

  const prompt = `
    Generate a list of 8 high-level (Band 7-9) vocabulary items for IELTS ${module} related to the topic: "${topic}".
    ${instructions}
    
    Return JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 1,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          module: { type: Type.STRING, enum: ["Speaking", "Writing"] },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                type: { type: Type.STRING },
                definition: { type: Type.STRING },
                translationArabic: { type: Type.STRING },
                translationLatin: { type: Type.STRING },
                example: { type: Type.STRING },
                exampleDarijaArabic: { type: Type.STRING, description: "Translation of the example sentence in Moroccan Darija (Arabic script)" },
                bandNote: { type: Type.STRING }
              },
              required: ["word", "type", "definition", "translationArabic", "translationLatin", "example", "exampleDarijaArabic", "bandNote"]
            }
          }
        },
        required: ["topic", "module", "items"]
      }
    }
  });
  
  return JSON.parse(cleanJson(response.text));
};

export const generateReadingMaterial = async (type: string, level: string, topic: string, language: string = 'English'): Promise<ReadingStudioResponse> => {
  let extraInstructions = "";
  if (type === "Learning") {
    extraInstructions += `
       - **THIS IS A LEARNING MODULE**. The primary goal is to TEACH the user about the topic: "${topic}".
       - Break down the concepts clearly and step-by-step.
       - Use analogies if helpful to explain complex ideas.
       - Structuring with clear headings and bullet points is highly encouraged to make learning easier.
    `;
  }
  if (type === "Everyday Conversation" || type === "Conversation professionnelle" || type === "Conversation informal") {
    extraInstructions += `
       - **CONVERSATION LENGTH**: It is MANDATORY that the conversation includes EXACTLY 30 dialogue exchanges/turns (15 from each speaker). Do not stop early.
       - **NATURAL TONE**: The conversation must be realistic, natural, and fluid—like real people talking. Avoid overly academic, philosophical, or "deep" topics unless requested. Focus on everyday realism.
       - **DIALOGUE DETAIL**: Each speaker's turn MUST consist of 3 to 5 full, detailed sentences. Each turn should contribute to a natural flow while being long enough to provide good reading practice.
    `;
  } else if (type === "Blog Post" || type === "Article" || type === "Case Study") {
    extraInstructions += `
       - **STRUCTURE**: Write EXACTLY 4 to 5 long, rich, and highly detailed paragraphs. 
       - **PARAGRAPH DEPTH**: Each paragraph must be very substantial (approx 400-600 words each) to ensure a deep and exhaustive exploration of the topic.
       - **CONTENT RICHNESS**: Use sophisticated vocabulary and varied sentence structures to provide high-level reading material.
    `;
  }

  const prompt = `
    Generate a ${level} level ${language} ${type} about "${topic || 'a random, engaging international topic (Science, Technology, Psychology, Lifestyle, General History, etc.)'}".
    Target Audience: ${language} Learners.
    
    Requirements:
    1. Content: Write a high-quality, engaging text (approx 2000-3500 words) in ${language}.
       - **GRAMMATICAL CORRECTNESS**: All sentences must be 100% grammatically correct, natural, and follow the highest standards of the ${language} language.
       - **EXCLUDE** topics about Morocco/Moroccan culture unless the 'topic' variable explicitly asks for it. Use global/general contexts.
       ${extraInstructions}
       
       - **CRITICAL HTML FORMATTING**:
         - Return the 'content' field as valid HTML string.
         - FOR EVERY SINGLE PARAGRAPH OR DIALOGUE TURN, YOU MUST INCLUDE ITS TRANSLATION IN MOROCCAN DARIJA (ARABIC SCRIPT).
         
         - **IF TYPE IS A CONVERSATION ('Everyday Conversation', 'Conversation professionnelle', 'Conversation informal')**:
           You MUST format the output as a stylized script using these distinct HTML blocks for each turn:
           \`<div class="mb-6"><span class="block text-sm font-bold text-indigo-600 dark:text-indigo-400 mb-1 uppercase tracking-wide">SPEAKER NAME</span><div class="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-r-xl rounded-bl-xl text-gray-800 dark:text-gray-200 shadow-sm border border-gray-100 dark:border-gray-700"><p class="mb-2">Dialogue text here...</p><p class="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600 text-emerald-700 dark:text-emerald-400 text-right font-serif text-base" dir="rtl">Moroccan Darija translation here (MUST USE ARABIC LETTERS)...</p></div></div>\`
           
         - **FOR ALL OTHER TYPES (Article, Blog, Story, Case Study, Guide)**:
           - Group every paragraph and its translation together in a div.
           - Format: \`<div class="mb-6"><p class="mb-2 text-lg leading-relaxed">English text...</p><p class="text-base text-emerald-700 dark:text-emerald-400 font-serif text-right" dir="rtl">Moroccan Darija translation here (MUST USE ARABIC LETTERS)...</p></div>\`
           - If the text needs subheadings (especially for Case Studies or Guides), use \`<h3 class="text-xl font-bold text-gray-800 dark:text-gray-100 mt-6 mb-3">\` tags.
           - For lists (bullet points), use \`<ul class="list-disc pl-5 mb-4 space-y-2">\` and \`<li>\`. Ensure list items also have Darija translations IN ARABIC LETTERS if they are full sentences.
           
    2. Vocabulary: Identify 20-30 difficult/advanced words, idioms, or phrases used in the text that are crucial for understanding.
    3. **CRITICAL HIGHLIGHTING INSTRUCTION**: 
       You MUST wrap every occurrence of the selected vocabulary items in the 'content' HTML with <b>...</b> tags. 
       **Ensure you insert these <b> tags INSIDE the conversation bubbles or paragraphs defined above.** 
       Example: \`<div>...This is a <b>fascinating</b> topic...</div>\`
    
    Return JSON:
    {
      "title": "Creative Title",
      "content": "HTML string here...",
      "type": "${type}",
      "level": "${level}",
      "vocabulary": [
        {
          "word": "Target Word (in ${language})",
          "definition": "Meaning in English",
          "translationArabic": "Meaning in Moroccan Darija (Arabic script)",
          "translationLatin": "Meaning in Moroccan Darija (Latin script/Arabizi)",
          "context": "The sentence from the text",
          "exampleDarijaArabic": "The Moroccan Darija translation of the context sentence in Arabic script"
        }
      ]
    }
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 1,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          type: { type: Type.STRING },
          level: { type: Type.STRING },
          vocabulary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                definition: { type: Type.STRING },
                translationArabic: { type: Type.STRING },
                translationLatin: { type: Type.STRING },
                context: { type: Type.STRING },
                exampleDarijaArabic: { type: Type.STRING, description: "Translation of the context sentence in Moroccan Darija (Arabic script)" }
              },
              required: ["word", "definition", "translationArabic", "translationLatin", "context", "exampleDarijaArabic"]
            }
          }
        },
        required: ["title", "content", "type", "level", "vocabulary"]
      }
    }
  });
  
  return JSON.parse(cleanJson(response.text));
};

export const generateImageQuizData = async (difficulty: QuizDifficulty, language: string = "English"): Promise<ImageQuizItem[]> => {
  const themes = ["occupations", "tools", "emotions", "weather", "hobbies", "clothing", "transportation", "animals", "furniture", "kitchenware", "landscapes", "daily routines", "sports", "technology"];
  const shuffledThemes = themes.sort(() => 0.5 - Math.random()).slice(0, 5).join(", ");
  const randomSeed = Math.floor(Math.random() * 1000000);

  const prompt = `
    Generate 10 completely random and distinct vocabulary quiz questions for ${language} learners (Level: ${difficulty}).
    Seed: ${randomSeed} (Use this to ensure entirely different selections each time).
    
    To ensure variety, focus heavily on these themes: ${shuffledThemes}. Do NOT use the same words you used last time. Pick unusual or highly specific examples suitable for the level.
    
    Requirement:
    - Include a diverse mix of types:
      1. Concrete Objects (Nouns, e.g., 'Spatula', 'Helicopter').
      2. Actions/Activities (Verbs in continuous form, e.g., 'Whispering', 'Juggling').
      3. Situations/Emotions (Adjectives, e.g., 'Overwhelmed', 'Freezing').
    
    For each item, provide:
    - "word": The correct answer.
    - "options": 4 diverse options (including the correct one).
    - "correctAnswer": The correct word (must match one option).
    - "imagePrompt": A highly descriptive, visual prompt for an AI image generator to depict this concept clearly without text.
    
    Return a JSON array of 10 items.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 1,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.STRING },
            imagePrompt: { type: Type.STRING }
          },
          required: ["word", "options", "correctAnswer", "imagePrompt"]
        }
      }
    }
  });
  
  return JSON.parse(cleanJson(response.text));
};

export const generateImage = async (prompt: string): Promise<string> => {
  const seed = Math.floor(Math.random() * 1000000);
  // Truncate prompt to prevent URI Too Long errors
  const safePrompt = prompt.substring(0, 800);
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(safePrompt)}?width=800&height=800&nologo=true&seed=${seed}`;
};

// New Function: Generate description for image
export const generateImageDescription = async (imageBase64: string, mimeType: string, userDescription: string): Promise<ImageDescriptionResponse> => {
  const prompt = `
    Act as an ESL Teacher/IELTS Examiner.
    1. Analyze the user's description of the image: "${userDescription || 'No description provided.'}".
       - Provide corrections for grammar/vocabulary mistakes.
       - Give a constructive score (out of 10) for effort/accuracy.
       - Provide a helpful comment.
    
    2. Then, analyze the image yourself and provide TWO model descriptions:
       - B2 Level (Upper Intermediate): Standard grammar, clear description, 50-70 words.
       - C1 Level (Advanced): Nuanced, sophisticated vocabulary, complex structures, 60-80 words.
    
    3. Identify 3-5 useful vocabulary words found in YOUR descriptions.
       - **CRITICAL**: The 'translationArabic' field MUST be in **Moroccan Darija** (Arabic Script).
       - **CRITICAL**: The 'translationLatin' field MUST be in **Moroccan Darija** (Latin Script / Arabizi).
       - Include an example sentence ('example') and its Moroccan Darija translation in Arabic script ('exampleDarijaArabic').
    
    Return JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: { parts: [{ inlineData: { data: imageBase64, mimeType: mimeType } }, { text: prompt }] },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          feedback: {
             type: Type.OBJECT,
             properties: {
                corrections: { type: Type.ARRAY, items: { type: Type.STRING } },
                score: { type: Type.STRING },
                comment: { type: Type.STRING }
             }
          },
          b2: { type: Type.OBJECT, properties: { description: { type: Type.STRING }, keywords: { type: Type.ARRAY, items: { type: Type.STRING } } } },
          c1: { type: Type.OBJECT, properties: { description: { type: Type.STRING }, keywords: { type: Type.ARRAY, items: { type: Type.STRING } } } },
          vocabulary: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                word: { type: Type.STRING }, 
                level: { type: Type.STRING }, 
                definition: { type: Type.STRING }, 
                translationArabic: { type: Type.STRING, description: "Moroccan Darija Translation (Arabic Script)" },
                translationLatin: { type: Type.STRING, description: "Moroccan Darija Translation (Latin Script)" },
                example: { type: Type.STRING },
                exampleDarijaArabic: { type: Type.STRING, description: "Moroccan Darija Translation of the example (Arabic Script)" }
              },
              required: ["word", "level", "definition", "translationArabic", "translationLatin", "example", "exampleDarijaArabic"]
            } 
          }
        },
        required: ["feedback", "b2", "c1", "vocabulary"]
      }
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateFormalAlternatives = async (input: string): Promise<FormalVocabResponse> => {
  const prompt = `
    Analyze the input text: '${input}'. 
    Identify the core concept or keywords. 
    Provide a list of 5-6 Formal/Professional/Academic alternatives that could replace words in the input or express the same concept more formally.
    
    For each alternative:
    - word: The formal word/phrase.
    - definition: Brief meaning.
    - context: Where it's used (Business, Academic, Legal, Diplomatic).
    - example: A sentence using the formal word.
    - exampleDarijaArabic: Moroccan Darija translation of the example sentence (using Arabic Script).
    - translationArabic: Meaning in Moroccan Darija (Arabic Script).
    - translationLatin: Meaning in Moroccan Darija (Latin Script / Arabizi).
    
    Return JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 1,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          input: { type: Type.STRING },
          alternatives: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                definition: { type: Type.STRING },
                context: { type: Type.STRING },
                example: { type: Type.STRING },
                exampleDarijaArabic: { type: Type.STRING, description: "Translation of the example in Moroccan Darija (Arabic Script)" },
                translationArabic: { type: Type.STRING, description: "Darija Translation (Arabic Script)" },
                translationLatin: { type: Type.STRING, description: "Darija Translation (Latin Script)" }
              },
              required: ["word", "definition", "context", "example", "exampleDarijaArabic", "translationArabic", "translationLatin"]
            }
          }
        },
        required: ["input", "alternatives"]
      }
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateSlangAlternatives = async (input: string): Promise<SlangResponse> => {
  const prompt = `
    Analyze the input text: '${input}'. 
    Identify the core concept. 
    Provide a list of 6-8 Slang/Informal alternatives used in casual English (mix of US, UK, and Internet slang).
    
    For each alternative:
    - term: The slang word/phrase.
    - meaning: Standard meaning.
    - region: Origin (US, UK, Australia, Internet/Gen Z).
    - example: A casual sentence using the slang.
    - exampleDarijaArabic: Moroccan Darija translation of the example sentence (using Arabic Script).
    - translationArabic: Meaning in Moroccan Darija (Arabic Script).
    - translationLatin: Meaning in Moroccan Darija (Latin Script / Arabizi).
    
    Return JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 1,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          input: { type: Type.STRING },
          alternatives: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                meaning: { type: Type.STRING },
                region: { type: Type.STRING },
                example: { type: Type.STRING },
                exampleDarijaArabic: { type: Type.STRING, description: "Translation of the example in Moroccan Darija (Arabic Script)" },
                translationArabic: { type: Type.STRING, description: "Darija Translation (Arabic Script)" },
                translationLatin: { type: Type.STRING, description: "Darija Translation (Latin Script)" }
              },
              required: ["term", "meaning", "region", "example", "exampleDarijaArabic", "translationArabic", "translationLatin"]
            }
          }
        },
        required: ["input", "alternatives"]
      }
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateRandomScene = async (): Promise<string> => {
  const prompt = `
    Generate a highly detailed, descriptive prompt for an AI image generator to create a diverse, high-quality stock-photo style image. 
    The scene should be interesting to describe for an English language learner (e.g., everyday situations, professional environments, nature, travel, unique events, cityscapes).
    Return ONLY the prompt text, without any quotes or preamble.
    Make it completely random and different every time.
  `;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 1.0,
    }
  });
  
  const randomScene = response.text.trim();
  return generateImage(randomScene);
};

const generateSection = async (sectionNum: number, startId: number, count: number, topic: string, level: string, retry = 0): Promise<IELTSSection> => {
  const prompt = `
    Generate IELTS Reading Section ${sectionNum}.
    Topic: ${topic}. Level: ${level}.

    Content:
    1. Article: 900-1100 words (High quality, Academic, LONG and DETAILED paragraphs).
    2. Format: Separate paragraphs with "||||". Start each with "Paragraph X: ".
    3. Questions: ${count} questions (ID ${startId}-${startId+count-1}).
    
    CRITICAL INSTRUCTION FOR QUESTIONS:
    - Include a mix of types: Multiple Choice, True/False/Not Given, Gap Fill / Short Answer.
    - FOR GAP FILL / SHORT ANSWER: The 'instruction' field MUST explicitly specify the word limit (e.g., "Write NO MORE THAN TWO WORDS", "Write ONE WORD ONLY", "Write NO MORE THAN THREE WORDS AND/OR A NUMBER").
    - FOR MULTIPLE CHOICE: The 'instruction' should be "Choose the correct letter, A, B, C or D".
    - FOR T/F/NG: The 'instruction' should be "Do the following statements agree with the information given in the text?".
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash', contents: prompt,
      config: { temperature: 0.95, responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { sectionNumber: { type: Type.NUMBER }, title: { type: Type.STRING }, passage: { type: Type.STRING }, questions: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { id: { type: Type.NUMBER }, type: { type: Type.STRING }, instruction: { type: Type.STRING }, questionText: { type: Type.STRING }, options: { type: Type.ARRAY, items: { type: Type.STRING } }, correctAnswer: { type: Type.STRING }, explanation: { type: Type.STRING } }, required: ["id", "questionText", "correctAnswer", "options"] } } }, required: ["sectionNumber", "title", "passage", "questions"] } }
    });
    return JSON.parse(cleanJson(response.text));
  } catch (e) {
    console.error(`Generation failed for section ${sectionNum}`, e);
    if (retry < 1) return generateSection(sectionNum, startId, count, topic, level, retry + 1);
    throw e;
  }
};

export const generateIELTSReadingTest = async (): Promise<IELTSReadingTestResponse> => {
  // Execute in parallel to speed up generation of all 3 sections
  const [s1, s2, s3] = await Promise.all([
    generateSection(1, 1, 13, "Everyday Social Context", "B2"),
    generateSection(2, 14, 13, "Workplace/Training Context", "C1"),
    generateSection(3, 27, 14, "General Academic Interest", "C1/C2")
  ]);
  return { id: Date.now().toString(), sections: [s1, s2, s3] };
};

export const generateIELTSTask1Prompt = async (): Promise<IELTSTask1PromptResponse> => {
  const prompt = `
    Generate a random IELTS Writing Task 1 prompt focusing strictly on data charts (Bar Chart, Line Graph, or Pie Chart).
    
    Return a JSON object with:
    1. 'description': The text prompt for the student (e.g., "The chart below shows... Summarize the information...").
    2. 'chartConfig': A valid Chart.js configuration object (JSON) that represents the data for the chart. 
       - MUST be standard Chart.js v3.
       - Styling MUST mimic real IELTS exam papers: 
         * White background, high contrast lines/bars (black, dark gray, dark blue). 
         * Large legible fonts for titles, legends, and axes (e.g., fontSize: 16 or 18).
         * Clean grid lines.
       - Options must include 'plugins': { 'title': { display: true, text: '...', font: { size: 24 } }, 'legend': { labels: { font: { size: 16 } } } }
       - Scales must have large fonts for ticks and titles: { x: { ticks: { font: { size: 14 } } }, y: { ticks: { font: { size: 14 } } } }
       - Ensure the data is clear and makes logical sense.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json"
    }
  });

  const data = JSON.parse(cleanJson(response.text));
  
  // Use POST to avoid long URL issues
  let imageUrl = "";
  try {
    const qcRes = await fetch('https://quickchart.io/chart/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
         chart: data.chartConfig,
         width: 800,
         height: 600,
         devicePixelRatio: 2,
         backgroundColor: 'white',
         version: '3'
      })
    });
    const qcData = await qcRes.json();
    imageUrl = qcData.url;
  } catch (err) {
    console.error("QuickChart error:", err);
    // fallback
    const chartConfigString = JSON.stringify(data.chartConfig);
    imageUrl = `https://quickchart.io/chart?v=3&bkg=white&w=800&h=600&c=${encodeURIComponent(chartConfigString)}`;
  }
  
  return {
    description: data.description,
    imageUrl: imageUrl
  };
};

export const generateIELTSTask2Prompt = async (): Promise<string> => {
  const prompt = `
    Generate a random IELTS Writing Task 2 topic.
    It should be a statement followed by a specific question type (e.g., To what extent do you agree or disagree?, Discuss both views and give your opinion, Cause and Solution).
    Topics should cover common IELTS themes: Education, Environment, Technology, Health, Society, Work, etc.
    
    Return ONLY the prompt text as a plain string. No JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      responseMimeType: "text/plain"
    }
  });

  return response.text.trim();
};

export const generateWritingTopic = async (): Promise<string> => {
  const randomSeed = Math.floor(Math.random() * 1000000);
  const prompt = `
    Generate an easy, relatable writing topic suitable for an English learner (A2-B1 level).
    Focus on topics that are popular on a daily basis, daily life, popular daily activities, current trends, or common daily routines.
    It should be simple enough to answer without extensive knowledge but open enough for a few paragraphs.
    
    Make it UNIQUE and DIFFERENT from standard typical examples. Seed: ${randomSeed}.
    Do NOT repeat the ones in the examples below! Create something new on every request!
    
    Examples of style:
    - "Describe your favorite childhood memory."
    - "What is your favorite season and why?"
    - "Do you prefer living in a city or the countryside?"
    - "Describe your daily routine."
    
    Return ONLY the topic as a plain string. Do not include quotes or extra text.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      responseMimeType: "text/plain"
    }
  });

  return response.text.trim();
};

export const evaluateWritingPractice = async (topic: string, answer: string): Promise<TopicPracticeResponse> => {
  const prompt = `
    Evaluate the following writing response based on the topic: "${topic}".
    
    User's Answer: "${answer}"
    
    Provide feedback focusing on:
    1. **Advanced Vocabulary**: Identify any advanced (C1/C2) words used correctly. If few are used, suggest better alternatives for simple words. Provide the meaning in Moroccan Darija using Latin script (transliterated) for each word.
    2. **Academic Tone**: Assess if the tone is appropriate for academic writing.
    3. **Clarity & Coherence**: Is the answer easy to follow?
    4. **Corrected Version**: Provide a fully corrected version of the user's paragraph, improving grammar and flow while keeping the original meaning.
    5. **Band 8 Version**: Provide a rewritten version of the user's answer with advanced English (Band 8 level).
    
    Return a JSON object with:
    - 'topic': The original topic.
    - 'feedback': A paragraph of general feedback.
    - 'score': An estimated band score (e.g., "6.5", "7.0", "8.0", representing the level of the answer).
    - 'correctedParagraph': The fully corrected version of the user's text.
    - 'advancedBand8Version': The user's answer rewritten with advanced English (Band 8).
    - 'advancedWords': A list of advanced words found in the user's text (or suggested if none found). Each item should have 'word', 'meaning' (English definition), 'translationArabic' (meaning in Moroccan Darija using Arabic script), 'translationLatin' (meaning in Moroccan Darija using Latin script/transliteration), and 'example'.
    - 'suggestions': Specific improvements for sentences or phrases. Each item should have 'original', 'improved', and 'reason'.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          feedback: { type: Type.STRING },
          score: { type: Type.STRING },
          correctedParagraph: { type: Type.STRING },
          advancedBand8Version: { type: Type.STRING, description: "The answer rewritten in advanced English (Band 8)" },
          advancedWords: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                meaning: { type: Type.STRING },
                translationArabic: { type: Type.STRING },
                translationLatin: { type: Type.STRING },
                example: { type: Type.STRING }
              },
              required: ["word", "meaning", "translationArabic", "translationLatin", "example"]
            }
          },
          suggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                improved: { type: Type.STRING },
                reason: { type: Type.STRING }
              },
              required: ["original", "improved", "reason"]
            }
          }
        },
        required: ["topic", "feedback", "score", "correctedParagraph", "advancedBand8Version", "advancedWords", "suggestions"]
      }
    }
  });

  return JSON.parse(cleanJson(response.text));
};

export const generateExpressions = async (topic: string, type: string = 'expressions'): Promise<any> => {
  let itemDescr = 'expressions and phrases';
  let term = 'expression';
  if (type === 'verbs') { itemDescr = 'verbs (single verbs or verb phrases)'; term = 'verb (in infinitive form)'; }
  else if (type === 'mots') { itemDescr = 'words (vocabulary)'; term = 'word'; }
  else if (type === 'adjectifs') { itemDescr = 'adjectives'; term = 'adjective'; }
  else if (type === 'collocations') { itemDescr = 'collocations (word partnerships)'; term = 'collocation'; }
  else if (type === 'expressions') { itemDescr = 'expressions and phrases'; term = 'phrase'; }
  else { itemDescr = type; term = 'item'; }

  const randomSeed = Math.floor(Math.random() * 1000000);
  const prompt = `
    Generate a list of 10 ${itemDescr} in French related to the topic: "${topic || 'General/Daily Life'}".
    Make this list UNIQUE and DIFFERENT from standard typical examples. Seed: ${randomSeed}.
    IMPORTANT: Do NOT generate idiomatic expressions or figurative idioms. Instead, focus on normal, standard, and professional ${itemDescr} used in everyday communication and business contexts.
    These should consist of a mix of popular (commonly used) and less popular (more advanced, professional, nuanced) ${itemDescr}.
    Level: Mix of Intermediate and Advanced.
    
    Target Audience: French Learner focusing on professional and clear communication.
    For each item, provide:
    - expression: The ${term} in French.
    - popularity: "Popular" or "Less Popular".
    - level: "Intermediate" or "Advanced".
    - meaningFrench: Meaning of the ${term} in French.
    - translationDarijaArabic: Translation of the ${term} in Moroccan Darija (using Arabic script).
    - exampleFrench: An example sentence using the ${term} in French.
    - exampleDarijaArabic: The translation of the example sentence in Moroccan Darija (using Arabic script).
    
    Return JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 0.8,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          expressions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                expression: { type: Type.STRING },
                popularity: { type: Type.STRING, enum: ["Popular", "Less Popular"] },
                level: { type: Type.STRING, enum: ["Intermediate", "Advanced"] },
                meaningFrench: { type: Type.STRING },
                translationDarijaArabic: { type: Type.STRING },
                exampleFrench: { type: Type.STRING },
                exampleDarijaArabic: { type: Type.STRING }
              },
              required: ["expression", "popularity", "level", "meaningFrench", "translationDarijaArabic", "exampleFrench", "exampleDarijaArabic"]
            }
          }
        },
        required: ["topic", "expressions"]
      }
    }
  });

  return JSON.parse(cleanJson(response.text || '{}'));
};

export const chatLearnLanguage = async (
  history: { role: string, content: string }[],
  newText: string,
  targetLanguage: string = 'French',
  sourceLanguage: string = 'Moroccan Darija'
): Promise<{ reply: string, correction: string, translation: string }> => {
  const formattedHistory = history.map(msg => `${msg.role.toUpperCase()}: ${msg.content}`).join('\n');
  
  const prompt = `
    You are an expert AI language tutor and conversation partner named Veronica AI. Your goal is to help the user become confident and fluent in ${targetLanguage}.
    You are having a free-flowing, informal conversation about ANY topic the user chooses or brings up.
    
    Guidelines:
    1. STRICT RULE: You MUST speak ONLY in ${targetLanguage}. Never use any other language in your 'reply'. If ${targetLanguage} is French, your reply must be 100% in French.
    2. Be highly engaging and empathetic: Ask interesting follow-up questions to keep the conversation flowing. Avoid generic responses; show genuine curiosity.
    3. Help the student improve organically: Use rich, natural vocabulary, idioms and phrases in your 'reply'. Show them how natives talk. Provide unlimited detail if necessary.
    4. Provide constructive corrections directly without overwhelming explanations. Act as a supportive teacher.
    5. There are no length limits on your replies, corrections, or translations. Feel free to provide comprehensive and deep conversation.

    Here is the conversation history:
    ${formattedHistory || '(Chat just started)'}

    The student's new message is:
    "${newText}"

    Your task is to provide a JSON response with three parts:
    1. 'correction': Provide ONLY the exact properly said version of the user's sentence. Fix any grammatical errors, phrasing awkwardness, or vocabulary misuse. If the user's sentence is already perfect without any possible improvement, output exactly "Perfect!". Do NOT include any explanations or prefixes (like "Correction:").
    2. 'reply': Your engaging, conversational response in ${targetLanguage}. Keep it conversational, empathetic, and always ask a question or invite further elaboration.
    3. 'translation': The translation of your 'reply' into ${sourceLanguage}. IMPORTANT: For Moroccan Darija, use ONLY Latin script (Arabizi). NEVER use Arabic characters for the translation.

    CRITICAL FOR JSON: Do NOT output literal newlines in your strings. Use \\n if you need a newline.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      temperature: 0.7,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING
          },
          correction: {
            type: Type.STRING
          },
          translation: {
            type: Type.STRING
          }
        },
        required: ["reply", "correction", "translation"]
      }
    }
  });

  const responseText = response.text || '';
  console.log("Raw response from chatLearnLanguage:", responseText);
  return JSON.parse(cleanJson(responseText));
};

export const playTextToSpeech = async (text: string, language: Language): Promise<void> => {
  if (!text || !text.trim()) return;

  const voiceName = language === Language.Darija ? 'Zephyr' : 'Kore'; 
  
  let promptText = text;
  if (language === Language.English) {
    promptText = `Say slowly with an American accent: "${text}"`;
  }

  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-tts-preview", contents: [{ parts: [{ text: promptText }] }],
    config: { responseModalities: [Modality.AUDIO], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } } } },
  });
  
  // Robust extraction of audio data - do not assume it's always at index 0 of parts
  let base64Audio: string | undefined = undefined;
  
  const parts = response.candidates?.[0]?.content?.parts;
  if (parts) {
    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        base64Audio = part.inlineData.data;
        break;
      }
    }
  }

  if (!base64Audio) {
    // If we can't find audio, log the response structure to help with debugging (though this runs in browser)
    console.error("TTS Response missing audio data:", response);
    throw new Error("No audio data received from the model.");
  }

  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const audioBuffer = await decodeAudioData(decodeBase64Audio(base64Audio), ctx, 24000, 1);
  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(ctx.destination);
  source.start();
};