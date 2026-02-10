
import { Request, Response } from 'express';
import { generateToken } from '../utils/jwtUtils';
import { v4 as uuidv4 } from 'uuid';

import { uniqueNamesGenerator, colors, animals, adjectives } from 'unique-names-generator';

export const guestLogin = (req: Request, res: Response) => {
    const guestId = uuidv4();

    const { username: customUsername } = req.body;
    let username: string;

    if (customUsername && typeof customUsername === 'string' && customUsername.trim().length > 0) {
        // Truncate to 12 chars
        const truncated = customUsername.trim().slice(0, 12);
        // Append random suffix for collision avoidance
        const suffix = Math.floor(Math.random() * 1000);
        username = `${truncated}_${suffix}`;
    } else {
        // Generate fun username: e.g. "Happy_Red_Panda_42"
        const randomName = uniqueNamesGenerator({
            dictionaries: [adjectives, colors, animals],
            separator: '_',
            style: 'capital',
            length: 3
        });

        // Add random suffix for collision avoidance
        const suffix = Math.floor(Math.random() * 1000);
        username = `Guest_${randomName}_${suffix}`;
    }

    const user = {
        id: guestId,
        username,
        role: 'guest',
        isGuest: true
    };

    const token = generateToken(user, '24h');

    res.json({
        user,
        token
    });
};


export const refreshToken = (req: Request, res: Response) => {
    // Simple refresh implementation for now
    // In a real app, verify refresh token from db/cookie
    const user = (req as any).user;
    const newToken = generateToken({ ...user }, '1h');
    res.json({ token: newToken });
};
