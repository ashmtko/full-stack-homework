// Types for the collaborative dashboard

export interface User {
  id: string;
  name: string;
  lastActivity: number;
  isTyping?: boolean;
  avatar?: string;
}

export interface Message {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: number;
  expiresAt?: number;
}

export interface CounterState {
  value: number;
  lastUpdatedBy: string;
  lastUpdatedAt: number;
}

export interface CollaborativeState {
  users: User[];
  messages: Message[];
  counter: CounterState;
  theme: 'light' | 'dark';
}

export interface CollaborativeActions {
  sendMessage: (content: string, expiresIn?: number) => void;
  deleteMessage: (messageId: string) => void;
  updateCounter: (delta: number) => void;
  markTyping: (isTyping: boolean) => void;
  setUserName: (name: string) => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export interface UseCollaborativeSessionReturn extends CollaborativeState, CollaborativeActions {
  currentUser: User | null;
  isConnected: boolean;
  error: string | null;
  isLoading: boolean;
  isSendingMessage: boolean;
}
