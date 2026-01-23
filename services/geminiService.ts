
import { GoogleGenAI, Type } from "@google/genai";
import { QuizQuestion } from "../types";

// Fix: Use process.env.API_KEY directly as required by the GenAI SDK guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateQuiz = async (context: string): Promise<QuizQuestion[]> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Based on the following safety manual, generate 6 multiple-choice questions to test a stage crew member's health and safety knowledge. 
      Make the questions straightforward and fair. For each question, provide 4 options, the correct index, a helpful explanation, AND a brief 'hint' that points toward the right answer without giving it away directly.
      Return them in JSON format. Manual: ${context}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                minItems: 4,
                maxItems: 4
              },
              correctAnswerIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              hint: { type: Type.STRING }
            },
            required: ["question", "options", "correctAnswerIndex", "explanation", "hint"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating quiz:", error);
    return [
      {
        question: "What is the recommended minimum break time between shifts for stage crew?",
        options: ["4 hours", "8 hours", "11 hours", "24 hours"],
        correctAnswerIndex: 2,
        explanation: "11 hours is the legal standard for recovery between shifts in many regions to ensure safety.",
        hint: "It's more than a standard work day length."
      },
      {
        question: "What should you do if you notice a loose floorboard on stage?",
        options: ["Ignore it", "Report it immediately", "Wait until the show ends", "Fix it yourself without tools"],
        correctAnswerIndex: 1,
        explanation: "Reporting hazards immediately to a supervisor is a core safety responsibility.",
        hint: "Communication is key to preventing accidents."
      }
    ];
  }
};
