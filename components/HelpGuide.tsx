import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Modal } from './Modal';
import { IconHelpCircle, IconLoader, IconX } from './icons';
import { getHelpfulGuide } from '../services/geminiService';

export const HelpGuide: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const location = useLocation();

    const pageName = location.pathname.split('/')[1] || 'dashboard';
    const pageContext = pageName.charAt(0).toUpperCase() + pageName.slice(1);

    const handleAsk = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!question.trim()) return;

        setIsLoading(true);
        setAnswer('');
        const result = await getHelpfulGuide(pageContext, question);
        setAnswer(result);
        setIsLoading(false);
    };

    const togglePanel = () => {
        if (!isOpen) {
            setIsOpen(true);
            setIsModalOpen(true);
        } else {
            setIsModalOpen(false);
            // Allow animation to finish before hiding button content
            setTimeout(() => setIsOpen(false), 300);
        }
    };
    
    return (
        <>
            <div className="fixed bottom-6 right-6 z-40">
                <button
                    onClick={togglePanel}
                    className={`flex items-center justify-center bg-emerald-600 text-white font-semibold rounded-full shadow-lg hover:bg-emerald-700 transition-all duration-300 ease-in-out ${isOpen ? 'w-48' : 'w-14 h-14'}`}
                    style={{ height: '3.5rem' }}
                >
                    {isOpen ? (
                        <>
                            <span className="animate-in fade-in-0 duration-500">Ask Help</span>
                            <IconX />
                        </>
                    ) : (
                        <IconHelpCircle />
                    )}
                </button>
            </div>
            
            <Modal isOpen={isModalOpen} onClose={togglePanel} title={`OliLab Help: ${pageContext}`}>
                <div className="space-y-4">
                    <p className="text-sm text-slate-400">
                        Ask a question about the {pageContext} page or anything else in OliLab.
                    </p>
                    <form onSubmit={handleAsk} className="flex gap-2">
                        <input
                            type="text"
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                            placeholder="e.g., How do I add a new item?"
                            className="flex-grow bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !question.trim()}
                            className="flex items-center justify-center w-24 bg-emerald-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-emerald-700 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                        >
                            {isLoading ? <IconLoader /> : 'Ask'}
                        </button>
                    </form>

                    {(isLoading || answer) && (
                        <div className="mt-4 p-4 bg-slate-900 rounded-lg max-h-64 overflow-y-auto">
                            {isLoading && (
                                <div className="flex flex-col items-center justify-center text-slate-400">
                                    <IconLoader className="h-8 w-8 mb-2" />
                                    <p>Oli is thinking...</p>
                                </div>
                            )}
                            {answer && (
                                <div className="prose prose-sm prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: answer.replace(/\n/g, '<br />') }}></div>
                            )}
                        </div>
                    )}
                </div>
            </Modal>
        </>
    );
};
