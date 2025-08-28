
export enum AppStep {
    ApiKeyInput = 'api_key_input',
    StoryInput = 'story_input',
    Analyzing = 'analyzing',
    CharacterGen = 'character_gen',
    Customize = 'customize',
    Generating = 'generating',
    Complete = 'complete'
}

export interface StoryboardPanel {
    panel_number: number;
    setting: string;
    characters: string[];
    action: string;
    dialogue: string;
    internal_monologue: string;
}

export interface Character {
    id: string;
    name: string;
    description: string;
}

export interface VisualStyle {
    id: string;
    name: string;
    prompt: string;
}

export interface CustomizationData {
    style: VisualStyle;
    characters: Character[];
}

export interface ComicPanelData extends StoryboardPanel {
    imageUrl: string;
    generatedBy: string; // Model used for generation, e.g., 'imagen-4.0-generate-001'
}

export interface ComicPage {
    pageNumber: number;
    panels: ComicPanelData[];
}
