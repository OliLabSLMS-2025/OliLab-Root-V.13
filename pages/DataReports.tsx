import React, { useCallback } from 'react';
import { useInventory } from '../context/InventoryContext';
import { IconDownload, IconPrinter } from '../components/icons';

const downloadCSV = (csvContent: string, fileName: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

const convertToCSV = <T extends object>(data: T[]): string => {
    if (data.length === 0) return "";
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];
    for (const row of data) {
        const values = headers.map(header => {
            const value = (row as any)[header];
            const stringValue = String(value ?? '');
            // Escape commas and quotes by enclosing in double quotes
            if (/[",\n]/.test(stringValue)) {
                return `"${stringValue.replace(/"/g, '""')}"`;
            }
            return stringValue;
        });
        csvRows.push(values.join(','));
    }
    return csvRows.join('\n');
};


export const DataReports: React.FC = () => {
    const { state } = useInventory();

    const handleExportInventory = useCallback(() => {
        const csvData = convertToCSV(state.items);
        downloadCSV(csvData, 'olilab_inventory.csv');
    }, [state.items]);

    const handleExportUsers = useCallback(() => {
        const usersToExport = state.users.map(({ password_HACK, ...user }) => user);
        const csvData = convertToCSV(usersToExport);
        downloadCSV(csvData, 'olilab_users.csv');
    }, [state.users]);

    const handleExportLogs = useCallback(() => {
        const processedLogs = state.logs.map(log => {
            const item = state.items.find(i => i.id === log.itemId);
            const user = state.users.find(u => u.id === log.userId);
            return {
                logId: log.id,
                itemName: item?.name || 'N/A',
                userName: user?.fullName || 'N/A',
                action: log.action,
                quantity: log.quantity,
                timestamp: log.timestamp,
                relatedLogId: log.relatedLogId || ''
            };
        }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        const csvData = convertToCSV(processedLogs);
        downloadCSV(csvData, 'olilab_transaction_logs.csv');
    }, [state.items, state.logs, state.users]);

    return (
        <div className="p-4 md:p-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <h1 className="text-3xl font-bold text-white print-text-black">Data & Reports</h1>
                 <button
                    onClick={() => window.print()}
                    className="flex items-center justify-center px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors button-print-hide"
                >
                    <IconPrinter />
                    <span>Print Page</span>
                </button>
            </div>

            <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 print-bg-white">
                <h2 className="text-xl font-semibold text-white print-text-black">Data Export</h2>
                <p className="text-slate-400 mt-1 mb-4 print-text-black">Export your lab data to a CSV file, compatible with Excel or other spreadsheet software.</p>
                <div className="flex flex-wrap gap-4">
                    <button
                        onClick={handleExportInventory}
                        className="flex items-center justify-center px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors button-print-hide"
                    >
                        <IconDownload />
                        <span>Export Inventory</span>
                    </button>
                    <button
                        onClick={handleExportLogs}
                        className="flex items-center justify-center px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors button-print-hide"
                    >
                        <IconDownload />
                        <span>Export Logs</span>
                    </button>
                    <button
                        onClick={handleExportUsers}
                        className="flex items-center justify-center px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors button-print-hide"
                    >
                        <IconDownload />
                        <span>Export Users</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
