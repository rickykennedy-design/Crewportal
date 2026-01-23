
import { User, Shift, ShiftApplication, ClockLog, LeaveRequest, ExpenseClaim } from '../types';
import { supabase, isOnline } from './supabaseClient';

const DB_KEYS = {
  USERS: 'crew_database',
  CURRENT_USER: 'crew_user',
  SHIFTS: 'crew_shifts',
  APPLICATIONS: 'shift_registry',
  LOGS: 'clock_logs',
  LEAVE: 'hr_leave_requests',
  EXPENSES: 'hr_expenses'
};

const SEED_USERS: User[] = [
  {
    id: 'sup_ricky',
    name: 'Ricky Kennedy',
    email: 'rickykennedy@gmail.com',
    password: 'Jgkclpdc1!',
    role: 'admin',
    onboarded: true,
    testPassed: true,
    declarationsSigned: true,
    failedAttempts: 0,
    testHistory: [],
    bankDetails: { accountName: 'Ricky Kennedy', accountNumber: 'SUPER01', sortCode: '00-00-01' }
  },
  {
    id: 'sup_lero',
    name: 'Lero Quoz',
    email: 'leroquoz@gmail.com',
    password: 'test55',
    role: 'admin',
    onboarded: true,
    testPassed: true,
    declarationsSigned: true,
    failedAttempts: 0,
    testHistory: [],
    bankDetails: { accountName: 'Lero Quoz', accountNumber: 'SUPER02', sortCode: '00-00-02' }
  },
  {
    id: 'sup_davey',
    name: 'Davey',
    email: 'davey@crewportal.co.uk',
    password: 'test55',
    role: 'admin',
    onboarded: true,
    testPassed: true,
    declarationsSigned: true,
    failedAttempts: 0,
    testHistory: [],
    bankDetails: { accountName: 'Davey', accountNumber: 'SUPER03', sortCode: '00-00-03' }
  }
];

// --- GENERIC CLOUD HELPERS ---
const uploadToCloud = async (table: string, data: any) => {
  if (!isOnline() || !supabase) return;
  const { error } = await supabase.from(table).upsert({ id: data.id, data });
  if (error) console.error(`Sync Error (${table}):`, error);
};

const deleteFromCloud = async (table: string, id: string) => {
  if (!isOnline() || !supabase) return;
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) console.error(`Delete Error (${table}):`, error);
};

// SMART SYNC: Merges Cloud and Local data.
// 1. Fetches Cloud Data.
// 2. Identifies Local Items NOT in Cloud (New/Unsynced).
// 3. Pushes Unsynced Items to Cloud.
// 4. Updates Local Storage with the combined list (Cloud version wins on conflict).
const fetchAndSyncTable = async (table: string, localKey: string) => {
  if (!isOnline() || !supabase) return;

  // 1. Fetch Cloud Data
  const { data: cloudData, error } = await supabase.from(table).select('*');
  if (error) {
    console.error(`Fetch error for ${table}`, error);
    return;
  }

  // 2. Get Local Data
  let localItems: any[] = [];
  try {
    localItems = JSON.parse(localStorage.getItem(localKey) || '[]');
  } catch { localItems = []; }

  const cloudMap = new Map(cloudData?.map((row: any) => [row.id, row.data]));
  const localMap = new Map(localItems.map((item: any) => [item.id, item]));

  const itemsToPushToCloud: any[] = [];
  const finalItems: any[] = [];

  // 3. Find items in Local but NOT in Cloud
  localMap.forEach((item, id) => {
    if (!cloudMap.has(id)) {
      itemsToPushToCloud.push({ id: item.id, data: item });
      // We keep the local version in the final list
      finalItems.push(item);
    }
  });

  // 4. Add all Cloud items (this covers items in both, using Cloud version)
  cloudMap.forEach((item) => {
    finalItems.push(item);
  });

  // 5. Push missing items to Cloud
  if (itemsToPushToCloud.length > 0) {
    console.log(`[Auto-Sync] Pushing ${itemsToPushToCloud.length} items to ${table}`);
    const { error: pushError } = await supabase.from(table).upsert(itemsToPushToCloud);
    if (pushError) console.error(`Auto-push failed for ${table}`, pushError);
  }

  // 6. Save final merged list to Local Storage
  localStorage.setItem(localKey, JSON.stringify(finalItems));
};

