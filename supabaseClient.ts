import 'react-native-url-polyfill/auto';
import 'react-native-get-random-values';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Supabase credentials (inline)
const SUPABASE_URL = 'https://ikbjmhitpixelmojgcsv.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlrYmptaGl0cGl4ZWxtb2pnY3N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg0MDAxODEsImV4cCI6MjA3Mzk3NjE4MX0.lTpy-nRbqIFKo-7_yltr2rFOaVXWaLGsabp9Exi8EFg';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
