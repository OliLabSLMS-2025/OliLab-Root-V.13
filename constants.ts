import { Item, User, AccountStatus } from './types';

// NOTE: Passwords are in plain text for demonstration purposes only.
// In a real application, you MUST hash and salt passwords securely.

export const ITEM_CATEGORIES = [
  'Chemistry',
  'Biology',
  'Physics',
  'Mathematics',
  'Others',
];

export const INITIAL_USERS: User[] = [
  { id: 'u1', username: 'ereed', fullName: 'Dr. Evelyn Reed', email: 'e.reed@example.com', lrn: '', gradeLevel: null, section: null, role: 'Admin', isAdmin: true, password_HACK: 'adminpass', accountStatus: AccountStatus.ACTIVE },
  { id: 'u2', username: 'jcarter', fullName: 'John Carter', email: 'j.carter@example.com', lrn: '123456789012', gradeLevel: 'Grade 12', section: 'Efficiency', role: 'Member', isAdmin: false, password_HACK: 'memberpass', accountStatus: AccountStatus.ACTIVE },
  { id: 'u3', username: 'ajohnson', fullName: 'Alice Johnson', email: 'a.johnson@example.com', lrn: '210987654321', gradeLevel: 'Grade 11', section: 'Benevolence', role: 'Member', isAdmin: false, password_HACK: 'memberpass', accountStatus: AccountStatus.ACTIVE },
  { id: 'u4', username: 'bwilliams', fullName: 'Bob Williams', email: 'b.williams@example.com', lrn: '345678901234', gradeLevel: 'Grade 12', section: 'Diplomacy', role: 'Member', isAdmin: false, password_HACK: 'memberpass', accountStatus: AccountStatus.ACTIVE },
  { id: 'u5', username: 'cbrown', fullName: 'Charlie Brown', email: 'c.brown@example.com', lrn: '', gradeLevel: null, section: null, role: 'Admin', isAdmin: true, password_HACK: 'adminpass', accountStatus: AccountStatus.ACTIVE },
  { id: 'u6', username: 'olilab', fullName: 'OliLab Account', email: 'olilab@example.com', lrn: '', gradeLevel: null, section: null, role: 'Admin', isAdmin: true, password_HACK: 'olilabpass', accountStatus: AccountStatus.ACTIVE },
];

export const INITIAL_ITEMS: Item[] = [
  { id: 'i1', name: 'Beakers (250ml)', totalQuantity: 50, availableQuantity: 50, category: 'Chemistry' },
  { id: 'i2', name: 'Microscope Slides', totalQuantity: 1000, availableQuantity: 1000, category: 'Biology' },
  { id: 'i3', name: 'Digital Microscope', totalQuantity: 5, availableQuantity: 5, category: 'Biology' },
  { id: 'i4', name: 'Hydrochloric Acid (1L)', totalQuantity: 10, availableQuantity: 10, category: 'Chemistry' },
  { id: 'i5', name: 'Bunsen Burner', totalQuantity: 15, availableQuantity: 15, category: 'Chemistry' },
  { id: 'i6', name: 'Pipettes (10ml)', totalQuantity: 200, availableQuantity: 200, category: 'Chemistry' },
  { id: 'i7', name: 'Safety Goggles', totalQuantity: 40, availableQuantity: 40, category: 'Others' },
  { id: 'i8', name: 'Sodium Hydroxide (500g)', totalQuantity: 20, availableQuantity: 20, category: 'Chemistry' },
  { id: 'i9', name: 'Centrifuge', totalQuantity: 2, availableQuantity: 2, category: 'Biology' },
  { id: 'i10', name: 'Petri Dishes', totalQuantity: 500, availableQuantity: 500, category: 'Biology' },
];

export const GRADE_LEVELS = {
    'Grade 11': ['Altruism', 'Benevolence', 'Creativity'],
    'Grade 12': ['Diplomacy', 'Efficiency', 'Fairness'],
};