export const db = {
  // --- SYNC ---
  refresh: async () => {
     if (!isOnline()) return;
     // Use the new smart sync for all tables
     await Promise.all([
         fetchAndSyncTable('users', DB_KEYS.USERS),
         fetchAndSyncTable('shifts', DB_KEYS.SHIFTS),
         fetchAndSyncTable('applications', DB_KEYS.APPLICATIONS),
         fetchAndSyncTable('logs', DB_KEYS.LOGS),
         fetchAndSyncTable('leave_requests', DB_KEYS.LEAVE),
         fetchAndSyncTable('expenses', DB_KEYS.EXPENSES),
     ]);
  },

  // FORCE PUSH LOCAL DATA TO CLOUD (Manual Override)
  syncLocalToCloud: async () => {
      if (!isOnline() || !supabase) return { success: false, message: 'Offline or Supabase not configured' };
      try {
          const payload = [
              { key: DB_KEYS.USERS, table: 'users' },
              { key: DB_KEYS.SHIFTS, table: 'shifts' },
              { key: DB_KEYS.APPLICATIONS, table: 'applications' },
              { key: DB_KEYS.LOGS, table: 'logs' },
              { key: DB_KEYS.LEAVE, table: 'leave_requests' },
              { key: DB_KEYS.EXPENSES, table: 'expenses' }
          ];

          for (const item of payload) {
              const localData = JSON.parse(localStorage.getItem(item.key) || '[]');
              if (localData.length > 0) {
                  const rows = localData.map((d: any) => ({ id: d.id, data: d }));
                  const { error } = await supabase.from(item.table).upsert(rows);
                  if (error) console.error(`Failed to sync ${item.table}`, error);
              }
          }
          // After manual push, refresh to ensure consistency
          await db.refresh();
          return { success: true };
      } catch (e) {
          console.error(e);
          return { success: false, message: 'Sync failed' };
      }
  },

  // --- USERS ---
  getUsers: (): User[] => {
    try {
      const stored = localStorage.getItem(DB_KEYS.USERS);
      let users: User[] = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(users)) users = [];

      // Auto-Seed Logic
      let changed = false;
      SEED_USERS.forEach(seed => {
        const existsIndex = users.findIndex(u => u.email.toLowerCase() === seed.email.toLowerCase());
        if (existsIndex === -1) {
          users.push(seed);
          changed = true;
          // Ensure seed users go to cloud immediately if added
          uploadToCloud('users', seed);
        } else {
            if (users[existsIndex].role !== seed.role || users[existsIndex].password !== seed.password) {
               users[existsIndex] = { ...users[existsIndex], ...seed };
               changed = true;
               uploadToCloud('users', users[existsIndex]);
            }
        }
      });

      if (changed) localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
      return users;
    } catch { return SEED_USERS; }
  },

  saveUser: (user: User) => {
    const users = db.getUsers();
    const index = users.findIndex(u => u.id === user.id);
    if (index >= 0) users[index] = user;
    else users.push(user);
    
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
    
    // Update Session
    const current = db.getCurrentUser();
    if (current && current.id === user.id) db.setCurrentUser(user);

    uploadToCloud('users', user);
  },

  getCurrentUser: (): User | null => {
    try {
      const stored = localStorage.getItem(DB_KEYS.CURRENT_USER);
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  },

  setCurrentUser: (user: User) => {
    localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(user));
  },

  logout: () => {
    localStorage.removeItem(DB_KEYS.CURRENT_USER);
  },

  // --- SHIFTS ---
  getShifts: (): Shift[] => {
    try {
        const stored = localStorage.getItem(DB_KEYS.SHIFTS);
        return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  },

  // Use this for single updates (Edit/Create) to be safe
  saveShift: (shift: Shift) => {
    const shifts = db.getShifts();
    const index = shifts.findIndex(s => s.id === shift.id);
    if (index >= 0) shifts[index] = shift;
    else shifts.push(shift);
    
    localStorage.setItem(DB_KEYS.SHIFTS, JSON.stringify(shifts));
    uploadToCloud('shifts', shift);
  },

  deleteShift: (id: string) => {
    const shifts = db.getShifts().filter(s => s.id !== id);
    localStorage.setItem(DB_KEYS.SHIFTS, JSON.stringify(shifts));
    deleteFromCloud('shifts', id);
  },

  saveShifts: (shifts: Shift[]) => {
    localStorage.setItem(DB_KEYS.SHIFTS, JSON.stringify(shifts));
  },

  // --- APPLICATIONS ---
  getApplications: (): ShiftApplication[] => {
    try {
      const stored = localStorage.getItem(DB_KEYS.APPLICATIONS);
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  },

  saveApplication: (app: ShiftApplication) => {
    const apps = db.getApplications();
    const index = apps.findIndex(a => a.id === app.id);
    if (index >= 0) apps[index] = app;
    else apps.push(app);
    localStorage.setItem(DB_KEYS.APPLICATIONS, JSON.stringify(apps));
    uploadToCloud('applications', app);
  },

  // --- LOGS ---
  getLogs: (): ClockLog[] => {
    try {
      const stored = localStorage.getItem(DB_KEYS.LOGS);
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  },
  
  addLog: (log: ClockLog) => {
      const logs = db.getLogs();
      localStorage.setItem(DB_KEYS.LOGS, JSON.stringify([...logs, log]));
      uploadToCloud('logs', log);
  },

  // --- HR ---
  getLeaveRequests: (): LeaveRequest[] => {
      try {
        const stored = localStorage.getItem(DB_KEYS.LEAVE);
        return stored ? JSON.parse(stored) : [];
      } catch { return []; }
  },

  saveLeaveRequest: (req: LeaveRequest) => {
      const list = db.getLeaveRequests();
      const idx = list.findIndex(l => l.id === req.id);
      if (idx >= 0) list[idx] = req;
      else list.push(req);
      localStorage.setItem(DB_KEYS.LEAVE, JSON.stringify(list));
      uploadToCloud('leave_requests', req);
  },

  getExpenses: (): ExpenseClaim[] => {
      try {
        const stored = localStorage.getItem(DB_KEYS.EXPENSES);
        return stored ? JSON.parse(stored) : [];
      } catch { return []; }
  },

  saveExpense: (exp: ExpenseClaim) => {
      const list = db.getExpenses();
      const idx = list.findIndex(e => e.id === exp.id);
      if (idx >= 0) list[idx] = exp;
      else list.push(exp);
      localStorage.setItem(DB_KEYS.EXPENSES, JSON.stringify(list));
      uploadToCloud('expenses', exp);
  }
};
