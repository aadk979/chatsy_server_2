
import jwt from 'jsonwebtoken';
import { config } from '../config/env';



export const generateToken = (payload: object, expiresIn: string | number = '1h') => {
    return jwt.sign(payload, config.jwtSecret as jwt.Secret, { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] });
};




export const verifyToken = (token: string) => {
    // Try to verify with Supabase JWT secret first (for Supabase-authenticated users)
    if (config.supabaseJwtSecret) {
        try {
            return jwt.verify(token, config.supabaseJwtSecret);
        } catch (e) {
            // Not a valid Supabase token, try custom JWT secret
        }
    }

    // Try to verify with custom JWT secret (for guest users)
    try {
        return jwt.verify(token, config.jwtSecret);
    } catch (error) {
        return null;
    }
};

