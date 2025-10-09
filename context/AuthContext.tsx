import React, { createContext, useContext, useState, ReactNode, useMemo } from 'react';
import { User, AccountStatus } from '../types';
import { useInventory } from './InventoryContext';
import { sendLoginNotification } from '../services/emailService';

// Create a type for the user object without the password for security
export type SecureUser = Omit<User, 'password_HACK'>;

interface AuthContextType {
  currentUser: SecureUser | null;
  isAuthenticated: boolean;
  login: (loginIdentifier: string, password: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { state: inventoryState } = useInventory();
  
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    return sessionStorage.getItem('currentUserId');
  });

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    const user = inventoryState.users.find(u => u.id === currentUserId);
    if (!user) {
        sessionStorage.removeItem('currentUserId');
        setCurrentUserId(null);
        return null;
    }
    const { password_HACK, ...secureUser } = user;
    return secureUser;
  }, [currentUserId, inventoryState.users]);

  const login = (loginIdentifier: string, password: string) => {
    const identifier = loginIdentifier.toLowerCase();
    const user = inventoryState.users.find(u => 
        u.username.toLowerCase() === identifier || 
        u.lrn === identifier ||
        u.email.toLowerCase() === identifier
    );

    if (!user || user.password_HACK !== password) {
        throw new Error("Invalid credentials. Please try again.");
    }
    
    if (user.accountStatus === AccountStatus.PENDING) {
        throw new Error("Your account is pending administrator approval.");
    }

    if (user.accountStatus === AccountStatus.DEACTIVATED) {
        throw new Error("Your account has been deactivated. Please contact an administrator.");
    }

    // On successful login with ACTIVE status
    sessionStorage.setItem('currentUserId', user.id);
    setCurrentUserId(user.id);
    sendLoginNotification(user);
  };

  const logout = () => {
    sessionStorage.removeItem('currentUserId');
    setCurrentUserId(null);
  };
  
  return (
    <AuthContext.Provider value={{ currentUser, isAuthenticated: !!currentUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
