import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://tuvlswuidolsdrmqyeck.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_5UiZ7PCEwd96dc6tpMlvHQ_1eS0HwVU';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
