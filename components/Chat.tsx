import React, { useState, useRef, useEffect } from 'react';
import { Message, User } from '../types';

interface ChatProps {
  messages: Message[];
  users: User[];
  currentUser: User | null;
  onSendMessage: (content: string, expiresIn?: number) => void;
  onDeleteMessage: (messageId: string) => void;
  onMarkTyping: (isTyping: boolean) => void;
  isSendingMessage?: boolean;
}

const Chat: React.FC<ChatProps> = ({ 
  messages, 
  users, 
  currentUser, 
  onSendMessage, 
  onDeleteMessage, 
  onMarkTyping,
  isSendingMessage = false
}) => {
  const [messageInput, setMessageInput] = useState('');
  const [expiresIn, setExpiresIn] = useState<number | undefined>(undefined);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll to bottom when new messages arrive
  const prevMessagesLength = useRef(messages.length);
  useEffect(() => {
    if (messages.length > prevMessagesLength.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevMessagesLength.current = messages.length;
  }, [messages]);

  // Handle typing indicators
  useEffect(() => {
    if (isTyping) {
      onMarkTyping(true);
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
        onMarkTyping(false);
      }, 2000);
    } else {
      onMarkTyping(false);
    }

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [isTyping, onMarkTyping]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessageInput(e.target.value);
    
    if (e.target.value.trim() && !isTyping) {
      setIsTyping(true);
    } else if (!e.target.value.trim() && isTyping) {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (messageInput.trim()) {
      onSendMessage(messageInput.trim(), expiresIn);
      setMessageInput('');
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const isMessageExpired = (message: Message) => {
    if (!message.expiresAt) return false;
    return Date.now() > message.expiresAt;
  };

  const getTypingUsers = () => {
    return users.filter(user => user.isTyping && user.id !== currentUser?.id);
  };

  const typingUsers = getTypingUsers();

  return (
    <div className="chat">
      <h3 className="chat-title">Real-time Chat</h3>
      
      <div className="chat-messages">
        {messages.map((message) => (
          <div 
            key={message.id} 
            className={`message ${message.userId === currentUser?.id ? 'own-message' : 'other-message'} ${isMessageExpired(message) ? 'expired' : ''}`}
          >
            <div className="message-header">
              <span className="message-author">{message.userName}</span>
              <span className="message-timestamp">{formatTimestamp(message.timestamp)}</span>
              {message.expiresAt && (
                <span className="message-expires">
                  expires: {formatTimestamp(message.expiresAt)}
                </span>
              )}
            </div>
            <div className="message-content">{message.content}</div>
            {message.userId === currentUser?.id && !isMessageExpired(message) && (
              <button 
                className="delete-message-btn"
                onClick={() => onDeleteMessage(message.id)}
                aria-label="Delete message"
              >
                ×
              </button>
            )}
          </div>
        ))}
        
        {typingUsers.length > 0 && (
          <div className="typing-indicators">
            {typingUsers.map(user => (
              <div key={user.id} className="typing-indicator">
                {user.name} is typing...
              </div>
            ))}
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        <div className="input-group">
          <textarea
            value={messageInput}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder="Type your message... (Enter to send, Shift+Enter for new line)"
            className="message-input"
            rows={2}
          />
          
          <div className="input-options">
            <label className="expires-option">
              <input
                type="checkbox"
                checked={expiresIn !== undefined}
                onChange={(e) => setExpiresIn(e.target.checked ? 60 : undefined)}
              />
              Expires in 1 min
            </label>
          </div>
        </div>
        
        <button 
          type="submit" 
          className="send-button"
          disabled={!messageInput.trim() || isSendingMessage}
        >
          {isSendingMessage ? (
            <>
              <div className="button-spinner"></div>
              Sending...
            </>
          ) : (
            'Send'
          )}
        </button>
      </form>
    </div>
  );
};

export default Chat;
