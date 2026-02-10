
export interface Room {
    id: string;
    name: string;
    description?: string;
    type: 'global' | 'user' | 'private';
    creatorId?: string;
    isPrivate?: boolean;
    password?: string;
    createdAt: number;
}

class RoomManager {
    private rooms: Map<string, Room> = new Map();

    constructor() {
        this.createGlobalRoom('lounge', 'Lounge');
        this.createGlobalRoom('18-plus', '18+');
    }

    createGlobalRoom(id: string, name: string) {
        this.rooms.set(id, {
            id,
            name,
            type: 'global',
            createdAt: Date.now()
        });
    }

    createRoom(room: Room): Room {
        this.rooms.set(room.id, room);
        return room;
    }

    deleteRoom(roomId: string) {
        this.rooms.delete(roomId);
    }

    getRoom(roomId: string) {
        return this.rooms.get(roomId);
    }

    getAllRooms() {
        return Array.from(this.rooms.values());
    }
}

export const roomManager = new RoomManager();
