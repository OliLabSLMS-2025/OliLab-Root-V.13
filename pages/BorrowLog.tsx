import React, { useMemo } from 'react';
import { useInventory } from '../context/InventoryContext';
import { LogAction } from '../types';
import { IconPrinter } from '../components/icons';


export const BorrowLog: React.FC = () => {
  const { state } = useInventory();
  
  const processedLogs = useMemo(() => {
    return state.logs.map(log => {
      const item = state.items.find(i => i.id === log.itemId);
      const user = state.users.find(u => u.id === log.userId);
      return {
        ...log,
        itemName: item?.name || 'Unknown Item',
        userName: user?.fullName || 'Unknown User',
      };
    }).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [state.logs, state.items, state.users]);


  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold text-white print-text-black">Historical Transaction Log</h1>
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
                <th scope="col" className="px-6 py-3">User</th>
                <th scope="col" className="px-6 py-3">Action</th>
                <th scope="col" className="px-6 py-3">Quantity</th>
                <th scope="col" className="px-6 py-3">Date</th>
            </tr>
            </thead>
            <tbody>
            {processedLogs.map(log => (
                <tr key={log.id} className="border-b border-slate-700 hover:bg-slate-700/30 transition-colors print-text-black">
                <td className="px-6 py-4 font-medium text-white print-text-black whitespace-nowrap">{log.itemName}</td>
                <td className="px-6 py-4 whitespace-nowrap">{log.userName}</td>
                <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${
                        log.action === LogAction.BORROW ? 'bg-red-900 text-red-300' : 'bg-green-900 text-green-300'
                    } print-text-black`}>
                    {log.action}
                    </span>
                </td>
                <td className="px-6 py-4">{log.quantity}</td>
                <td className="px-6 py-4 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
            ))}
                {processedLogs.length === 0 && (
                <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400 print-text-black">No transaction logs yet.</td>
                </tr>
                )}
            </tbody>
        </table>
        </div>
      </div>
    </div>
  );
};