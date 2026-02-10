
import { createClient } from '@supabase/supabase-js';
import { config } from '../config/env';

const supabaseUrl = config.supabaseUrl;
const supabaseServiceKey = config.supabaseServiceKey;

if (!supabaseUrl || !supabaseServiceKey) {
    console.warn('Supabase URL or Service Key not configured. Supabase auth will not work.');
}

export const supabaseAdmin = supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    })
    : null;

export const verifySupabaseToken = async (token: string) => {
    if (!supabaseAdmin) return null;

    try {
        const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
        if (error || !user) return null;
        return user;
    } catch (error) {
        return null;
    }
};
