
export interface PrivateMessage {
    id: string;
    senderId: string;
    senderName: string;
    senderGender?: 'male' | 'female' | 'other' | 'unknown';
    senderCountry?: string;
    receiverId: string;
    content: string;
    timestamp: string;
    type: 'text' | 'image';
}

class PrivateMessageManager {
    // Map<userId1_userId2, PrivateMessage[]>
    // Key is always sorted IDs: min(id1, id2) + "_" + max(id1, id2)
    private privateMessages: Map<string, PrivateMessage[]> = new Map();

    private getConversationId(id1: string, id2: string) {
        return [id1, id2].sort().join('_');
    }

    addMessage(message: PrivateMessage) {
        const conversationId = this.getConversationId(message.senderId, message.receiverId);

        if (!this.privateMessages.has(conversationId)) {
            this.privateMessages.set(conversationId, []);
        }

        const messages = this.privateMessages.get(conversationId)!;
        messages.push(message);

        // Limit to last 100 messages for demo
        if (messages.length > 100) {
            messages.shift();
        }
    }

    getMessages(userId1: string, userId2: string) {
        const conversationId = this.getConversationId(userId1, userId2);
        return this.privateMessages.get(conversationId) || [];
    }
}

export const privateMessageManager = new PrivateMessageManager();
