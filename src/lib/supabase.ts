// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// MUST BE IN app.json → extra
const supabaseUrl = Constants?.expoConfig?.extra?.supabaseUrl;
const supabaseAnonKey = Constants?.expoConfig?.extra?.supabaseAnonKey;

// DEBUG: Check if keys are loaded
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL or Key missing!');
  console.log('URL:', supabaseUrl);
  console.log('Key:', supabaseAnonKey);
  throw new Error('Add supabaseUrl and supabaseAnonKey to app.json → extra');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);