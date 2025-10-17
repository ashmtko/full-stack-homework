import { useState, useEffect, useCallback, useRef } from 'react';
import { useBroadcastChannel } from 'react-broadcast-sync';
import { debounce, throttle } from '../utils/debounce';
import { 
  User, 
  Message, 
  CounterState, 
  CollaborativeState, 
  UseCollaborativeSessionReturn 
} from '../types';

// Generate random user names
const USER_NAMES = [
  'Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry',
  'Ivy', 'Jack', 'Kate', 'Liam', 'Maya', 'Noah', 'Olivia', 'Paul'
];

// Generate random avatars (using DiceBear API)
const generateRandomAvatar = (name: string) => {
  const seed = name.toLowerCase().replace(/\s+/g, '');
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
};

const generateRandomName = () => {
  return USER_NAMES[Math.floor(Math.random() * USER_NAMES.length)];
};

const generateUserId = () => {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};


export const useCollaborativeSession = (): UseCollaborativeSessionReturn => {
  // Generate unique user ID and name for this session
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  
  // Initialize current user
  useEffect(() => {
    try {
      const userId = generateUserId();
      const userName = generateRandomName();
      const now = Date.now();
      
      setCurrentUser({
        id: userId,
        name: userName,
        lastActivity: now,
        isTyping: false,
        avatar: generateRandomAvatar(userName)
      });
      setError(null);
    } catch (err) {
      console.error('Failed to initialize user:', err);
      setError('Failed to initialize user session');
    }
  }, []);

  // Initialize state with rehydration from localStorage
  const getInitialState = (): CollaborativeState => {
    // Check if we're in browser environment
    if (typeof window === 'undefined') {
      return {
        users: [],
        messages: [],
        counter: {
          value: 0,
          lastUpdatedBy: '',
          lastUpdatedAt: 0
        },
        theme: 'dark'
      };
    }

    try {
      const savedState = localStorage.getItem('collaborative-dashboard-state');
      if (savedState) {
        const parsed = JSON.parse(savedState);
        // Validate the structure and clean up expired data
        const now = Date.now();
        return {
          users: Array.isArray(parsed.users) ? parsed.users.filter((user: User) => 
            user && user.id && user.name && user.lastActivity && (now - user.lastActivity) < 300000 // 5 minutes
          ) : [],
          messages: Array.isArray(parsed.messages) ? parsed.messages.filter((message: Message) => 
            message && message.id && message.userId && message.userName && message.content && message.timestamp &&
            (!message.expiresAt || message.expiresAt > now)
          ) : [],
          counter: parsed.counter && typeof parsed.counter.value === 'number' ? {
            value: parsed.counter.value,
            lastUpdatedBy: parsed.counter.lastUpdatedBy || '',
            lastUpdatedAt: parsed.counter.lastUpdatedAt || 0
          } : {
            value: 0,
            lastUpdatedBy: '',
            lastUpdatedAt: 0
          },
          theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'dark'
        };
      }
    } catch (err) {
      console.error('Failed to rehydrate state from localStorage:', err);
    }
    
    return {
      users: [],
      messages: [],
      counter: {
        value: 0,
        lastUpdatedBy: '',
        lastUpdatedAt: 0
      },
      theme: 'dark'
    };
  };

  const initialState = getInitialState();

  // Local state management
  const [state, setState] = useState<CollaborativeState>(initialState);

  // Use broadcast channel for cross-tab communication
  const { postMessage, messages } = useBroadcastChannel('collaborative-dashboard');

  // Track processed messages to avoid duplicates
  const processedMessagesRef = useRef<Set<string>>(new Set());

  // Listen for state updates from other tabs
  useEffect(() => {
    const latestMessage = messages[messages.length - 1];
    if (latestMessage && 
        latestMessage.message?.type === 'STATE_UPDATE' && 
        latestMessage.message?.state &&
        !processedMessagesRef.current.has(latestMessage.id)) {
      
      processedMessagesRef.current.add(latestMessage.id);
      const newState = latestMessage.message.state as CollaborativeState;
      
      // Simple comparison to avoid expensive JSON.stringify
      setState(prevState => {
        // Compare key properties instead of full object
        if (prevState.messages.length !== newState.messages.length ||
            prevState.users.length !== newState.users.length ||
            prevState.counter.value !== newState.counter.value ||
            prevState.theme !== newState.theme) {
          return newState;
        }
        return prevState;
      });
    }
  }, [messages]);

  // Function to update state and broadcast to other tabs
  const updateState = useCallback((newState: CollaborativeState | ((prev: CollaborativeState) => CollaborativeState)) => {
    setState(prevState => {
      const updatedState = typeof newState === 'function' 
        ? newState(prevState)
        : newState;

      // Always broadcast - let the receiving side handle deduplication
      postMessage('STATE_UPDATE', {
        type: 'STATE_UPDATE',
        state: updatedState
      });

      return updatedState;
    });
  }, [postMessage]);

  // Debounced save to localStorage to avoid excessive writes
  const debouncedSave = useCallback(
    debounce((stateToSave: CollaborativeState) => {
      if (typeof window !== 'undefined') {
        try {
          // Only save essential data to avoid large JSON operations
          const essentialData = {
            users: stateToSave.users.slice(-10), // Keep only last 10 users
            messages: stateToSave.messages.slice(-50), // Keep only last 50 messages
            counter: stateToSave.counter,
            theme: stateToSave.theme
          };
          localStorage.setItem('collaborative-dashboard-state', JSON.stringify(essentialData));
        } catch (err) {
          console.error('Failed to save state to localStorage:', err);
        }
      }
    }, 2000), // Save after 2 seconds of inactivity
    []
  );

  // Save state to localStorage whenever it changes (debounced)
  useEffect(() => {
    debouncedSave(state);
  }, [state, debouncedSave]);

  // Update user activity
  const updateUserActivity = useCallback((userId: string) => {
    try {
      updateState(prevState => ({
        ...prevState,
        users: prevState.users.map(user => 
          user.id === userId 
            ? { ...user, lastActivity: Date.now() }
            : user
        )
      }));
    } catch (err) {
      console.error('Failed to update user activity:', err);
      setError('Failed to update user activity');
    }
  }, [updateState]);

  // Add or update current user in users list
  useEffect(() => {
    if (!currentUser) return;

    try {
      updateState(prevState => {
        const existingUserIndex = prevState.users.findIndex(user => user.id === currentUser.id);
        
        if (existingUserIndex >= 0) {
          // Update existing user
          const updatedUsers = [...prevState.users];
          updatedUsers[existingUserIndex] = { ...currentUser, lastActivity: Date.now() };
          return { ...prevState, users: updatedUsers };
        } else {
          // Add new user
          return {
            ...prevState,
            users: [...prevState.users, { ...currentUser, lastActivity: Date.now() }]
          };
        }
      });
    } catch (err) {
      console.error('Failed to add/update user:', err);
      setError('Failed to add user to session');
    }
  }, [currentUser, updateState]);

  // Clean up inactive users (older than 30 seconds)
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      try {
        const now = Date.now();
        const thirtySecondsAgo = now - 30000;

        setState(prevState => {
          const filteredUsers = prevState.users.filter(user => user.lastActivity > thirtySecondsAgo);
          // Only update if users were actually removed
          if (filteredUsers.length !== prevState.users.length) {
            return {
              ...prevState,
              users: filteredUsers
            };
          }
          return prevState;
        });
      } catch (err) {
        console.error('Failed to cleanup inactive users:', err);
      }
    }, 15000); // Check every 15 seconds

    return () => clearInterval(cleanupInterval);
  }, []);

  // Clean up expired messages
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      try {
        const now = Date.now();

        setState(prevState => {
          const filteredMessages = prevState.messages.filter(message => 
            !message.expiresAt || message.expiresAt > now
          );
          // Only update if messages were actually removed
          if (filteredMessages.length !== prevState.messages.length) {
            return {
              ...prevState,
              messages: filteredMessages
            };
          }
          return prevState;
        });
      } catch (err) {
        console.error('Failed to cleanup expired messages:', err);
      }
    }, 10000); // Check every 10 seconds

    return () => clearInterval(cleanupInterval);
  }, []);

  // Actions
  const sendMessage = useCallback(async (content: string, expiresIn?: number) => {
    if (!currentUser || !content.trim()) return;

    setIsSendingMessage(true);
    
    try {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const message: Message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: currentUser.id,
        userName: currentUser.name,
        content: content.trim(),
        timestamp: Date.now(),
        expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : undefined
      };

      updateState(prevState => ({
        ...prevState,
        messages: [...prevState.messages, message]
      }));

      updateUserActivity(currentUser.id);
      setError(null);
    } catch (err) {
      console.error('Failed to send message:', err);
      setError('Failed to send message');
    } finally {
      setIsSendingMessage(false);
    }
  }, [currentUser, updateState, updateUserActivity]);

  const deleteMessage = useCallback((messageId: string) => {
    if (!currentUser) return;

    try {
      updateState(prevState => ({
        ...prevState,
        messages: prevState.messages.filter(message => 
          !(message.id === messageId && message.userId === currentUser.id)
        )
      }));

      updateUserActivity(currentUser.id);
      setError(null);
    } catch (err) {
      console.error('Failed to delete message:', err);
      setError('Failed to delete message');
    }
  }, [currentUser, updateState, updateUserActivity]);

  const updateCounter = useCallback((delta: number) => {
    if (!currentUser) return;

    try {
      updateState(prevState => ({
        ...prevState,
        counter: {
          value: prevState.counter.value + delta,
          lastUpdatedBy: currentUser.name,
          lastUpdatedAt: Date.now()
        }
      }));

      updateUserActivity(currentUser.id);
      setError(null);
    } catch (err) {
      console.error('Failed to update counter:', err);
      setError('Failed to update counter');
    }
  }, [currentUser, updateState, updateUserActivity]);

  // Throttled typing indicator to avoid excessive updates
  const throttledMarkTyping = useCallback(
    throttle((isTyping: boolean) => {
      if (!currentUser) return;

      try {
        setCurrentUser(prev => prev ? { ...prev, isTyping } : null);
        
        // Use direct state update for typing to avoid broadcast overhead
        setState(prevState => ({
          ...prevState,
          users: prevState.users.map(user => 
            user.id === currentUser.id 
              ? { ...user, isTyping, lastActivity: Date.now() }
              : user
          )
        }));
        setError(null);
      } catch (err) {
        console.error('Failed to mark typing status:', err);
        setError('Failed to update typing status');
      }
    }, 500), // Update typing status max once every 500ms
    [currentUser]
  );

  const markTyping = useCallback((isTyping: boolean) => {
    throttledMarkTyping(isTyping);
  }, [throttledMarkTyping]);

  const setUserName = useCallback((name: string) => {
    if (!currentUser || !name.trim()) return;

    try {
      const newName = name.trim();
      const newAvatar = generateRandomAvatar(newName);
      
      setCurrentUser(prev => prev ? { 
        ...prev, 
        name: newName, 
        avatar: newAvatar 
      } : null);
      
      updateState(prevState => ({
        ...prevState,
        users: prevState.users.map(user => 
          user.id === currentUser.id 
            ? { ...user, name: newName, avatar: newAvatar, lastActivity: Date.now() }
            : user
        )
      }));
      setError(null);
    } catch (err) {
      console.error('Failed to set user name:', err);
      setError('Failed to update user name');
    }
  }, [currentUser, updateState]);

  const setTheme = useCallback((theme: 'light' | 'dark') => {
    try {
      updateState(prevState => ({
        ...prevState,
        theme
      }));
      setError(null);
    } catch (err) {
      console.error('Failed to set theme:', err);
      setError('Failed to update theme');
    }
  }, [updateState]);

  // Set connection status and loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsConnected(true);
      setIsLoading(false);
    }, 500); // Simulate connection time

    return () => clearTimeout(timer);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Cleanup any pending operations
      if (currentUser) {
        // Remove current user from users list when component unmounts
        updateState(prevState => ({
          ...prevState,
          users: prevState.users.filter(user => user.id !== currentUser.id)
        }));
      }
    };
  }, [currentUser, updateState]);

  return {
    ...state,
    currentUser,
    isConnected,
    error,
    isLoading,
    isSendingMessage,
    sendMessage,
    deleteMessage,
    updateCounter,
    markTyping,
    setUserName,
    setTheme
  };
};
