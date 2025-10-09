import React, { useState, useMemo } from 'react';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import { Suggestion, SuggestionStatus } from '../types';
import { IconPlusCircle } from '../components/icons';
import { ITEM_CATEGORIES } from '../constants';

const StatusBadge: React.FC<{ status: SuggestionStatus }> = ({ status }) => {
    const baseClasses = "px-2 py-1 text-xs font-semibold rounded-full";
    const statusMap = {
        [SuggestionStatus.PENDING]: { text: "Pending", classes: "bg-yellow-900 text-yellow-300" },
        [SuggestionStatus.APPROVED]: { text: "Approved", classes: "bg-green-900 text-green-300" },
        [SuggestionStatus.DENIED]: { text: "Denied", classes: "bg-red-900 text-red-300" },
    };
    const { text, classes } = statusMap[status];
    return <span className={`${baseClasses} ${classes}`}>{text}</span>;
};


export const Suggestions: React.FC = () => {
    const { state, dispatch } = useInventory();
    const { currentUser } = useAuth();
    
    const [isSuggestModalOpen, setSuggestModalOpen] = useState(false);
    const [suggestionForm, setSuggestionForm] = useState({ itemName: '', category: ITEM_CATEGORIES[0], reason: '' });
    
    const [isApproveModalOpen, setApproveModalOpen] = useState(false);
    const [isDenyModalOpen, setDenyModalOpen] = useState(false);
    const [selectedSuggestion, setSelectedSuggestion] = useState<Suggestion | null>(null);
    const [approveQuantity, setApproveQuantity] = useState(10);
    const [denialReason, setDenialReason] = useState('');
    const [adminTab, setAdminTab] = useState<'pending' | 'processed'>('pending');

    const handleSuggestSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) return;
        dispatch({
            type: 'ADD_SUGGESTION',
            payload: { ...suggestionForm, userId: currentUser.id }
        });
        setSuggestModalOpen(false);
        setSuggestionForm({ itemName: '', category: ITEM_CATEGORIES[0], reason: '' });
    };

    const openApproveModal = (suggestion: Suggestion) => {
        setSelectedSuggestion(suggestion);
        setApproveModalOpen(true);
    };

    const handleApproveSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSuggestion) return;
        dispatch({
            type: 'APPROVE_SUGGESTION',
            payload: { suggestionId: selectedSuggestion.id, totalQuantity: approveQuantity }
        });
        setApproveModalOpen(false);
        setSelectedSuggestion(null);
    };

    const openDenyModal = (suggestion: Suggestion) => {
        setSelectedSuggestion(suggestion);
        setDenialReason('');
        setDenyModalOpen(true);
    };

    const handleDenySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSuggestion || !denialReason.trim()) return;
        dispatch({
            type: 'DENY_SUGGESTION',
            payload: { suggestionId: selectedSuggestion.id, reason: denialReason }
        });
        setDenyModalOpen(false);
        setSelectedSuggestion(null);
    };

    const mySuggestions = useMemo(() => {
        if (!currentUser) return [];
        return state.suggestions
            .filter(s => s.userId === currentUser.id)
            .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [state.suggestions, currentUser]);
    
    type SuggestionWithUser = Suggestion & { userName: string };

    const { pendingSuggestions, processedSuggestions } = useMemo(() => {
        const pending: SuggestionWithUser[] = [];
        const processed: SuggestionWithUser[] = [];
        
        const suggestionsWithUser: SuggestionWithUser[] = state.suggestions.map(suggestion => {
            const user = state.users.find(u => u.id === suggestion.userId);
            return { ...suggestion, userName: user?.fullName || 'Unknown User' };
        });

        suggestionsWithUser.forEach(s => {
            if (s.status === SuggestionStatus.PENDING) {
                pending.push(s);
            } else {
                processed.push(s);
            }
        });

        pending.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        processed.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        return { pendingSuggestions: pending, processedSuggestions: processed };
    }, [state.suggestions, state.users]);


    if (!currentUser) return null;

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-white">Item Suggestions</h1>
                {!currentUser.isAdmin && (
                    <button onClick={() => setSuggestModalOpen(true)} className="flex items-center justify-center bg-emerald-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-emerald-700 transition-colors">
                        <IconPlusCircle />
                        Suggest New Item
                    </button>
                )}
            </div>

            {currentUser.isAdmin && (
                <>
                    <div className="border-b border-slate-700 mb-6">
                        <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                            <button onClick={() => setAdminTab('pending')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${adminTab === 'pending' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
                                Pending ({pendingSuggestions.length})
                            </button>
                            <button onClick={() => setAdminTab('processed')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${adminTab === 'processed' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
                                Processed
                            </button>
                        </nav>
                    </div>

                    <div className="space-y-4">
                        {(adminTab === 'pending' ? pendingSuggestions : processedSuggestions).map(suggestion => (
                            <div key={suggestion.id} className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <h3 className="text-lg font-semibold text-white">{suggestion.itemName}</h3>
                                            <StatusBadge status={suggestion.status} />
                                        </div>
                                        <p className="text-sm text-slate-400">Category: {suggestion.category}</p>
                                        <p className="text-sm text-slate-300 mt-2">Reason: <span className="font-normal text-slate-400">{suggestion.reason}</span></p>
                                        <p className="text-xs text-slate-500 mt-2">Suggested by {suggestion.userName} on {new Date(suggestion.timestamp).toLocaleDateString()}</p>
                                    </div>
                                    {suggestion.status === SuggestionStatus.PENDING && (
                                        <div className="flex gap-2 flex-shrink-0 ml-4">
                                            <button onClick={() => openApproveModal(suggestion)} className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded-md text-sm font-semibold">Approve</button>
                                            <button onClick={() => openDenyModal(suggestion)} className="px-3 py-1 bg-red-600 hover:bg-red-700 rounded-md text-sm font-semibold">Deny</button>
                                        </div>
                                    )}
                                </div>
                                {suggestion.status === SuggestionStatus.DENIED && suggestion.denialReason && (
                                    <div className="mt-3 pt-3 border-t border-slate-700/50">
                                        <p className="text-sm text-red-400"><strong className="font-semibold text-red-300">Denial Reason:</strong> {suggestion.denialReason}</p>
                                    </div>
                                )}
                            </div>
                        ))}
                         {adminTab === 'pending' && pendingSuggestions.length === 0 && <p className="text-slate-400 text-center py-8">No pending suggestions.</p>}
                         {adminTab === 'processed' && processedSuggestions.length === 0 && <p className="text-slate-400 text-center py-8">No suggestions have been processed yet.</p>}
                    </div>
                </>
            )}

            {!currentUser.isAdmin && (
                <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-lg overflow-hidden">
                    <table className="w-full text-sm text-left text-slate-300">
                        <thead className="text-xs text-slate-400 uppercase bg-slate-700/50">
                            <tr>
                                <th scope="col" className="px-6 py-3">Item Name</th>
                                <th scope="col" className="px-6 py-3">Status</th>
                                <th scope="col" className="px-6 py-3">Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {mySuggestions.map(s => (
                                <tr key={s.id} className="border-b border-slate-700 hover:bg-slate-700/30 transition-colors">
                                    <td className="px-6 py-4 font-medium text-white">{s.itemName}</td>
                                    <td className="px-6 py-4"><StatusBadge status={s.status} /></td>
                                    <td className="px-6 py-4">
                                        <p className="text-slate-400 text-xs">Suggested on {new Date(s.timestamp).toLocaleDateString()}</p>
                                        {s.status === SuggestionStatus.DENIED && s.denialReason && (
                                            <p className="text-red-400 text-xs mt-1"><strong>Reason:</strong> {s.denialReason}</p>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {mySuggestions.length === 0 && (
                                <tr>
                                    <td colSpan={3} className="text-center py-8 text-slate-400">You haven't made any suggestions yet.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
            
            <Modal isOpen={isSuggestModalOpen} onClose={() => setSuggestModalOpen(false)} title="Suggest a New Item">
                <form onSubmit={handleSuggestSubmit} className="space-y-4">
                    <input type="text" value={suggestionForm.itemName} onChange={e => setSuggestionForm(f => ({...f, itemName: e.target.value}))} placeholder="Item Name" required className="w-full bg-slate-700 border border-slate-600 rounded-lg p-2.5" />
                    <select value={suggestionForm.category} onChange={e => setSuggestionForm(f => ({...f, category: e.target.value}))} required className="w-full bg-slate-700 border border-slate-600 rounded-lg p-2.5">
                       {ITEM_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                    <textarea value={suggestionForm.reason} onChange={e => setSuggestionForm(f => ({...f, reason: e.target.value}))} placeholder="Reason for suggesting this item" required rows={3} className="w-full bg-slate-700 border border-slate-600 rounded-lg p-2.5" />
                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={() => setSuggestModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
                        <button type="submit" className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors">Submit Suggestion</button>
                    </div>
                </form>
            </Modal>

            <Modal isOpen={isApproveModalOpen} onClose={() => setApproveModalOpen(false)} title={`Approve: ${selectedSuggestion?.itemName}`}>
                <form onSubmit={handleApproveSubmit} className="space-y-4">
                    <p>This will add the item to the inventory. Please specify the initial quantity.</p>
                    <div>
                        <label htmlFor="quantity" className="block mb-2 text-sm font-medium text-slate-300">Total Quantity</label>
                        <input type="number" id="quantity" value={approveQuantity} onChange={(e) => setApproveQuantity(parseInt(e.target.value, 10))} min="1" className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={() => setApproveModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
                        <button type="submit" className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors">Approve & Add Item</button>
                    </div>
                </form>
            </Modal>

            <Modal isOpen={isDenyModalOpen} onClose={() => setDenyModalOpen(false)} title={`Deny: ${selectedSuggestion?.itemName}`}>
                 <form onSubmit={handleDenySubmit} className="space-y-4">
                    <div>
                        <label htmlFor="denialReason" className="block mb-2 text-sm font-medium text-slate-300">Reason for Denial (Required)</label>
                        <textarea id="denialReason" value={denialReason} onChange={e => setDenialReason(e.target.value)} placeholder="e.g., Duplicate item, not suitable for lab..." required rows={3} className="w-full bg-slate-700 border border-slate-600 rounded-lg p-2.5" />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={() => setDenyModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
                        <button type="submit" className="py-2 px-4 bg-red-600 hover:bg-red-700 rounded-lg transition-colors">Confirm Deny</button>
                    </div>
                </form>
            </Modal>

        </div>
    );
};