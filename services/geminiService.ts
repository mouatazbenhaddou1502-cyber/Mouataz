import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Language, Complexity, TranslationResponse, GrammarResponse, EditorResponse, IdiomResponse, IELTSResponse, WordDetailsResponse, PhrasalVerbLookupResponse, QuizResponse, QuizDifficulty, GrammarLessonResponse, IELTSReadingTestResponse, IELTSSection } from "../types";
import { decodeBase64Audio, decodeAudioData } from "./audioUtils";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const cleanJson = (text: string | undefined): string => {
  if (!text) return '{}';
  try {
    const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch && codeBlockMatch[1]) return codeBlockMatch[1].trim();
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) return text.substring(firstBrace, lastBrace + 1);
    return text.trim();
  } catch (e) {
    console.error("Error cleaning JSON:", e);
    return text || '{}';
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
    model: 'gemini-3-flash-preview', 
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
    model: 'gemini-3-flash-preview', contents: prompt,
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
    model: 'gemini-3-flash-preview', contents: prompt,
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
  const prompt = `Explain idiom: "${text}".\nReturn JSON: meaningEnglish, meaningDarija, equivalent (Darija), example (English).`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview', contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { meaningEnglish: { type: Type.STRING }, meaningDarija: { type: Type.STRING }, equivalent: { type: Type.STRING }, example: { type: Type.STRING } } } }
  });
  return JSON.parse(cleanJson(response.text));
};

export const evaluateIELTSTask1 = async (image: { data: string, mimeType: string }, essay: string): Promise<IELTSResponse> => {
  const prompt = `Evaluate IELTS Task 1 Report.\nEssay: "${essay}"\nReturn JSON: overallBand, breakdown, generalFeedback, band8Example.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview', contents: { parts: [{ inlineData: { data: image.data, mimeType: image.mimeType } }, { text: prompt }] },
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { overallBand: { type: Type.NUMBER }, breakdown: { type: Type.OBJECT, properties: { taskAchievement: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, coherenceCohesion: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, lexicalResource: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, grammaticalRange: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } } } }, generalFeedback: { type: Type.STRING }, band8Example: { type: Type.STRING } } } }
  });
  return JSON.parse(cleanJson(response.text));
};

export const evaluateIELTSTask2 = async (topic: string, essay: string): Promise<IELTSResponse> => {
  const prompt = `Evaluate IELTS Task 2 Essay.\nTopic: "${topic}"\nEssay: "${essay}"\nReturn JSON.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview', contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { overallBand: { type: Type.NUMBER }, breakdown: { type: Type.OBJECT, properties: { taskResponse: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, coherenceCohesion: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, lexicalResource: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } }, grammaticalRange: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } } } } }, generalFeedback: { type: Type.STRING }, band8Example: { type: Type.STRING } } } }
  });
  return JSON.parse(cleanJson(response.text));
};

export const exploreWord = async (word: string, lang: Language): Promise<WordDetailsResponse> => {
  const prompt = `
    Analyze the word: "${word}". 
    Target Language: Moroccan Darija (Darija).
    
    You MUST return a JSON object with the following structure populated:
    1. mainWord: Details about the word, including a clear example sentence.
    2. basicSynonyms: A list of 3-4 basic synonyms with examples.
    3. advancedSynonyms: A list of 3-4 advanced synonyms with examples.
    4. antonyms: A list of 4-5 antonyms with examples.
    5. commonPhrasalVerbs: A list of 3-4 common phrasal verbs derived from this word.

    STRICT REQUIREMENTS:
    - Ensure ALL lists are populated. Do not return empty lists.
    - "level" must be CEFR (A1-C2).
    - "meaningDarija" must be in Arabic script (Moroccan Darija dialect).
    - "example" must be a full sentence in English using the word/synonym/antonym.
  `;
  
  const detailSchema = {
    type: Type.OBJECT,
    properties: {
      word: { type: Type.STRING },
      level: { type: Type.STRING },
      meaningEnglish: { type: Type.STRING },
      meaningDarija: { type: Type.STRING },
      example: { type: Type.STRING }
    },
    required: ["word", "level", "meaningEnglish", "meaningDarija", "example"]
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview', contents: prompt,
    config: { 
      responseMimeType: "application/json", 
      responseSchema: { 
        type: Type.OBJECT, 
        properties: { 
          mainWord: { 
            type: Type.OBJECT, 
            properties: { 
              word: { type: Type.STRING }, 
              translation: { type: Type.STRING }, 
              cefr: { type: Type.STRING }, 
              definition: { type: Type.STRING },
              example: { type: Type.STRING }
            },
            required: ["word", "translation", "cefr", "definition", "example"]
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
                 meaningDarija: { type: Type.STRING }, 
                 example: { type: Type.STRING } 
              },
              required: ["verb", "level", "meaningEnglish", "meaningDarija", "example"]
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
  Return JSON.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview', contents: prompt,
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
                translation: { type: Type.STRING, description: "Meaning in Moroccan Darija" }, 
                meaning: { type: Type.STRING }, 
                example: { type: Type.STRING }, 
                cefr: { type: Type.STRING } 
              },
              required: ["verb", "translation", "meaning", "example", "cefr"]
            } 
          } 
        },
        required: ["base", "list"]
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateGrammarLesson = async (topic: string, level: string): Promise<GrammarLessonResponse> => {
  const prompt = `Grammar lesson for "${topic}" (${level}). JSON.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview', contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, level: { type: Type.STRING }, introduction: { type: Type.STRING }, rules: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { rule: { type: Type.STRING }, example: { type: Type.STRING } } } }, commonMistakes: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { mistake: { type: Type.STRING }, correction: { type: Type.STRING }, explanation: { type: Type.STRING } } } }, practiceTip: { type: Type.STRING } } } }
  });
  return JSON.parse(cleanJson(response.text));
};

export const generateQuiz = async (topic: string, difficulty: QuizDifficulty): Promise<QuizResponse> => {
  // Adding a random token to the prompt to encourage variety
  const randomSeed = Math.floor(Math.random() * 10000);
  const prompt = `
    Generate a unique 10-question multiple-choice English quiz (Grammar or Vocabulary) for English Learners.
    
    Topic: "${topic}"
    Difficulty: ${difficulty}
    Seed: ${randomSeed} (Ensure questions are different from previous requests)

    Strict Requirements:
    1. 10 Questions.
    2. "correctAnswer" must match exactly one of the "options".
    3. "explanation" must be SIMPLE, CLEAR, and helpful for a learner. Avoid complex jargon.
    4. Focus on English learning (ESL/EFL context).
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview', 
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
          } 
        },
        required: ["questions"]
      } 
    }
  });
  return JSON.parse(cleanJson(response.text));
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
      model: 'gemini-3-flash-preview', contents: prompt,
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

export const playTextToSpeech = async (text: string, language: Language): Promise<void> => {
  if (!text || !text.trim()) return;

  const voiceName = language === Language.Darija ? 'Zephyr' : 'Kore'; 
  
  let promptText = text;
  if (language === Language.English) {
    promptText = `Say slowly with an American accent: "${text}"`;
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts", contents: [{ parts: [{ text: promptText }] }],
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