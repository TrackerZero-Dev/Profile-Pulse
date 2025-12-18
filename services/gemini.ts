
import { GoogleGenAI, Type } from "@google/genai";

export interface AuraTheme {
  lBg: string;
  rBg: string;
  lTxt: string;
  rTxt: string;
  fontFamily: string;
  style: 'flat' | 'plastic';
  vibeDescription: string;
}

export const analyzeAura = async (avatarUrl: string): Promise<AuraTheme | null> => {
  try {
    // Access process.env.API_KEY only when called to avoid top-level ReferenceErrors
    const apiKey = typeof process !== 'undefined' ? process.env.API_KEY : (window as any).API_KEY;
    if (!apiKey) {
      console.error("Gemini API Key is missing");
      return null;
    }
    
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          text: `Analyze this user's Anilist avatar image. Extract a color palette and "vibe" (e.g., Cyberpunk, Kawaii, Dark Shonen, Minimalist). 
          Suggest a badge theme including:
          1. Left background color (hex)
          2. Right background color (hex)
          3. Left text color (hex)
          4. Right text color (hex)
          5. A recommended Google Font from this list: [Verdana, Orbitron, Bangers, Creepster, VT323, Press Start 2P, Cinzel, Chewy, Rye, Lobster, Dancing Script, Courier New]
          6. Style: 'flat' or 'plastic'
          7. A short description of the vibe.`
        },
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: await fetchImageAsBase64(avatarUrl)
          }
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lBg: { type: Type.STRING },
            rBg: { type: Type.STRING },
            lTxt: { type: Type.STRING },
            rTxt: { type: Type.STRING },
            fontFamily: { type: Type.STRING },
            style: { type: Type.STRING },
            vibeDescription: { type: Type.STRING }
          },
          required: ["lBg", "rBg", "lTxt", "rTxt", "fontFamily", "style", "vibeDescription"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Aura Error:", error);
    return null;
  }
};

async function fetchImageAsBase64(url: string): Promise<string> {
  const resp = await fetch(url);
  const buffer = await resp.arrayBuffer();
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}
