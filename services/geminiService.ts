
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { StoryboardPanel, CustomizationData, ComicPage, Character, ComicPanelData } from '../types';

const storyAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        storyboard: {
            type: Type.ARRAY,
            description: "The story broken down into a sequence of comic panels.",
            items: {
                type: Type.OBJECT,
                properties: {
                    panel_number: { type: Type.INTEGER, description: "Sequential number of the panel." },
                    setting: { type: Type.STRING, description: "Short description of the location and environment." },
                    characters: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of character names present in the panel." },
                    action: { type: Type.STRING, description: "A detailed, one-to-two-sentence description of what's happening." },
                    dialogue: { type: Type.STRING, description: "The text spoken by characters in the panel. Format as 'Character: Line'. Use 'Narrator:' for narration." },
                    internal_monologue: { type: Type.STRING, description: "Any thought bubbles or inner monologue text. Format as 'Character (thought): text'." }
                },
                 required: ["panel_number", "setting", "characters", "action", "dialogue", "internal_monologue"]
            }
        }
    },
    required: ["storyboard"]
};

const characterDescriptionSchema = {
    type: Type.OBJECT,
    properties: {
        characters: {
            type: Type.ARRAY,
            description: "List of characters with their generated descriptions.",
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING, description: "A detailed visual description of the character inferred from the story. Should be at least 15 words long." }
                },
                required: ["name", "description"]
            }
        }
    },
    required: ["characters"]
};

export const analyzeStory = async (story: string, apiKey: string): Promise<{ storyboard: StoryboardPanel[] }> => {
    if (!apiKey) throw new Error("API Key is not provided.");
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Analyze the following story and break it down into a logical sequence of comic book panels. For each panel, identify the setting, characters, action, dialogue, and any internal monologue. Ensure the output is a valid JSON object matching the provided schema.

STORY:
---
${story}
---
`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: storyAnalysisSchema,
        },
    });
    
    const jsonString = response.text.trim();
    return JSON.parse(jsonString) as { storyboard: StoryboardPanel[] };
};

export const generateCharacterDescriptions = async (storyboard: StoryboardPanel[], characterNames: string[], apiKey: string): Promise<Omit<Character, 'id'>[]> => {
    if (!apiKey) throw new Error("API Key is not provided.");
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Based on the following comic book storyboard, generate a detailed visual description for each of the main characters listed. Infer their appearance, clothing, and general demeanor from their actions and the story's context.

    CHARACTERS TO DESCRIBE:
    - ${characterNames.join('\n- ')}

    STORYBOARD (Actions & Settings):
    ---
    ${storyboard.map(p => `Panel ${p.panel_number} (${p.setting}): ${p.action}`).join('\n')}
    ---

    Provide a plausible, creative description for each character. The output must be a valid JSON object matching the schema.`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: characterDescriptionSchema,
        },
    });

    const jsonString = response.text.trim();
    const result = JSON.parse(jsonString) as { characters: Omit<Character, 'id'>[] };
    return result.characters;
}


const applyCharacterDirectives = (description: string): string => {
    // This is the mandatory rule from the prompt.
    if (description.toLowerCase().includes('crossdress')) {
        return description.replace(/crossdressed character/gi, 'transgender woman') + '. Ensure the character is depicted as a beautiful, feminine trans woman, with soft features and no facial hair.';
    }
    return description;
}

