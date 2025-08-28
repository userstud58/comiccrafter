import React from 'react';
import { ComicPanelData } from '../types';

interface ComicPanelProps {
    panel: ComicPanelData;
}

const ComicPanel: React.FC<ComicPanelProps> = ({ panel }) => {
    const hasDialogue = panel.dialogue && panel.dialogue.toLowerCase() !== 'none' && panel.dialogue.toLowerCase() !== 'n/a';
    const hasMonologue = panel.internal_monologue && panel.internal_monologue.toLowerCase() !== 'none' && panel.internal_monologue.toLowerCase() !== 'n/a';
    const hasAnyText = hasDialogue || hasMonologue;

    const isNarration = hasDialogue && panel.dialogue.toLowerCase().startsWith('narrator:');

    if (panel.generatedBy === 'failed' || !panel.imageUrl) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center border-2 border-black bg-red-100 text-red-700 p-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-2" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <p className="font-sans text-xs font-semibold text-center">Image generation failed for this panel.</p>
            </div>
        );
    }
    
    return (
        <div className="w-full h-full flex flex-col border-2 border-black bg-white overflow-hidden">
            {/* Image Container - flex-1 and min-h-0 ensure it takes up available space and doesn't collapse */}
            <div className="relative flex-1 bg-gray-700 min-h-0">
                <img src={panel.imageUrl} alt={`Panel ${panel.panel_number}: ${panel.action}`} className="absolute top-0 left-0 w-full h-full object-cover" />
            </div>

            {/* Text Container - Constrained height and scrollable */}
            {hasAnyText && (
                 <div className="flex-shrink-0 p-1.5 space-y-1 border-t-2 border-black text-black overflow-y-auto max-h-[40%]">
                    {isNarration && (
                         <div className="font-sans text-[10px] italic bg-gray-100 p-1 rounded">
                            <p>{panel.dialogue.replace(/narrator:/i, '').trim()}</p>
                         </div>
                    )}
                    {!isNarration && hasDialogue && (
                        <div className="font-comic text-[11px]">
                            <p>{panel.dialogue}</p>
                        </div>
                    )}
                    {hasMonologue && (
                        <div className="p-1 border-2 border-dashed border-gray-400 rounded-md font-sans italic text-[11px] text-gray-600">
                            <p>{panel.internal_monologue}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ComicPanel;