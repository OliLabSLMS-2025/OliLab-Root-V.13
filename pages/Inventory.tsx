
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useInventory } from '../context/InventoryContext';
import { Modal } from '../components/Modal';
import { Item } from '../types';
import { IconPlusCircle, IconPrinter, IconPencil, IconTrash, IconQrcode, IconDownload } from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { UserSearchInput } from '../components/UserSearchInput';
import QRCode from 'qrcode';
import { ITEM_CATEGORIES } from '../constants';

const InventoryProgressBar: React.FC<{ available: number; total: number }> = ({ available, total }) => {
    const percentage = total > 0 ? (available / total) * 100 : 0;
    const color = percentage > 50 ? 'bg-green-500' : percentage > 20 ? 'bg-yellow-500' : 'bg-red-500';

    return (
        <div className="w-full bg-slate-600 rounded-full h-2.5">
            <div className={`${color} h-2.5 rounded-full`} style={{ width: `${percentage}%` }}></div>
        </div>
    );
};

export const Inventory: React.FC = () => {
  const { state, dispatch } = useInventory();
  const { currentUser } = useAuth();
  const [isRequestModalOpen, setRequestModalOpen] = useState(false);
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isQrModalOpen, setQrModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [itemToEdit, setItemToEdit] = useState<Item | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [itemForQr, setItemForQr] = useState<Item | null>(null);
  const [requestForm, setRequestForm] = useState({ userId: '', quantity: 1 });
  const [addForm, setAddForm] = useState({ name: '', totalQuantity: 10, category: ITEM_CATEGORIES[0] });
  const [searchTerm, setSearchTerm] = useState('');
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleOpenRequestModal = (item: Item) => {
    setSelectedItem(item);
    setRequestForm({ userId: currentUser?.id || '', quantity: 1 });
    setRequestModalOpen(true);
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItem && requestForm.userId && requestForm.quantity > 0) {
      dispatch({
        type: 'REQUEST_BORROW_ITEM',
        payload: {
          itemId: selectedItem.id,
          userId: requestForm.userId,
          quantity: Number(requestForm.quantity),
        },
      });
      setRequestModalOpen(false);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(addForm.name && addForm.totalQuantity > 0 && addForm.category) {
        dispatch({
            type: 'ADD_ITEM',
            payload: {
                name: addForm.name,
                totalQuantity: Number(addForm.totalQuantity),
                category: addForm.category
            }
        });
        setAddModalOpen(false);
        setAddForm({ name: '', totalQuantity: 10, category: ITEM_CATEGORIES[0] });
    }
  };

  // Edit Handlers
  const handleOpenEditModal = (item: Item) => {
    setItemToEdit(item);
    setEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setItemToEdit(null);
    setEditModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (itemToEdit) {
      dispatch({ type: 'EDIT_ITEM', payload: itemToEdit });
      handleCloseEditModal();
    }
  };

  // Delete Handlers
  const handleOpenDeleteModal = (item: Item) => {
    setItemToDelete(item);
    setDeleteModalOpen(true);
  };

  const handleCloseDeleteModal = () => {
    setItemToDelete(null);
    setDeleteModalOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (itemToDelete) {
      dispatch({ type: 'DELETE_ITEM', payload: { itemId: itemToDelete.id } });
      handleCloseDeleteModal();
    }
  };

  // QR Code Handlers
  const handleOpenQrModal = (item: Item) => {
    setItemForQr(item);
    setQrModalOpen(true);
  };

  const handleCloseQrModal = () => {
    setQrModalOpen(false);
    setItemForQr(null);
  };
  
  useEffect(() => {
    if (isQrModalOpen && itemForQr && qrCanvasRef.current) {
      const dataToEncode = JSON.stringify({ id: itemForQr.id, name: itemForQr.name });
      QRCode.toCanvas(qrCanvasRef.current, dataToEncode, { width: 256, margin: 2 }, (error) => {
        if (error) console.error("QR Code Generation Error:", error);
      });
    }
  }, [isQrModalOpen, itemForQr]);

  const handleDownloadQr = () => {
    if (qrCanvasRef.current && itemForQr) {
      const link = document.createElement('a');
      link.download = `qr-code-${itemForQr.name.replace(/\s+/g, '-').toLowerCase()}.png`;
      link.href = qrCanvasRef.current.toDataURL('image/png');
      link.click();
    }
  };
  
  const handlePrintQr = () => {
    if (qrCanvasRef.current && itemForQr) {
      const dataUrl = qrCanvasRef.current.toDataURL('image/png');
      const newWindow = window.open('', '_blank');
      if (newWindow) {
        newWindow.document.write(`
          <html>
            <head>
              <title>Print QR Code - ${itemForQr.name}</title>
              <style>
                @media print { @page { size: 3in 2in; margin: 0; } }
                body { 
                  margin: 0; 
                  display: flex; 
                  flex-direction: column;
                  align-items: center; 
                  justify-content: center; 
                  height: 100vh; 
                  font-family: sans-serif;
                }
                img { width: 1.5in; height: 1.5in; }
                p { font-weight: bold; margin-top: 0.1in; font-size: 14pt; }
              </style>
            </head>
            <body>
              <p>${itemForQr.name}</p>
              <img src="${dataUrl}" alt="QR Code for ${itemForQr.name}" />
            </body>
          </html>
        `);
        newWindow.document.close();
        newWindow.focus();
        newWindow.print();
      }
    }
  };
  
  const filteredItems = useMemo(() => {
    return state.items.filter(item => 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [state.items, searchTerm]);

  const borrowedCount = useMemo(() => {
    if (!itemToEdit) return 0;
    return itemToEdit.totalQuantity - itemToEdit.availableQuantity;
  }, [itemToEdit]);

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold text-white print-text-black">Inventory</h1>
        <div className="flex flex-col md:flex-row items-stretch gap-4 button-print-hide">
             <input
                type="text"
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            {currentUser?.isAdmin && (
                <button onClick={() => setAddModalOpen(true)} className="flex items-center justify-center bg-emerald-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-emerald-700 transition-colors">
                    <IconPlusCircle />
                    Add New Item
                </button>
            )}
             <button
                onClick={() => window.print()}
                className="flex items-center justify-center px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors"
            >
                <IconPrinter />
                <span>Print</span>
            </button>
        </div>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-lg overflow-hidden print-bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-300">
            <thead className="text-xs text-slate-400 uppercase bg-slate-700/50 print-text-black">
              <tr>
                <th scope="col" className="px-6 py-3">Item Name</th>
                <th scope="col" className="px-6 py-3">Category</th>
                <th scope="col" className="px-6 py-3">Availability</th>
                <th scope="col" className="px-6 py-3 text-center button-print-hide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-700/30 transition-colors print-text-black">
                  <td className="px-6 py-4 font-medium text-white print-text-black whitespace-nowrap">{item.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{item.category}</td>
                  <td className="px-6 py-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                          <span className="font-mono text-sm whitespace-nowrap">{item.availableQuantity} / {item.totalQuantity}</span>
                          <InventoryProgressBar available={item.availableQuantity} total={item.totalQuantity} />
                      </div>
                  </td>
                  <td className="px-6 py-4 text-center button-print-hide">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleOpenRequestModal(item)}
                        disabled={item.availableQuantity === 0}
                        className="font-medium text-emerald-400 hover:text-emerald-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors px-2 whitespace-nowrap"
                        aria-label={`Request to Borrow ${item.name}`}
                      >
                        Request to Borrow
                      </button>
                      {currentUser?.isAdmin && (
                          <>
                              <button
                              onClick={() => handleOpenEditModal(item)}
                              className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded-full transition-colors"
                              aria-label={`Edit ${item.name}`}
                              >
                              <IconPencil />
                              </button>
                              <button
                              onClick={() => handleOpenDeleteModal(item)}
                              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-full transition-colors"
                              aria-label={`Delete ${item.name}`}
                              >
                              <IconTrash />
                              </button>
                              <button
                                onClick={() => handleOpenQrModal(item)}
                                className="p-2 text-slate-400 hover:text-green-400 hover:bg-slate-700 rounded-full transition-colors"
                                aria-label={`Generate QR Code for ${item.name}`}
                              >
                                <IconQrcode />
                              </button>
                          </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Request Modal */}
      <Modal isOpen={isRequestModalOpen} onClose={() => setRequestModalOpen(false)} title={`Request to Borrow: ${selectedItem?.name}`}>
        <form onSubmit={handleRequestSubmit} className="space-y-4">
          <UserSearchInput
            selectedUserId={requestForm.userId}
            onUserSelect={(userId) => setRequestForm(f => ({ ...f, userId }))}
          />
          <div>
            <label htmlFor="quantity" className="block mb-2 text-sm font-medium text-slate-300">Quantity</label>
            <input type="number" id="quantity" value={requestForm.quantity} onChange={(e) => setRequestForm(f => ({...f, quantity: parseInt(e.target.value, 10)}))} min="1" max={selectedItem?.availableQuantity} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required />
          </div>
          <div className="flex justify-end gap-3 pt-4">
             <button type="button" onClick={() => setRequestModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
             <button type="submit" disabled={!requestForm.userId} className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:bg-slate-500 disabled:cursor-not-allowed">Submit Request</button>
          </div>
        </form>
      </Modal>

    {currentUser?.isAdmin && (
        <>
            {/* Add Item Modal */}
            <Modal isOpen={isAddModalOpen} onClose={() => setAddModalOpen(false)} title="Add New Item to Inventory">
                <form onSubmit={handleAddSubmit} className="space-y-4">
                <div>
                    <label htmlFor="itemName" className="block mb-2 text-sm font-medium text-slate-300">Item Name</label>
                    <input type="text" id="itemName" value={addForm.name} onChange={(e) => setAddForm(f => ({ ...f, name: e.target.value }))} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required />
                </div>
                <div>
                    <label htmlFor="category" className="block mb-2 text-sm font-medium text-slate-300">Category</label>
                    <select id="category" value={addForm.category} onChange={(e) => setAddForm(f => ({ ...f, category: e.target.value }))} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required>
                        {ITEM_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="totalQuantity" className="block mb-2 text-sm font-medium text-slate-300">Total Quantity</label>
                    <input type="number" id="totalQuantity" value={addForm.totalQuantity} onChange={(e) => setAddForm(f => ({ ...f, totalQuantity: parseInt(e.target.value, 10) }))} min="1" className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                    <button type="button" onClick={() => setAddModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
                    <button type="submit" className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors">Add Item</button>
                </div>
                </form>
            </Modal>

            {/* Edit Item Modal */}
            <Modal isOpen={isEditModalOpen} onClose={handleCloseEditModal} title="Edit Item">
                {itemToEdit && (
                    <form onSubmit={handleEditSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="editItemName" className="block mb-2 text-sm font-medium text-slate-300">Item Name</label>
                        <input type="text" id="editItemName" value={itemToEdit.name} onChange={(e) => setItemToEdit(i => i ? { ...i, name: e.target.value } : null)} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required />
                    </div>
                    <div>
                        <label htmlFor="editCategory" className="block mb-2 text-sm font-medium text-slate-300">Category</label>
                        <select id="editCategory" value={itemToEdit.category} onChange={(e) => setItemToEdit(i => i ? { ...i, category: e.target.value } : null)} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required>
                            {ITEM_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="editTotalQuantity" className="block mb-2 text-sm font-medium text-slate-300">Total Quantity</label>
                        <input type="number" id="editTotalQuantity" value={itemToEdit.totalQuantity} onChange={(e) => setItemToEdit(i => i ? { ...i, totalQuantity: parseInt(e.target.value, 10) } : null)} min={borrowedCount} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2.5" required />
                        {borrowedCount > 0 && (
                            <p className="mt-2 text-xs text-slate-400">
                                {borrowedCount} item(s) are currently borrowed. Total quantity cannot be lower than this.
                            </p>
                        )}
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={handleCloseEditModal} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
                        <button type="submit" className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors">Save Changes</button>
                    </div>
                    </form>
                )}
            </Modal>

            {/* Delete Item Modal */}
            <Modal isOpen={isDeleteModalOpen} onClose={handleCloseDeleteModal} title="Confirm Deletion">
                {itemToDelete && (
                    <div>
                        <p className="text-slate-300">Are you sure you want to delete the item <strong className="text-white">{itemToDelete.name}</strong>?</p>
                        {itemToDelete.availableQuantity < itemToDelete.totalQuantity && (
                            <div className="mt-4 p-3 bg-yellow-900/50 border border-yellow-700 text-yellow-300 text-sm rounded-lg">
                                <strong>Warning:</strong> This item cannot be deleted because some units are currently on loan. Please ensure all units are returned before deleting.
                            </div>
                        )}
                        <p className="text-xs text-slate-500 mt-2">This action cannot be undone. Existing log entries for this item will be preserved.</p>
                        <div className="flex justify-end gap-3 pt-6">
                            <button type="button" onClick={handleCloseDeleteModal} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
                            <button 
                                type="button" 
                                onClick={handleDeleteConfirm} 
                                disabled={itemToDelete.availableQuantity < itemToDelete.totalQuantity}
                                className="py-2 px-4 bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:bg-red-800 disabled:cursor-not-allowed disabled:text-slate-400"
                            >
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                )}
            </Modal>

             {/* QR Code Modal */}
            <Modal isOpen={isQrModalOpen} onClose={handleCloseQrModal} title="Item QR Code">
                {itemForQr && (
                    <div className="flex flex-col items-center text-center">
                        <div className="p-4 bg-white rounded-lg inline-block">
                            <canvas ref={qrCanvasRef} />
                        </div>
                         <h3 className="text-xl font-semibold text-white mt-4">{itemForQr.name}</h3>
                         <p className="text-sm text-slate-400">{itemForQr.category}</p>
                        
                        <div className="flex gap-4 mt-6 button-print-hide">
                            <button onClick={handleDownloadQr} className="flex items-center justify-center w-32 px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors">
                                <IconDownload />
                                Download
                            </button>
                             <button onClick={handlePrintQr} className="flex items-center justify-center w-32 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors">
                                <IconPrinter />
                                Print
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </>
    )}
    </div>
  );
};