



import { verifyToken } from '../utils/jwtUtils';
import { verifySupabaseToken } from '../lib/supabaseAdmin';
import { connectionManager } from './connectionManager';
import { messageManager } from './messageManager';
import { Server, Socket } from 'socket.io';
import geoip from 'geoip-lite';

import { roomManager } from './roomManager';
import { privateMessageManager } from './privateMessageManager';
import { v4 as uuidv4 } from 'uuid';


import { Message } from './messageManager';
import { PrivateMessage } from './privateMessageManager';

export const socketHandler = (io: Server) => {
    io.use(async (socket: Socket, next: (err?: Error) => void) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication error: No token provided'));
        }

        // Try Supabase auth first
        const supabaseUser = await verifySupabaseToken(token);
        if (supabaseUser) {
            (socket as any).user = {
                id: supabaseUser.id,
                username: supabaseUser.email || supabaseUser.id,
                email: supabaseUser.email,
                isGuest: false
            };
            return next();
        }

        // Fall back to custom JWT for guest users
        const decoded = verifyToken(token);
        if (decoded) {
            (socket as any).user = decoded;
            return next();
        }

        return next(new Error('Authentication error: Invalid token'));
    });

    io.on('connection', (socket: Socket) => {

        console.log('User connected:', socket.id);
        const user = (socket as any).user;
        const gender = socket.handshake.auth.gender;
        const age = socket.handshake.auth.age;

        // Age Verification
        if (!age || parseInt(age) < 18) {
            socket.emit('error', { message: 'You must be 18+ to enter.' });
            socket.disconnect(true);
            return;
        }

        const ip = Array.isArray(socket.handshake.headers['x-forwarded-for'])
            ? socket.handshake.headers['x-forwarded-for'][0]
            : (socket.handshake.headers['x-forwarded-for'] as string) || socket.handshake.address;

        const geo = geoip.lookup(ip);
        const country = geo ? geo.country : 'Unknown';

        const userData = {
            id: user.id || user.user_id,
            username: user.username || user.email,
            gender: gender || 'unknown',
            age: parseInt(age),
            country: country,
            socketId: socket.id,
            room: 'lounge'
        };

        // Add to connection manager
        connectionManager.addUser(userData);

        // Broadcast online status
        io.emit('user_online', userData);

        // Auto-join Lounge
        socket.join('lounge');

        // Send joined event to user with history and online users
        socket.emit('connected', {
            user: userData,
            onlineUsers: connectionManager.getAllUsers()
        });

        socket.emit('joined_room', {
            roomId: 'lounge',
            messages: messageManager.getMessages('lounge')
        });


        socket.on('join_room', ({ roomId }: { roomId: string }) => {
            socket.join(roomId);
            // Send history
            const messages = messageManager.getMessages(roomId);
            socket.emit('room_history', { roomId, messages });
            console.log(`User ${user.username} joined ${roomId}`);
        });

        // Get all rooms
        socket.on('get_rooms', () => {
            socket.emit('rooms_list', roomManager.getAllRooms());
        });

        // Create a new room
        socket.on('create_room', ({ name, description }: { name: string, description?: string }) => {
            const roomId = uuidv4();
            const newRoom = roomManager.createRoom({
                id: roomId,
                name: name.trim(),
                description: description?.trim(),
                type: 'user',
                creatorId: userData.id,
                createdAt: Date.now()
            });

            // Broadcast new room to all users
            io.emit('room_created', newRoom);

            // Auto-join creator to the room
            socket.join(roomId);
            socket.emit('joined_room', { roomId, messages: [] });

            console.log(`Room created: ${name} by ${userData.username}`);
        });


        // Basic Rate Limiting
        const rateLimitMap = new Map<string, number>();
        const RATE_LIMIT_WINDOW = 1000; // 1 second
        const MAX_MESSAGES_PER_WINDOW = 5;
        // For simplicity, just strict 1 message per X ms or minimal gap
        const MIN_MESSAGE_GAP = 200;

        socket.on('send_room_message', ({ roomId, content, type = 'text' }: { roomId: string, content: string, type?: 'text' | 'image' }) => {
            const lastMessageTime = rateLimitMap.get(userData.id) || 0;
            const now = Date.now();

            if (now - lastMessageTime < MIN_MESSAGE_GAP) {
                socket.emit('error', { message: 'You are sending messages too fast.' });
                return;
            }
            rateLimitMap.set(userData.id, now);

            // Sanitize content here (simple trim for now)
            const cleanContent = type === 'text' ? content.trimEnd() : content;
            if (!cleanContent) return;

            // Auto-detect image
            let finalType = type;
            if (cleanContent.startsWith('data:image')) {
                finalType = 'image';
            }

            const message: Message = {
                id: uuidv4(),
                senderId: userData.id,
                senderName: userData.username,
                senderGender: userData.gender,
                senderCountry: userData.country,
                content: cleanContent,
                timestamp: new Date().toISOString(),
                roomId,
                type: finalType
            };

            // Store in memory
            messageManager.addMessage(roomId, message);

            // Broadcast to room
            io.to(roomId).emit('room_message', message);
        });

        socket.on('join_private_chat', ({ targetUserId }: { targetUserId: string }) => {
            const history = privateMessageManager.getMessages(userData.id, targetUserId);
            socket.emit('private_history', { targetUserId, messages: history });
        });

        socket.on('send_private_message', ({ targetUserId, content, type = 'text' }: { targetUserId: string, content: string, type?: 'text' | 'image' }) => {
            const lastMessageTime = rateLimitMap.get(userData.id) || 0;
            const now = Date.now();

            if (now - lastMessageTime < MIN_MESSAGE_GAP) {
                socket.emit('error', { message: 'You are sending messages too fast.' });
                return;
            }
            rateLimitMap.set(userData.id, now);

            const cleanContent = type === 'text' ? content.trimEnd() : content;
            if (!cleanContent) return;

            // Auto-detect image
            let finalType = type;
            if (cleanContent.startsWith('data:image')) {
                finalType = 'image';
            }

            const message: PrivateMessage = {
                id: uuidv4(),
                senderId: userData.id,
                senderName: userData.username,
                senderGender: userData.gender,
                senderCountry: userData.country,
                receiverId: targetUserId,
                content: cleanContent,
                timestamp: new Date().toISOString(),
                type: finalType
            };

            privateMessageManager.addMessage(message);

            // Send to sender (to display updates)
            socket.emit('private_message', message);

            // Send to receiver if online
            const targetSocketId = connectionManager.getSocketId(targetUserId);
            if (targetSocketId) {
                io.to(targetSocketId).emit('private_message', message);
            }
        });

        // --- WebRTC Signaling ---

        socket.on('call_user', ({ userToCall, signalData, from }) => {
            const targetSocketId = connectionManager.getSocketId(userToCall);
            if (targetSocketId) {
                io.to(targetSocketId).emit('call_incoming', { signal: signalData, from });
            } else {
                socket.emit('call_user_offline');
            }
        });

        socket.on('answer_call', ({ to, signal }) => {
            const targetSocketId = connectionManager.getSocketId(to);
            if (targetSocketId) {
                io.to(targetSocketId).emit('call_accepted', { signal });
            }
        });

        socket.on('reject_call', ({ to }) => {
            const targetSocketId = connectionManager.getSocketId(to);
            if (targetSocketId) {
                io.to(targetSocketId).emit('call_rejected');
            }
        });

        socket.on('end_call', ({ to }) => {
            const targetSocketId = connectionManager.getSocketId(to);
            if (targetSocketId) {
                io.to(targetSocketId).emit('call_ended');
            }
        });

        socket.on('ice_candidate', ({ to, candidate }) => {
            const targetSocketId = connectionManager.getSocketId(to);
            if (targetSocketId) {
                io.to(targetSocketId).emit('ice_candidate', { candidate });
            }
        });

        socket.on('disconnect', () => {
            console.log('User disconnected:', socket.id);
            connectionManager.removeUser(socket.id);
            rateLimitMap.delete(userData.id); // Clean up
            io.emit('user_offline', { userId: userData.id });
        });
    });
};
