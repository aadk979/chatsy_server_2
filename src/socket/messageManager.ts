
export interface Message {
    id: string;
    senderId: string;
    senderName: string;
    senderGender?: 'male' | 'female' | 'other' | 'unknown';
    senderCountry?: string;
    content: string;
    timestamp: string;
    roomId: string;
    type: 'text' | 'image' | 'system';
}

class MessageManager {
    private roomMessages: Map<string, Message[]> = new Map();
    private maxMessages = 100;

    addMessage(roomId: string, message: Message) {
        if (!this.roomMessages.has(roomId)) {
            this.roomMessages.set(roomId, []);
        }

        const messages = this.roomMessages.get(roomId)!;
        messages.push(message);

        if (messages.length > this.maxMessages) {
            messages.shift();
        }
    }

    getMessages(roomId: string) {
        return this.roomMessages.get(roomId) || [];
    }
}

export const messageManager = new MessageManager();
