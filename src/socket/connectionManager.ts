
interface User {
    id: string;
    username: string;
    socketId: string;
    room: string;
    gender?: 'male' | 'female' | 'other' | 'unknown';
    country?: string;
}

class ConnectionManager {
    private users: Map<string, User> = new Map();

    addUser(user: User) {
        this.users.set(user.socketId, user);
    }

    removeUser(socketId: string) {
        this.users.delete(socketId);
    }

    getUser(userId: string) {
        return Array.from(this.users.values()).find(u => u.id === userId);
    }

    getSocketId(userId: string) {
        const user = this.getUser(userId);
        return user?.socketId;
    }

    getAllUsers() {
        return Array.from(this.users.values());
    }
}

export const connectionManager = new ConnectionManager();
