
import { createClient } from '@supabase/supabase-js';

// --- ONLINE DATABASE SETUP ---
// 1. Go to https://supabase.com and create a FREE project.
// 2. Go to Project Settings -> API.
// 3. Copy the "Project URL" and "anon" (public) Key.
// 4. Paste them below.

const SUPABASE_URL = 'https://lyndldemdhottjwimvnn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx5bmRsZGVtZGhvdHRqd2ltdm5uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkxMTM4OTksImV4cCI6MjA4NDY4OTg5OX0.fg0JMsiLOT5MAf_GkK7YLtbwlwQ9mmmpROcwO5Dh9zo';

// We check if the user has actually configured it to avoid errors in the console
const isConfigured = SUPABASE_URL.includes('https') && !SUPABASE_URL.includes('YOUR_SUPABASE');

export const supabase = isConfigured 
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) 
  : null;

export const isOnline = () => !!supabase;
