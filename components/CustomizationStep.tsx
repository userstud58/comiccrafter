
import React, { useState, useEffect } from 'react';
import { Character, CustomizationData, VisualStyle } from '../types';
import { VISUAL_STYLES } from '../constants';

interface CustomizationStepProps {
    characters: Character[];
    totalPanels: number;
    onSubmit: (data: CustomizationData) => void;
    error?: string | null;
}

const CharacterCard: React.FC<{ character: Character; onChange: (id: string, description: string) => void }> = ({ character, onChange }) => {
    return (
        <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
            <h4 className="text-lg font-bold text-indigo-400">{character.name}</h4>
            <p className="text-sm text-slate-400 mb-2">Provide a detailed visual description.</p>
            <textarea
                value={character.description}
                onChange={(e) => onChange(character.id, e.target.value)}
                placeholder={`e.g., A tall woman with long, flowing red hair, wearing futuristic silver armor...`}
                className="w-full h-24 p-2 bg-slate-900 border border-slate-600 rounded-md text-slate-200 focus:ring-2 focus:ring-indigo-500 transition"
            />
        </div>
    );
};


const CustomizationStep: React.FC<CustomizationStepProps> = ({ characters, totalPanels, onSubmit, error }) => {
    const [customCharacters, setCustomCharacters] = useState<Character[]>(characters);
    const [selectedStyle, setSelectedStyle] = useState<VisualStyle>(VISUAL_STYLES[0]);

    const PANELS_PER_PAGE = 4;
    const MAX_PAGES = 100;
    const MAX_PANELS = MAX_PAGES * PANELS_PER_PAGE;
    const calculatedPages = Math.ceil(Math.min(totalPanels, MAX_PANELS) / PANELS_PER_PAGE);


    useEffect(() => {
        setCustomCharacters(characters);
    }, [characters]);

    const handleCharacterChange = (id: string, description: string) => {
        setCustomCharacters(prev => prev.map(c => c.id === id ? { ...c, description } : c));
    };

    const isSubmittable = customCharacters.every(c => c.description.trim().length > 10) && totalPanels > 0;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmittable) {
            onSubmit({
                style: selectedStyle,
                characters: customCharacters,
            });
        }
    };

    return (
        <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
                <h2 className="text-4xl font-bold text-indigo-400 mb-2 font-comic">Customize Your Comic</h2>
                <p className="text-lg text-slate-300">Define the look and feel of your creation.</p>
            </div>

            {error && <div className="bg-red-900 border border-red-500 text-red-200 px-4 py-3 rounded-lg relative mb-6 w-full" role="alert">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-12">
                {/* Style Selection */}
                <section>
                    <h3 className="text-2xl font-bold mb-4 border-b-2 border-slate-700 pb-2">1. Select Visual Style</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        {VISUAL_STYLES.map(style => (
                            <button
                                type="button"
                                key={style.id}
                                onClick={() => setSelectedStyle(style)}
                                className={`p-4 rounded-lg border-2 transition text-center ${selectedStyle.id === style.id ? 'border-indigo-500 bg-indigo-900/50' : 'border-slate-700 bg-slate-800 hover:border-indigo-600'}`}
                            >
                                {style.name}
                            </button>
                        ))}
                    </div>
                </section>

                {/* Character Definitions */}
                {customCharacters.length > 0 && (
                    <section>
                        <h3 className="text-2xl font-bold mb-4 border-b-2 border-slate-700 pb-2">2. Define Characters</h3>
                        <p className="text-slate-400 mb-4 text-sm">Our AI has generated initial descriptions. Feel free to edit them for better results. Minimum 10 characters per description.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {customCharacters.map(char => (
                                <CharacterCard key={char.id} character={char} onChange={handleCharacterChange} />
                            ))}
                        </div>
                    </section>
                )}


                {/* Layout Information */}
                <section>
                     <h3 className="text-2xl font-bold mb-4 border-b-2 border-slate-700 pb-2">3. Layout Information</h3>
                     <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                        <p className="text-slate-300">Your comic will be generated with a layout of <span className="font-bold text-indigo-300">{PANELS_PER_PAGE}</span> panels per page.</p>
                        <p className="text-slate-300 mt-2">Based on your story's <span className="font-bold text-indigo-300">{totalPanels}</span> panels, this will result in a comic of <span className="font-bold text-indigo-300">{calculatedPages}</span> pages.</p>
                        {totalPanels > MAX_PANELS && (
                            <p className="text-amber-400 mt-4 text-sm font-semibold">
                                Note: Your story is very long. It will be automatically truncated to fit the maximum limit of {MAX_PAGES} pages ({MAX_PANELS} panels).
                            </p>
                        )}
                     </div>
                </section>

                <div className="pt-6 border-t border-slate-700">
                     <button
                        type="submit"
                        disabled={!isSubmittable}
                        className="w-full flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg text-lg transition duration-300"
                    >
                        <span>Generate Comic!</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 ml-2" viewBox="0 0 20 20" fill="currentColor">
                           <path d="M5 4a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2H5zm10 1H5a1 1 0 00-1 1v6a1 1 0 001 1h10a1 1 0 001-1V6a1 1 0 00-1-1z" />
                           <path d="M6 9a1 1 0 011-1h1a1 1 0 110 2H7a1 1 0 01-1-1zm3 0a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1zm3 0a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1z" />
                        </svg>
                    </button>
                    {!isSubmittable && <p className="text-center text-red-400 text-sm mt-2">Please complete all character descriptions or ensure your story has panels.</p>}
                </div>
            </form>
        </div>
    );
};

export default CustomizationStep;