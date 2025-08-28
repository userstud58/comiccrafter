
import React, { useState, useCallback } from 'react';
import { AppStep, StoryboardPanel, Character, CustomizationData, ComicPage, ComicPanelData } from './types';
import Header from './components/Header';
import ApiKeyInputStep from './components/ApiKeyInputStep';
import StoryInputStep from './components/StoryInputStep';
import CustomizationStep from './components/CustomizationStep';
import GenerationStep from './components/GenerationStep';
import ComicViewerStep from './components/ComicViewerStep';
import { analyzeStory, generateCharacterDescriptions, generateComicImages } from './services/geminiService';

const App: React.FC = () => {
    const [apiKey, setApiKey] = useState<string>('');
    const [step, setStep] = useState<AppStep>(AppStep.ApiKeyInput);
    const [story, setStory] = useState<string>('');
    const [storyboard, setStoryboard] = useState<StoryboardPanel[]>([]);
    const [characters, setCharacters] = useState<Character[]>([]);
    const [comicPages, setComicPages] = useState<ComicPage[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [generationProgress, setGenerationProgress] = useState<{ current: number, total: number }>({ current: 0, total: 0 });
    const [liveGeneratedPanels, setLiveGeneratedPanels] = useState<ComicPanelData[]>([]);


    const handleReset = () => {
        setStep(AppStep.ApiKeyInput);
        setApiKey('');
        setStory('');
        setStoryboard([]);
        setCharacters([]);
        setComicPages([]);
        setError(null);
        setGenerationProgress({ current: 0, total: 0 });
        setLiveGeneratedPanels([]);
    };

    const handleApiKeySubmit = (key: string) => {
        setApiKey(key);
        setStep(AppStep.StoryInput);
    };

    const handleStorySubmit = useCallback(async (currentStory: string) => {
        if (!apiKey) {
            setError("API Key not found. Please start over by entering a key.");
            setStep(AppStep.ApiKeyInput);
            return;
        }
        setStep(AppStep.Analyzing);
        setError(null);
        setStory(currentStory);
        try {
            // Step 1: Analyze story into a storyboard
            const storyResult = await analyzeStory(currentStory, apiKey);
            setStoryboard(storyResult.storyboard);

            // Deduplicate character names from the storyboard
            const characterNames = new Set<string>();
            storyResult.storyboard.forEach(panel => {
                panel.characters.forEach(char => characterNames.add(char));
            });

            if (characterNames.size > 0) {
                 // Step 2: Generate initial character descriptions
                setStep(AppStep.CharacterGen);
                const describedCharacters = await generateCharacterDescriptions(storyResult.storyboard, Array.from(characterNames), apiKey);
                 const finalCharacters: Character[] = describedCharacters.map(char => ({
                    ...char,
                    id: char.name.toLowerCase().replace(/\s+/g, '_'),
                }));
                 setCharacters(finalCharacters);
            } else {
                // No characters found, proceed with an empty array
                setCharacters([]);
            }

            setStep(AppStep.Customize);
        } catch (e) {
            console.error(e);
            setError('An AI error occurred. Please check your API key and story, then try again.');
            setStep(AppStep.StoryInput);
        }
    }, [apiKey]);

    const handleCustomizationSubmit = useCallback(async (customization: CustomizationData) => {
        if (!apiKey) {
            setError("API Key not found. Please start over by entering a key.");
            setStep(AppStep.ApiKeyInput);
            return;
        }
        setStep(AppStep.Generating);
        setError(null);
        setLiveGeneratedPanels([]);
        setGenerationProgress({ current: 0, total: storyboard.length });
        try {
            const pages = await generateComicImages(
                storyboard, 
                customization,
                (progress, newPanel) => {
                    setGenerationProgress(progress);
                    if (newPanel) {
                        setLiveGeneratedPanels(prev => [...prev, newPanel]);
                    }
                },
                apiKey
            );
            setComicPages(pages);
            setStep(AppStep.Complete);
        } catch (e) {
            console.error(e);
            setError('Failed to generate comic images. The AI may be experiencing high load. Please try again in a moment.');
            setStep(AppStep.Customize);
        }
    }, [storyboard, apiKey]);

    const renderStep = () => {
        switch (step) {
            case AppStep.ApiKeyInput:
                return <ApiKeyInputStep onSubmit={handleApiKeySubmit} />;
            case AppStep.StoryInput:
                return <StoryInputStep onSubmit={handleStorySubmit} error={error} />;
            case AppStep.Analyzing:
                return <GenerationStep status="Analyzing your story..." details="Our AI is identifying key plot points, characters, and scenes to create a storyboard." />;
            case AppStep.CharacterGen:
                return <GenerationStep status="Creating Characters..." details="The AI is now generating initial descriptions for your characters based on the story." />;
            case AppStep.Customize:
                return <CustomizationStep characters={characters} totalPanels={storyboard.length} onSubmit={handleCustomizationSubmit} error={error} />;
            case AppStep.Generating:
                return <GenerationStep 
                    status="Crafting your comic..." 
                    details="The AI is generating images for each panel. You can see the progress below."
                    progress={generationProgress}
                    panels={liveGeneratedPanels}
                />;
            case AppStep.Complete:
                return <ComicViewerStep pages={comicPages} />;
            default:
                return <ApiKeyInputStep onSubmit={handleApiKeySubmit} />;
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 font-sans">
            <Header onReset={handleReset} showReset={step !== AppStep.ApiKeyInput} />
            <main className="container mx-auto px-4 py-8">
                {renderStep()}
            </main>
        </div>
    );
};

export default App;
