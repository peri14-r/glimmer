
import { GoogleGenAI, Type } from "@google/genai";

export const generateVideoInsights = async (context: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a professional Loom-style title, a short summary, and 3-5 action items for a video recording with the following context: ${context}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          actionItems: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["title", "summary", "actionItems"]
      }
    }
  });

  return JSON.parse(response.text);
};
