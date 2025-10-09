export interface Item {
  id: string;
  name: string;
  totalQuantity: number;
  availableQuantity: number;
  category: string;
}

export enum AccountStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
}

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  lrn: string; // Learners Reference Number - can be empty for admins
  gradeLevel: 'Grade 11' | 'Grade 12' | null;
  section: string | null;
  role: 'Member' | 'Admin';
  isAdmin: boolean;
  password_HACK: string; // In a real app, this would be a secure hash
  accountStatus: AccountStatus;
}

export enum LogAction {
  BORROW = 'BORROW',
  RETURN = 'RETURN',
}

export interface LogEntry {
  id: string;
  userId: string;
  itemId: string;
  quantity: number;
  timestamp: string;
  action: LogAction;
  relatedLogId?: string; // To link a RETURN action to a BORROW action
}

export interface Notification {
  id: string;
  message: string;
  type: 'new_user';
  read: boolean;
}

export enum SuggestionStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DENIED = 'DENIED',
}

export interface Suggestion {
  id: string;
  userId: string;
  itemName: string;
  category: string;
  reason: string;
  status: SuggestionStatus;
  timestamp: string;
  denialReason?: string; // Reason for denial from an admin
}

export enum BorrowRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED', // On Loan
  DENIED = 'DENIED',
  RETURNED = 'RETURNED',
}

export interface BorrowRequest {
  id: string;
  userId: string;
  itemId: string;
  quantity: number;
  status: BorrowRequestStatus;
  requestTimestamp: string;
  // Timestamps for state changes
  processedTimestamp?: string; // For approval or denial
  returnTimestamp?: string;
  // For linking logs
  borrowLogId?: string;
  // Reason for approval or denial
  processingReason?: string;
}
