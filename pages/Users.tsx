import React, { useState, useMemo } from 'react';
import { useInventory } from '../context/InventoryContext';
import { IconUsers, IconTrash, IconPencil, IconUserCheck, IconUserX, IconUpload } from '../components/icons';
import { Modal } from '../components/Modal';
import { User, AccountStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { ImportUsersModal } from '../components/ImportUsersModal';

export const Users: React.FC = () => {
  const { state, dispatch } = useInventory();
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'deactivated'>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isImportModalOpen, setImportModalOpen] = useState(false);
  const [userToAction, setUserToAction] = useState<User | null>(null);

  const handleApprove = (userId: string) => {
    dispatch({ type: 'APPROVE_USER', payload: { userId } });
  };
  
  const handleDeny = (userId: string) => {
    // Denying a pending user is the same as deleting them
    const user = state.users.find(u => u.id === userId);
    if (user) {
      setUserToAction(user);
      setDeleteModalOpen(true);
    }
  };

  const handleDeactivate = (userId: string) => {
    dispatch({ type: 'DEACTIVATE_USER', payload: { userId } });
  };
  
  const handleReactivate = (userId: string) => {
    dispatch({ type: 'REACTIVATE_USER', payload: { userId } });
  };

  const openDeleteModal = (user: User) => {
    setUserToAction(user);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (userToAction) {
      dispatch({ type: 'DELETE_USER', payload: { userId: userToAction.id } });
      setDeleteModalOpen(false);
      setUserToAction(null);
    }
  };

  const { pendingUsers, activeUsers, deactivatedUsers } = useMemo(() => {
    const lowercasedFilter = searchTerm.toLowerCase();
    const filtered = searchTerm
      ? state.users.filter(user =>
          user.fullName.toLowerCase().includes(lowercasedFilter) ||
          user.username.toLowerCase().includes(lowercasedFilter)
        )
      : state.users;

    return {
      pendingUsers: filtered.filter(u => u.accountStatus === AccountStatus.PENDING),
      activeUsers: filtered.filter(u => u.accountStatus === AccountStatus.ACTIVE),
      deactivatedUsers: filtered.filter(u => u.accountStatus === AccountStatus.DEACTIVATED),
    };
  }, [state.users, searchTerm]);

  const renderUserCard = (user: User) => {
    const isSelf = currentUser?.id === user.id;
    return (
      <div key={user.id} className="group bg-slate-800 p-4 rounded-lg border border-slate-700 shadow-md flex flex-col space-y-3 transition-all hover:shadow-emerald-500/20 hover:border-emerald-500">
        <div className="flex-grow">
          <h3 className="text-md font-semibold text-white truncate">{user.fullName}</h3>
          <p className="text-sm text-slate-400">@{user.username}</p>
          {user.lrn && <p className="text-xs text-slate-500 mt-1">LRN: {user.lrn}</p>}
        </div>
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-700/50">
          {user.accountStatus === AccountStatus.PENDING && (
            <>
              <button onClick={() => handleApprove(user.id)} className="p-2 text-slate-400 hover:text-green-400 hover:bg-slate-700 rounded-full transition-colors" title="Approve User"><IconUserCheck /></button>
              <button onClick={() => handleDeny(user.id)} className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-full transition-colors" title="Deny & Delete User"><IconTrash /></button>
            </>
          )}
          {user.accountStatus === AccountStatus.ACTIVE && !isSelf && (
            <button onClick={() => handleDeactivate(user.id)} className="p-2 text-slate-400 hover:text-yellow-400 hover:bg-slate-700 rounded-full transition-colors" title="Deactivate User"><IconUserX /></button>
          )}
          {user.accountStatus === AccountStatus.DEACTIVATED && (
            <>
              <button onClick={() => handleReactivate(user.id)} className="p-2 text-slate-400 hover:text-green-400 hover:bg-slate-700 rounded-full transition-colors" title="Reactivate User"><IconUserCheck /></button>
              <button onClick={() => openDeleteModal(user)} className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-full transition-colors" title="Delete Permanently"><IconTrash /></button>
            </>
          )}
        </div>
      </div>
    );
  };
  
  const renderTabContent = (users: User[]) => {
      if (users.length === 0) {
          return <p className="text-center py-10 text-slate-400">No users found in this category.</p>
      }
      return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{users.map(renderUserCard)}</div>;
  }

  return (
    <>
      <div className="p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h1 className="text-3xl font-bold text-white">User Management</h1>
          <div className="flex items-center gap-4">
            <input
              type="text"
              placeholder="Search all users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none w-full md:w-auto"
            />
             <button
              onClick={() => setImportModalOpen(true)}
              className="flex items-center justify-center bg-slate-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-slate-700 transition-colors"
            >
              <IconUpload />
              Import Users
            </button>
          </div>
        </div>

        <div className="border-b border-slate-700 mb-6">
          <nav className="-mb-px flex space-x-6" aria-label="Tabs">
            <button onClick={() => setActiveTab('pending')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'pending' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
              Pending Approval <span className="ml-1 bg-yellow-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">{pendingUsers.length}</span>
            </button>
            <button onClick={() => setActiveTab('active')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'active' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
              Active Users <span className="ml-1 bg-slate-600 text-slate-200 text-xs font-bold px-2 py-0.5 rounded-full">{activeUsers.length}</span>
            </button>
            <button onClick={() => setActiveTab('deactivated')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'deactivated' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}>
              Deactivated <span className="ml-1 bg-slate-600 text-slate-200 text-xs font-bold px-2 py-0.5 rounded-full">{deactivatedUsers.length}</span>
            </button>
          </nav>
        </div>

        <div>
          {activeTab === 'pending' && renderTabContent(pendingUsers)}
          {activeTab === 'active' && renderTabContent(activeUsers)}
          {activeTab === 'deactivated' && renderTabContent(deactivatedUsers)}
        </div>

        <Modal isOpen={isDeleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirm Deletion">
          {userToAction && (
              <div>
                  <p className="text-slate-300">
                      Are you sure you want to permanently delete the user <strong className="text-white">{userToAction.fullName}</strong>?
                      {userToAction.accountStatus === AccountStatus.PENDING && " This will deny their registration request."}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">This action cannot be undone.</p>
                  <div className="flex justify-end gap-3 pt-6">
                      <button type="button" onClick={() => setDeleteModalOpen(false)} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Cancel</button>
                      <button type="button" onClick={handleDeleteConfirm} className="py-2 px-4 bg-red-600 hover:bg-red-700 rounded-lg transition-colors">
                          Confirm Delete
                      </button>
                  </div>
              </div>
          )}
        </Modal>
      </div>
      <ImportUsersModal
        isOpen={isImportModalOpen}
        onClose={() => setImportModalOpen(false)}
      />
    </>
  );
};