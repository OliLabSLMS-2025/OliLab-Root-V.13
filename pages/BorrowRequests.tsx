import React, { useState, useMemo } from 'react';
import { useInventory } from '../context/InventoryContext';
import { BorrowRequest, BorrowRequestStatus } from '../types';
import { Modal } from '../components/Modal';

const StatusBadge: React.FC<{ status: BorrowRequestStatus }> = ({ status }) => {
    const baseClasses = "px-2 py-1 text-xs font-semibold rounded-full whitespace-nowrap";
    const statusMap = {
        [BorrowRequestStatus.PENDING]: { text: "Pending", classes: "bg-yellow-900 text-yellow-300" },
        [BorrowRequestStatus.APPROVED]: { text: "On Loan", classes: "bg-blue-900 text-blue-300" },
        [BorrowRequestStatus.DENIED]: { text: "Denied", classes: "bg-red-900 text-red-300" },
        [BorrowRequestStatus.RETURNED]: { text: "Returned", classes: "bg-green-900 text-green-300" },
    };
    const { text, classes } = statusMap[status];
    return <span className={`${baseClasses} ${classes}`}>{text}</span>;
};

type RequestWithUserData = BorrowRequest & { userName: string; itemName: string };

export const BorrowRequests: React.FC = () => {
  const { state, dispatch } = useInventory();
  const [activeTab, setActiveTab] = useState<'pending' | 'loan' | 'history'>('pending');
  
  // Modal states
  const [isApproveModalOpen, setApproveModalOpen] = useState(false);
  const [isDenyModalOpen, setDenyModalOpen] = useState(false);
  const [requestToAction, setRequestToAction] = useState<RequestWithUserData | null>(null);
  const [processingReason, setProcessingReason] = useState('');

  const { pending, onLoan, history } = useMemo(() => {
    const pending: RequestWithUserData[] = [];
    const onLoan: RequestWithUserData[] = [];
    const history: RequestWithUserData[] = [];
    
    const requestsWithData = state.borrowRequests.map(req => {
        const user = state.users.find(u => u.id === req.userId);
        const item = state.items.find(i => i.id === req.itemId);
        return {
            ...req,
            userName: user?.fullName || 'Unknown User',
            itemName: item?.name || 'Unknown Item',
        };
    }).sort((a,b) => new Date(b.requestTimestamp).getTime() - new Date(a.requestTimestamp).getTime());

    requestsWithData.forEach(req => {
        if(req.status === BorrowRequestStatus.PENDING) pending.push(req);
        else if (req.status === BorrowRequestStatus.APPROVED) onLoan.push(req);
        else history.push(req);
    });

    return { pending, onLoan, history };
  }, [state.borrowRequests, state.users, state.items]);
  
  const openApproveModal = (req: RequestWithUserData) => {
    setRequestToAction(req);
    setProcessingReason('');
    setApproveModalOpen(true);
  };
  
  const handleApproveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestToAction) return;
    dispatch({ type: 'APPROVE_BORROW_REQUEST', payload: { requestId: requestToAction.id, reason: processingReason } });
    setApproveModalOpen(false);
  };

  const openDenyModal = (req: RequestWithUserData) => {
    setRequestToAction(req);
    setProcessingReason('');
    setDenyModalOpen(true);
  };
  
  const handleDenySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestToAction || !processingReason.trim()) return;
    dispatch({ type: 'DENY_BORROW_REQUEST', payload: { requestId: requestToAction.id, reason: processingReason } });
    setDenyModalOpen(false);
  };
  
  const handleReturn = (requestId: string) => {
    dispatch({ type: 'RETURN_ITEM', payload: { requestId } });
  };

  const renderRequestList = (requests: RequestWithUserData[]) => {
      if (requests.length === 0) {
          return <p className="text-center py-8 text-slate-400">No requests in this category.</p>
      }
      return (
        <div className="space-y-4">
            {requests.map(req => (
                <div key={req.id} className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                      <div>
                          <div className="flex items-center gap-3">
                              <h3 className="text-lg font-semibold text-white">{req.itemName} (x{req.quantity})</h3>
                              {activeTab !== 'pending' && <StatusBadge status={req.status} />}
                          </div>
                          <p className="text-sm text-slate-400">Requested by: <span className="font-medium text-slate-300">{req.userName}</span></p>
                          <p className="text-xs text-slate-500 mt-1">
                              {new Date(req.requestTimestamp).toLocaleString()}
                          </p>
                      </div>
                      <div className="flex gap-2 flex-shrink-0 self-end sm:self-center">
                          {req.status === BorrowRequestStatus.PENDING && (
                              <>
                                  <button onClick={() => openApproveModal(req)} className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded-md text-sm font-semibold">Approve</button>
                                  <button onClick={() => openDenyModal(req)} className="px-3 py-1 bg-red-600 hover:bg-red-700 rounded-md text-sm font-semibold">Deny</button>
                              </>
                          )}
                          {req.status === BorrowRequestStatus.APPROVED && (
                              <button onClick={() => handleReturn(req.id)} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded-md text-sm font-semibold">Mark as Returned</button>
                          )}
                      </div>
                  </div>
                  {req.processingReason && (
                    <div className="mt-3 pt-3 border-t border-slate-700/50">
                        <p className={`text-sm ${req.status === BorrowRequestStatus.DENIED ? 'text-red-400' : 'text-slate-400'}`}>
                          <strong className={`font-semibold ${req.status === BorrowRequestStatus.DENIED ? 'text-red-300' : 'text-slate-300'}`}>Admin Note:</strong> {req.processingReason}
                        </p>
                    </div>
                  )}
                </div>
            ))}
        </div>
      );
  };

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-3xl font-bold text-white mb-6">Borrow Requests</h1>

      <div className="border-b border-slate-700 mb-6">
        <nav className="-mb-px flex space-x-6 overflow-x-auto" aria-label="Tabs">
            <button onClick={() => setActiveTab('pending')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors relative ${activeTab === 'pending' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
                Pending
                {pending.length > 0 && <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full">{pending.length}</span>}
            </button>
            <button onClick={() => setActiveTab('loan')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'loan' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
                On Loan ({onLoan.length})
            </button>
            <button onClick={() => setActiveTab('history')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'history' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
                History
            </button>
        </nav>
      </div>

      <div>
        {activeTab === 'pending' && renderRequestList(pending)}
        {activeTab === 'loan' && renderRequestList(onLoan)}
        {activeTab === 'history' && renderRequestList(history)}
      </div>

      <Modal isOpen={isApproveModalOpen} onClose={() => setApproveModalOpen(false)} title={`Approve Request: ${requestToAction?.itemName}`}>
        <form onSubmit={handleApproveSubmit} className="space-y-4">
          <div>
            <label htmlFor="approveReason" className="block mb-2 text-sm font-medium text-slate-300">Reason for Approval (Optional)</label>
            <textarea id="approveReason" value={processingReason} onChange={e => setProcessingReason(e.target.value)} placeholder="e.g., Handle with care." rows={3} className="w-full bg-slate-700 border border-slate-600 rounded-lg p-2.5" />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setApproveModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
            <button type="submit" className="py-2 px-4 bg-green-600 hover:bg-green-700 rounded-lg transition-colors">Confirm Approval</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isDenyModalOpen} onClose={() => setDenyModalOpen(false)} title={`Deny Request: ${requestToAction?.itemName}`}>
        <form onSubmit={handleDenySubmit} className="space-y-4">
          <div>
            <label htmlFor="denyReason" className="block mb-2 text-sm font-medium text-slate-300">Reason for Denial (Required)</label>
            <textarea id="denyReason" value={processingReason} onChange={e => setProcessingReason(e.target.value)} placeholder="e.g., Item unavailable, insufficient reason..." required rows={3} className="w-full bg-slate-700 border border-slate-600 rounded-lg p-2.5" />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setDenyModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
            <button type="submit" className="py-2 px-4 bg-red-600 hover:bg-red-700 rounded-lg transition-colors">Confirm Denial</button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
