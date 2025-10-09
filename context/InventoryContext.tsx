import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { Item, User, LogEntry, LogAction, Notification, Suggestion, SuggestionStatus, BorrowRequest, BorrowRequestStatus, AccountStatus } from '../types';
import { INITIAL_ITEMS, INITIAL_USERS } from '../constants';
import { sendNewUserAdminNotification, sendProfileUpdateNotification } from '../services/emailService';

interface State {
  items: Item[];
  users: User[];
  logs: LogEntry[];
  notifications: Notification[];
  suggestions: Suggestion[];
  borrowRequests: BorrowRequest[];
}

type Action =
  | { type: 'ADD_ITEM'; payload: Omit<Item, 'id' | 'availableQuantity'> }
  | { type: 'EDIT_ITEM'; payload: Item }
  | { type: 'DELETE_ITEM'; payload: { itemId: string } }
  | { type: 'REQUEST_BORROW_ITEM'; payload: { userId: string; itemId: string; quantity: number } }
  | { type: 'APPROVE_BORROW_REQUEST'; payload: { requestId: string; reason?: string } }
  | { type: 'DENY_BORROW_REQUEST'; payload: { requestId: string; reason: string } }
  | { type: 'RETURN_ITEM'; payload: { requestId: string } }
  | { type: 'ADD_USER'; payload: Omit<User, 'id' | 'accountStatus'> }
  | { type: 'BULK_ADD_USERS'; payload: { users: Omit<User, 'id' | 'isAdmin' | 'role' | 'accountStatus'>[] } }
  | { type: 'USER_SIGNUP'; payload: Omit<User, 'id' | 'isAdmin' | 'role' | 'accountStatus'> }
  | { type: 'APPROVE_USER'; payload: { userId: string } }
  | { type: 'DEACTIVATE_USER'; payload: { userId: string } }
  | { type: 'REACTIVATE_USER'; payload: { userId: string } }
  | { type: 'EDIT_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: { userId: string } }
  | { type: 'MARK_NEW_USER_NOTIFICATIONS_AS_READ' }
  | { type: 'ADD_SUGGESTION'; payload: Omit<Suggestion, 'id' | 'status' | 'timestamp' | 'denialReason'> }
  | { type: 'APPROVE_SUGGESTION'; payload: { suggestionId: string; totalQuantity: number } }
  | { type: 'DENY_SUGGESTION'; payload: { suggestionId: string; reason: string } };

const initialState: State = {
  items: INITIAL_ITEMS,
  users: INITIAL_USERS,
  logs: [],
  notifications: [],
  suggestions: [],
  borrowRequests: [],
};

const InventoryContext = createContext<{
  state: State;
  dispatch: React.Dispatch<Action>;
} | undefined>(undefined);

const inventoryReducer = (state: State, action: Action): State => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const newItem: Item = {
        ...action.payload,
        id: `i${state.items.length + 1}${Date.now()}`,
        availableQuantity: action.payload.totalQuantity,
      };
      return { ...state, items: [...state.items, newItem] };
    }
    case 'EDIT_ITEM': {
      const { id, name, totalQuantity, category } = action.payload;
      const originalItem = state.items.find(item => item.id === id);
      if (!originalItem) return state;

      const borrowedCount = originalItem.totalQuantity - originalItem.availableQuantity;
      if (totalQuantity < borrowedCount) {
          console.warn(`Cannot reduce total quantity below the number of borrowed items (${borrowedCount}).`);
          return state;
      }
      
      const newAvailableQuantity = totalQuantity - borrowedCount;

      const updatedItem: Item = { ...action.payload, availableQuantity: newAvailableQuantity };

      return {
          ...state,
          items: state.items.map(item => item.id === id ? updatedItem : item),
      };
    }
    case 'DELETE_ITEM': {
      const { itemId } = action.payload;
      const itemToDelete = state.items.find(item => item.id === itemId);
      
      if (!itemToDelete) return state;

      if (itemToDelete.availableQuantity < itemToDelete.totalQuantity) {
          console.warn(`Cannot delete item ${itemId}: Some units are currently on loan.`);
          return state;
      }
      
      return {
          ...state,
          items: state.items.filter(item => item.id !== itemId),
      };
    }
    case 'USER_SIGNUP': {
       if (state.users.some(u => u.username.toLowerCase() === action.payload.username.toLowerCase())) {
          throw new Error("A user with this username already exists.");
      }
      if (state.users.some(u => u.email.toLowerCase() === action.payload.email.toLowerCase())) {
          throw new Error("A user with this email already exists.");
      }
      if (action.payload.lrn && state.users.some(u => u.lrn === action.payload.lrn)) {
          throw new Error("A user with this LRN already exists.");
      }
      const newUser: User = {
        ...action.payload,
        id: `u${state.users.length + 1}${Date.now()}`,
        isAdmin: false,
        role: 'Member',
        accountStatus: AccountStatus.PENDING, // New users are pending approval
      };
      const newNotification: Notification = {
          id: `n${state.notifications.length + 1}${Date.now()}`,
          message: `New user requires approval: ${newUser.fullName}`,
          type: 'new_user',
          read: false,
      };

      const admins = state.users.filter(u => u.isAdmin);
      sendNewUserAdminNotification(newUser, admins);

      return { 
          ...state, 
          users: [...state.users, newUser],
          notifications: [newNotification, ...state.notifications]
      };
    }
    case 'ADD_USER': { // Admin adding a user
       if (state.users.some(u => u.username.toLowerCase() === action.payload.username.toLowerCase())) {
          throw new Error("A user with this username already exists.");
      }
       if (state.users.some(u => u.email.toLowerCase() === action.payload.email.toLowerCase())) {
          throw new Error("A user with this email already exists.");
      }
      if (action.payload.lrn && state.users.some(u => u.lrn === action.payload.lrn)) {
          throw new Error("A user with this LRN already exists.");
      }
      const newUser: User = {
        ...action.payload,
        id: `u${state.users.length + 1}${Date.now()}`,
        accountStatus: AccountStatus.ACTIVE, // Admins add users as active by default
      };
      return { ...state, users: [...state.users, newUser] };
    }
    case 'BULK_ADD_USERS': {
      const { users: newUsersPayload } = action.payload;
      const existingUsernames = new Set(state.users.map(u => u.username.toLowerCase()));
      const existingEmails = new Set(state.users.map(u => u.email.toLowerCase()));
      const existingLrns = new Set(state.users.map(u => u.lrn).filter(Boolean));

      const usersToAdd = newUsersPayload.filter(newUser => {
        const isDuplicate =
          existingUsernames.has(newUser.username.toLowerCase()) ||
          existingEmails.has(newUser.email.toLowerCase()) ||
          (newUser.lrn && existingLrns.has(newUser.lrn));
        
        if (isDuplicate) {
          console.warn(`Skipping duplicate user during bulk import: ${newUser.username}`);
          return false;
        }
        return true;
      });

      const formattedNewUsers: User[] = usersToAdd.map((user, index) => ({
        ...user,
        id: `u${state.users.length + index + 1}${Date.now()}`,
        isAdmin: false,
        role: 'Member',
        accountStatus: AccountStatus.PENDING,
      }));

      const newNotifications: Notification[] = formattedNewUsers.map((user, index) => ({
        id: `n${state.notifications.length + index + 1}${Date.now()}`,
        message: `New user requires approval: ${user.fullName}`,
        type: 'new_user',
        read: false,
      }));

      return {
        ...state,
        users: [...state.users, ...formattedNewUsers],
        notifications: [...newNotifications, ...state.notifications],
      };
    }
    case 'APPROVE_USER': {
        return {
            ...state,
            users: state.users.map(u => u.id === action.payload.userId ? { ...u, accountStatus: AccountStatus.ACTIVE } : u),
        };
    }
    case 'DEACTIVATE_USER': {
        return {
            ...state,
            users: state.users.map(u => u.id === action.payload.userId ? { ...u, accountStatus: AccountStatus.DEACTIVATED } : u),
        };
    }
    case 'REACTIVATE_USER': {
        return {
            ...state,
            users: state.users.map(u => u.id === action.payload.userId ? { ...u, accountStatus: AccountStatus.ACTIVE } : u),
        };
    }
    case 'EDIT_USER': {
        const { id, username, email, lrn } = action.payload;
        if (state.users.some(u => u.id !== id && u.username.toLowerCase() === username.toLowerCase())) {
          throw new Error("A user with this username already exists.");
        }
        if (state.users.some(u => u.id !== id && u.email.toLowerCase() === email.toLowerCase())) {
          throw new Error("A user with this email already exists.");
        }
        if (lrn && state.users.some(u => u.id !== id && u.lrn === lrn)) {
          throw new Error("A user with this LRN already exists.");
        }
        
        const changedByAdmin = true; 
        sendProfileUpdateNotification(action.payload, changedByAdmin);
        
        return {
            ...state,
            users: state.users.map(user => user.id === action.payload.id ? action.payload : user),
        };
    }
    case 'DELETE_USER': {
        const { userId } = action.payload;
        const userToDelete = state.users.find(u => u.id === userId);
        if (!userToDelete) return state;

        if (userToDelete.accountStatus === AccountStatus.ACTIVE) {
            console.warn(`Cannot delete an active user. Deactivate the account first.`);
            return state;
        }

        const hasOutstandingLoans = state.borrowRequests.some(
            req => req.userId === userId && req.status === BorrowRequestStatus.APPROVED
        );

        if (hasOutstandingLoans) {
            console.warn(`Cannot delete user ${userId}: They have outstanding items.`);
            return state;
        }

        if (userToDelete?.isAdmin) {
            const adminCount = state.users.filter(u => u.isAdmin).length;
            if (adminCount <= 1) {
                console.warn(`Cannot delete the last admin user.`);
                return state;
            }
        }

        return {
            ...state,
            users: state.users.filter(user => user.id !== userId),
        };
    }
    case 'REQUEST_BORROW_ITEM': {
        const { userId, itemId, quantity } = action.payload;
        const item = state.items.find(i => i.id === itemId);
        if (!item || item.availableQuantity < quantity) {
            return state;
        }
        const newRequest: BorrowRequest = {
            id: `br${state.borrowRequests.length + 1}${Date.now()}`,
            userId,
            itemId,
            quantity,
            status: BorrowRequestStatus.PENDING,
            requestTimestamp: new Date().toISOString(),
        };
        return {
            ...state,
            borrowRequests: [newRequest, ...state.borrowRequests],
        };
    }
    case 'APPROVE_BORROW_REQUEST': {
        const { requestId, reason } = action.payload;
        const request = state.borrowRequests.find(r => r.id === requestId);
        const item = request ? state.items.find(i => i.id === request.itemId) : undefined;

        if (!request || !item || request.status !== BorrowRequestStatus.PENDING || item.availableQuantity < request.quantity) {
            return state;
        }
        
        const newLogEntry: LogEntry = {
            id: `l${state.logs.length + 1}${Date.now()}`,
            userId: request.userId,
            itemId: request.itemId,
            quantity: request.quantity,
            timestamp: new Date().toISOString(),
            action: LogAction.BORROW,
        };

        return {
            ...state,
            items: state.items.map(i => i.id === request.itemId ? { ...i, availableQuantity: i.availableQuantity - request.quantity } : i),
            logs: [newLogEntry, ...state.logs],
            borrowRequests: state.borrowRequests.map(r => r.id === requestId ? {
                ...r,
                status: BorrowRequestStatus.APPROVED,
                processedTimestamp: new Date().toISOString(),
                borrowLogId: newLogEntry.id,
                processingReason: reason,
            } : r),
        };
    }
    case 'DENY_BORROW_REQUEST': {
        const { requestId, reason } = action.payload;
        const request = state.borrowRequests.find(r => r.id === requestId);
        if (!request || request.status !== BorrowRequestStatus.PENDING) {
            return state;
        }
        return {
            ...state,
            borrowRequests: state.borrowRequests.map(r => r.id === requestId ? { ...r, status: BorrowRequestStatus.DENIED, processedTimestamp: new Date().toISOString(), processingReason: reason } : r),
        };
    }
    case 'RETURN_ITEM': {
        const { requestId } = action.payload;
        const borrowRequest = state.borrowRequests.find(req => req.id === requestId);

        if (!borrowRequest || borrowRequest.status !== BorrowRequestStatus.APPROVED) return state;
        
        const itemToUpdate = state.items.find(item => item.id === borrowRequest.itemId);
        if (!itemToUpdate) return state;

        const returnLogEntry: LogEntry = {
            id: `l${state.logs.length + 1}${Date.now()}`,
            userId: borrowRequest.userId,
            itemId: borrowRequest.itemId,
            quantity: borrowRequest.quantity,
            timestamp: new Date().toISOString(),
            action: LogAction.RETURN,
            relatedLogId: borrowRequest.borrowLogId,
        };

        return {
            ...state,
            items: state.items.map(item =>
                item.id === borrowRequest.itemId
                    ? { ...item, availableQuantity: item.availableQuantity + borrowRequest.quantity }
                    : item
            ),
            logs: [returnLogEntry, ...state.logs],
            borrowRequests: state.borrowRequests.map(req =>
                req.id === requestId
                    ? { ...req, status: BorrowRequestStatus.RETURNED, returnTimestamp: new Date().toISOString() }
                    : req
            ),
        };
    }
    case 'MARK_NEW_USER_NOTIFICATIONS_AS_READ': {
        return {
            ...state,
            notifications: state.notifications.map(n => 
                n.type === 'new_user' ? { ...n, read: true } : n
            ),
        };
    }
    case 'ADD_SUGGESTION': {
      const newSuggestion: Suggestion = {
        ...action.payload,
        id: `sug${state.suggestions.length + 1}${Date.now()}`,
        status: SuggestionStatus.PENDING,
        timestamp: new Date().toISOString(),
      };
      return {
        ...state,
        suggestions: [newSuggestion, ...state.suggestions],
      };
    }
    case 'APPROVE_SUGGESTION': {
      const { suggestionId, totalQuantity } = action.payload;
      const suggestion = state.suggestions.find(s => s.id === suggestionId);
      if (!suggestion || suggestion.status !== SuggestionStatus.PENDING) return state;

      const newItem: Item = {
        id: `i${state.items.length + 1}${Date.now()}`,
        name: suggestion.itemName,
        totalQuantity,
        availableQuantity: totalQuantity,
        category: suggestion.category,
      };

      return {
        ...state,
        items: [...state.items, newItem],
        suggestions: state.suggestions.map(s =>
          s.id === suggestionId ? { ...s, status: SuggestionStatus.APPROVED } : s
        ),
      };
    }
    case 'DENY_SUGGESTION': {
      const { suggestionId, reason } = action.payload;
      const suggestion = state.suggestions.find(s => s.id === suggestionId);
      if (!suggestion || suggestion.status !== SuggestionStatus.PENDING) return state;
      return {
        ...state,
        suggestions: state.suggestions.map(s =>
          s.id === suggestionId ? { ...s, status: SuggestionStatus.DENIED, denialReason: reason } : s
        ),
      };
    }
    default:
      return state;
  }
};

export const InventoryProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(inventoryReducer, initialState);
  return (
    <InventoryContext.Provider value={{ state, dispatch }}>
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (context === undefined) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
};