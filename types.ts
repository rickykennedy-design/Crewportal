
export interface BankDetails {
  accountName: string;
  accountNumber: string;
  sortCode: string;
}

export interface Address {
  street: string;
  city: string;
  postcode: string;
}

export interface Skill {
  id: string;
  name: string; // e.g., "Rigging Level 2", "Dante Level 3"
  expiryDate?: string;
  verified: boolean;
  documentUrl?: string;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  type: 'holiday' | 'sickness' | 'compassionate';
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
}

export interface ExpenseClaim {
  id: string;
  userId: string;
  shiftId?: string;
  amount: number;
  category: 'travel' | 'mileage' | 'food' | 'accommodation' | 'equipment';
  description: string;
  status: 'pending' | 'approved' | 'paid';
  receiptUrl?: string;
  date: string;
}

export interface EventDocument {
  id: string;
  name: string; // e.g., "Risk Assessment v2", "Call Sheet"
  type: 'RAMS' | 'CALL_SHEET' | 'CDM' | 'OTHER';
  url: string;
  requiredForCrew: boolean;
  signedByUsers: string[]; // List of user IDs who signed/read it
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'crew' | 'admin';
  onboarded: boolean;
  testPassed: boolean;
  declarationsSigned: boolean;
  lastTestDate?: string;
  failedAttempts?: number;
  testHistory?: {
    date: string;
    score: number;
    passed: boolean;
  }[];
  dob?: string;
  address?: Address;
  bankDetails?: BankDetails;
  skills?: Skill[];
  hourlyRate?: number;
}

export interface ShiftRole {
  roleName: string; // e.g., "Sound Engineer", "Rigger"
  qty: number;
  filledBy: string[]; // User IDs
}

export interface Shift {
  id: string;
  jobNumber: string; // New: For accounting
  title: string;
  client: string; 
  venue: string;
  startTime: string;
  endTime: string;
  description: string;
  uniform: string; // New: e.g. "Blacks", "Hi-Vis"
  payRate: number; // GBP per hour
  breakDuration: number; // New: Minutes unpaid break
  currency: 'GBP'; 
  status: 'available' | 'assigned' | 'completed' | 'active';
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  roles: ShiftRole[]; 
  documents: EventDocument[]; 
  jobType: 'Corporate' | 'Music' | 'Theatre' | 'Broadcast';
}

export interface ShiftApplication {
  id: string;
  shiftId: string;
  userId: string;
  userName: string;
  roleAppliedFor: string; 
  status: 'pending' | 'accepted' | 'rejected';
  appliedAt: string;
  paymentStatus?: 'paid' | 'unpaid';
  paidAt?: string;
}

export interface ClockLog {
  id: string;
  shiftId: string;
  userId: string;
  type: 'in' | 'out';
  timestamp: string;
  coords: {
    latitude: number;
    longitude: number;
  };
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  hint: string;
}