const generateImagePrompt = (panel: StoryboardPanel, customization: CustomizationData): string => {
    const { style, characters } = customization;

    // Create a detailed "Dramatis Personae" for the AI to reference.
    const characterSheet = characters.map(char => {
        const finalDescription = applyCharacterDirectives(char.description);
        return `- ${char.name} (ID: ${char.id}): ${finalDescription}`;
    }).join('\n');

    const charactersInPanel = panel.characters.length > 0
        ? `Characters in this panel: ${panel.characters.join(', ')}.`
        : 'No characters are explicitly mentioned in this panel.';

    const prompt = `
PRIMARY DIRECTIVE: Your most important task is to maintain visual consistency for all characters based on the CHARACTER SHEET provided below. This overrides all other instructions.

CHARACTER SHEET (DRAMATIS PERSONAE):
---
${characterSheet}
---

PANEL GENERATION INSTRUCTIONS:
- Style: Create a single comic book panel image in the following style: ${style.prompt}
- Setting: ${panel.setting}
- Action: ${panel.action}
- ${charactersInPanel}
- Aspect Ratio: The image must have a 4:3 aspect ratio.
- IMPORTANT: Do NOT include any text, speech bubbles, or sound effects in the image itself.
`;
    
    return prompt.trim();
};


export const generateComicImages = async (
    storyboard: StoryboardPanel[],
    customization: CustomizationData,
    onProgress: (progress: { current: number, total: number }, newPanel?: ComicPanelData) => void,
    apiKey: string
): Promise<ComicPage[]> => {
    if (!apiKey) throw new Error("API Key is not provided.");
    const ai = new GoogleGenAI({ apiKey });

    const MAX_PANELS = 400; // 100 pages * 4 panels/page
    const PANELS_PER_PAGE = 4;
    const panelsToProcess = storyboard.slice(0, MAX_PANELS);

    const MODEL = 'gemini-2.5-flash-image-preview';

    const generatedPanels: ComicPanelData[] = [];
    const totalPanelsToGenerate = panelsToProcess.length;

    for (let i = 0; i < totalPanelsToGenerate; i++) {
        const panel = panelsToProcess[i];
        const imagePrompt = generateImagePrompt(panel, customization);
        
        let base64ImageBytes = '';
        const generatedBy = MODEL;
        const MAX_RETRIES = 3;
        let success = false;

        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                console.log(`Panel ${i + 1}: Attempt ${attempt} generating with ${MODEL}`);
                const response = await ai.models.generateContent({
                    model: MODEL,
                    contents: { parts: [{ text: imagePrompt }] },
                    config: {
                        responseModalities: [Modality.IMAGE, Modality.TEXT],
                    },
                });

                const imagePart = response.candidates?.[0]?.content?.parts.find(part => part.inlineData);
                if (!imagePart || !imagePart.inlineData) {
                    throw new Error("No image data found in the response.");
                }
                base64ImageBytes = imagePart.inlineData.data;
                success = true;
                break; // Exit retry loop on success

            } catch (error) {
                console.error(`Attempt ${attempt} for panel ${i + 1} failed with ${MODEL}.`, error);
                if (attempt < MAX_RETRIES) {
                    const delay = 1000 * attempt * 2; // 2s, 4s
                    console.log(`Waiting ${delay}ms before next attempt.`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }
        }
        
        if (!success) {
            console.error(`Image generation ultimately failed for panel ${i + 1}. Creating a placeholder.`);
            const failedPanel = { 
                ...panel, 
                imageUrl: '', // An empty string will be handled by the frontend
                generatedBy: 'failed' 
            };
            generatedPanels.push(failedPanel);
            onProgress({ current: i + 1, total: totalPanelsToGenerate }, failedPanel);

            if (i < totalPanelsToGenerate - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            continue; // Go to the next panel
        }
        
        const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
        
        const newPanel = { ...panel, imageUrl, generatedBy };
        generatedPanels.push(newPanel);
        onProgress({ current: i + 1, total: totalPanelsToGenerate }, newPanel);

        // Add a delay to avoid hitting rate limits on sequential successful requests.
        if (i < totalPanelsToGenerate - 1) {
            await new Promise(resolve => setTimeout(resolve, 5000)); // 5-second delay
        }
    }

    const pages: ComicPage[] = [];
    for (let i = 0; i < generatedPanels.length; i += PANELS_PER_PAGE) {
        pages.push({
            pageNumber: (i / PANELS_PER_PAGE) + 1,
            panels: generatedPanels.slice(i, i + PANELS_PER_PAGE)
        });
    }

    return pages;
};
