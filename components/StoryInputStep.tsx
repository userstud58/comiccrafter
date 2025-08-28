
import React, { useState } from 'react';

interface StoryInputStepProps {
    onSubmit: (story: string) => void;
    error?: string | null;
}

const StoryInputStep: React.FC<StoryInputStepProps> = ({ onSubmit, error }) => {
    const [story, setStory] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (story.trim().length > 50) { // Basic validation
            onSubmit(story);
        }
    };

    return (
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
            <h2 className="text-4xl font-bold text-indigo-400 mb-2 font-comic">Unleash Your Story</h2>
            <p className="text-lg text-slate-300 mb-8">
                Paste your story below. Our AI will analyze the narrative and prepare a storyboard for your comic.
            </p>
            {error && <div className="bg-red-900 border border-red-500 text-red-200 px-4 py-3 rounded-lg relative mb-6 w-full" role="alert">{error}</div>}
            <form onSubmit={handleSubmit} className="w-full">
                <textarea
                    value={story}
                    onChange={(e) => setStory(e.target.value)}
                    placeholder="Once upon a time, in a galaxy far, far away..."
                    className="w-full h-80 p-4 bg-slate-800 border-2 border-slate-700 rounded-lg text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-300 resize-none"
                />
                <button
                    type="submit"
                    disabled={story.trim().length <= 50}
                    className="mt-6 w-full flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg text-lg transition duration-300"
                >
                    <span>Analyze Story & Create Storyboard</span>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                </button>
                 <p className="text-sm text-slate-500 mt-2">Minimum 50 characters required.</p>
            </form>
        </div>
    );
};

export default StoryInputStep;
