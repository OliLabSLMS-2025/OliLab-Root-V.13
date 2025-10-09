import React, { useState, useCallback, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Modal } from './Modal';
import { IconUpload, IconArrowRight, IconLoader } from './icons';
import { useInventory } from '../context/InventoryContext';
import { GRADE_LEVELS } from '../constants';
import { User } from '../types';

type ImportStep = 'upload' | 'map' | 'review';
type RawRow = (string | number)[];
type MappedUser = Omit<User, 'id' | 'isAdmin' | 'role' | 'accountStatus'>;
type ValidationError = { rowIndex: number; errors: string[] };

const REQUIRED_FIELDS: { key: keyof MappedUser, label: string, example: string }[] = [
    { key: 'fullName', label: 'Full Name', example: 'John Carter' },
    { key: 'username', label: 'Username', example: 'jcarter' },
    { key: 'email', label: 'Email', example: 'j.carter@example.com' },
    { key: 'password_HACK', label: 'Password', example: 'userpass123' },
    { key: 'lrn', label: 'LRN (12 digits)', example: '123456789012' },
    { key: 'gradeLevel', label: 'Grade Level', example: 'Grade 11' },
    { key: 'section', label: 'Section', example: 'Benevolence' },
];

export const ImportUsersModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const { state, dispatch } = useInventory();
    const [step, setStep] = useState<ImportStep>('upload');
    const [fileName, setFileName] = useState('');
    const [headers, setHeaders] = useState<string[]>([]);
    const [rows, setRows] = useState<RawRow[]>([]);
    const [columnMap, setColumnMap] = useState<Record<keyof MappedUser, number | null>>({
        fullName: null, username: null, email: null, password_HACK: null,
        lrn: null, gradeLevel: null, section: null,
    });

    const [validUsers, setValidUsers] = useState<MappedUser[]>([]);
    const [invalidUsers, setInvalidUsers] = useState<ValidationError[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);

    const resetState = useCallback(() => {
        setStep('upload');
        setFileName('');
        setHeaders([]);
        setRows([]);
        setColumnMap({
            fullName: null, username: null, email: null, password_HACK: null,
            lrn: null, gradeLevel: null, section: null,
        });
        setValidUsers([]);
        setInvalidUsers([]);
        setIsProcessing(false);
    }, []);

    const handleClose = () => {
        resetState();
        onClose();
    };

    const autoMapHeaders = (detectedHeaders: string[]) => {
        const lowerHeaders = detectedHeaders.map(h => h.toLowerCase().replace(/[^a-z0-9]/gi, ''));
        const newMap = { ...columnMap };

        const mappingRules: Record<keyof MappedUser, string[]> = {
            fullName: ['fullname', 'name', 'studentname'],
            username: ['username', 'user'],
            email: ['email', 'emailaddress'],
            password_HACK: ['password'],
            lrn: ['lrn', 'learnersreferencenumber'],
            gradeLevel: ['grade', 'gradelevel', 'level'],
            section: ['section'],
        };

        for (const key in mappingRules) {
            const fieldKey = key as keyof MappedUser;
            const possibleNames = mappingRules[fieldKey];
            const foundIndex = lowerHeaders.findIndex(h => possibleNames.some(p => h.includes(p)));
            if (foundIndex !== -1) {
                newMap[fieldKey] = foundIndex;
            }
        }
        setColumnMap(newMap);
    };

    const handleFile = async (file: File) => {
        setIsProcessing(true);
        setFileName(file.name);
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as RawRow[];

                if (jsonData.length < 2) {
                  throw new Error("File must contain a header row and at least one data row.");
                }
                
                const detectedHeaders = jsonData[0].map(String);
                const dataRows = jsonData.slice(1);

                setHeaders(detectedHeaders);
                setRows(dataRows);
                autoMapHeaders(detectedHeaders);
                setStep('map');
            } catch (err) {
                console.error(err);
                alert("Error parsing file. Please ensure it is a valid CSV or Excel file.");
                resetState();
            } finally {
                setIsProcessing(false);
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const handleMapChange = (field: keyof MappedUser, value: string) => {
        const index = value === '' ? null : parseInt(value, 10);
        setColumnMap(prev => ({ ...prev, [field]: index }));
    };

    const processDataForReview = () => {
        const existingUsernames = new Set(state.users.map(u => u.username.toLowerCase()));
        const existingEmails = new Set(state.users.map(u => u.email.toLowerCase()));
        const existingLrns = new Set(state.users.map(u => u.lrn).filter(Boolean));
        
        const valid: MappedUser[] = [];
        const invalid: ValidationError[] = [];

        rows.forEach((row, rowIndex) => {
            const errors: string[] = [];
            const user: Partial<MappedUser> = {};

            REQUIRED_FIELDS.forEach(field => {
                const colIndex = columnMap[field.key];
                if (colIndex !== null && colIndex < row.length) {
                    user[field.key] = row[colIndex] as any;
                }
            });
            
            // Validation
            if (!user.fullName) errors.push("Full Name is required.");
            if (!user.username) errors.push("Username is required.");
            if (!user.email) errors.push("Email is required.");
            if (!user.password_HACK) errors.push("Password is required.");

            if (user.username && existingUsernames.has(String(user.username).toLowerCase())) errors.push("Username already exists.");
            if (user.email && existingEmails.has(String(user.email).toLowerCase())) errors.push("Email already exists.");
            if (user.lrn && existingLrns.has(String(user.lrn))) errors.push("LRN already exists.");
            if (user.lrn && !/^\d{12}$/.test(String(user.lrn))) errors.push("LRN must be 12 digits.");
            if (user.gradeLevel && !Object.keys(GRADE_LEVELS).includes(user.gradeLevel)) errors.push("Invalid Grade Level.");
            
            if (errors.length > 0) {
                invalid.push({ rowIndex: rowIndex + 2, errors });
            } else {
                valid.push(user as MappedUser);
            }
        });

        setValidUsers(valid);
        setInvalidUsers(invalid);
        setStep('review');
    };

    const handleImport = () => {
        dispatch({ type: 'BULK_ADD_USERS', payload: { users: validUsers } });
        handleClose();
    };

    const renderContent = () => {
        switch(step) {
            case 'upload': return (
                <div className="text-center">
                    <label htmlFor="file-upload" className="cursor-pointer">
                        <div className="p-12 border-2 border-dashed border-slate-600 rounded-lg hover:bg-slate-700/50 transition-colors">
                            <IconUpload />
                            <p className="mt-2 text-slate-400">Click to browse or drag & drop</p>
                            <p className="text-xs text-slate-500">CSV, XLS, XLSX files accepted</p>
                        </div>
                    </label>
                    <input id="file-upload" type="file" className="hidden" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" onChange={e => e.target.files && handleFile(e.target.files[0])} />
                </div>
            );
            case 'map': return (
                <div>
                    <p className="text-sm text-slate-400 mb-4">Map the columns from your file <strong className="text-white">{fileName}</strong> to the required fields in OliLab. We've tried to guess for you.</p>
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                        {REQUIRED_FIELDS.map(field => (
                             <div key={field.key} className="grid grid-cols-2 gap-4 items-center">
                                <label className="text-sm font-medium text-slate-300">{field.label}</label>
                                <select value={columnMap[field.key] ?? ''} onChange={e => handleMapChange(field.key, e.target.value)} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5">
                                    <option value="">-- Ignore this field --</option>
                                    {headers.map((header, index) => (
                                        <option key={index} value={index}>{header}</option>
                                    ))}
                                </select>
                             </div>
                        ))}
                    </div>
                     <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-700">
                        <button onClick={resetState} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors text-sm">Back</button>
                        <button onClick={processDataForReview} className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center text-sm">
                            Next: Review Data <IconArrowRight />
                        </button>
                    </div>
                </div>
            );
            case 'review': return (
                 <div>
                     <p className="text-sm text-slate-400 mb-4">Review the data before importing. Only valid rows will be imported.</p>
                     <div className="bg-green-900/50 border border-green-700 rounded-lg p-3 mb-4">
                         <h3 className="font-semibold text-green-300">{validUsers.length} users will be imported successfully.</h3>
                     </div>
                     {invalidUsers.length > 0 && (
                         <div className="bg-red-900/50 border border-red-700 rounded-lg p-3">
                             <h3 className="font-semibold text-red-300">{invalidUsers.length} users have errors and will be skipped.</h3>
                              <ul className="mt-2 text-xs text-red-400 list-disc list-inside max-h-40 overflow-y-auto">
                                 {invalidUsers.map(err => (
                                     <li key={err.rowIndex}>Row {err.rowIndex}: {err.errors.join(', ')}</li>
                                 ))}
                             </ul>
                         </div>
                     )}
                     <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-700">
                        <button onClick={() => setStep('map')} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors text-sm">Back to Mapping</button>
                        <button onClick={handleImport} disabled={validUsers.length === 0} className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center text-sm disabled:bg-slate-500 disabled:cursor-not-allowed">
                            Import {validUsers.length} Users
                        </button>
                    </div>
                 </div>
            );
        }
    };

    const title = {
        upload: "Import Users from File",
        map: "Step 2: Map Columns",
        review: "Step 3: Review & Confirm"
    }[step];
    
    return (
        <Modal isOpen={isOpen} onClose={handleClose} title={title}>
            {isProcessing ? (
                <div className="flex flex-col items-center justify-center h-48">
                    <IconLoader className="h-8 w-8" />
                    <p className="mt-2 text-slate-400">Processing file...</p>
                </div>
            ) : renderContent()}
        </Modal>
    );
};