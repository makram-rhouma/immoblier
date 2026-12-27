import { createClient } from '@supabase/supabase-js';
import { SUPA, KEY } from './api.js';
export const sb = createClient(SUPA, KEY); // one session for the site and the admin
