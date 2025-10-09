import React, { useMemo } from 'react';
import { useInventory } from '../context/InventoryContext';
import { BorrowRequestStatus } from '../types';
import { IconPrinter } from '../components/icons';
import { useAuth } from '../context/AuthContext';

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


export const MyBorrows: React.FC = () => {
  const { state } = useInventory();
  const { currentUser } = useAuth();

  const myRequests = useMemo(() => {
    if (!currentUser) return [];
    
    return state.borrowRequests
        .filter(req => req.userId === currentUser.id)
        .map(req => {
            const item = state.items.find(i => i.id === req.itemId);
            return {
                ...req,
                itemName: item?.name || 'Unknown Item',
            };
        })
        .sort((a,b) => new Date(b.requestTimestamp).getTime() - new Date(a.requestTimestamp).getTime());
  }, [state.borrowRequests, state.items, currentUser]);


  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold text-white print-text-black">My Borrowing History</h1>
        <button
            onClick={() => window.print()}
            className="flex items-center justify-center px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors button-print-hide"
        >
            <IconPrinter />
            <span>Print</span>
        </button>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-lg overflow-hidden print-bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-300">
            <thead className="text-xs text-slate-400 uppercase bg-slate-700/50 print-text-black">
              <tr>
                <th scope="col" className="px-6 py-3">Item Name</th>
                <th scope="col" className="px-6 py-3">Quantity</th>
                <th scope="col" className="px-6 py-3">Date Requested</th>
                <th scope="col" className="px-6 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {myRequests.map(req => (
                <React.Fragment key={req.id}>
                  <tr className="border-b border-slate-700 hover:bg-slate-700/30 transition-colors print-text-black">
                    <td className="px-6 py-4 font-medium text-white print-text-black whitespace-nowrap">{req.itemName}</td>
                    <td className="px-6 py-4">{req.quantity}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{new Date(req.requestTimestamp).toLocaleString()}</td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={req.status} />
                    </td>
                  </tr>
                  {req.processingReason && (
                    <tr className="bg-slate-800/50 print-bg-white">
                      <td colSpan={4} className="px-6 py-2 text-xs text-slate-400 print-text-black border-b border-slate-700">
                        <strong className="text-slate-300">Admin Note:</strong> {req.processingReason}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {myRequests.length === 0 && (
                <tr>
                    <td colSpan={4} className="text-center py-8 text-slate-400 print-text-black">You have not requested any items yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
