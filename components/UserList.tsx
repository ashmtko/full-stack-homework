import React, { useState, useEffect } from 'react';
import { User } from '../types';

interface UserListProps {
  users: User[];
  currentUser: User | null;
}

const UserList: React.FC<UserListProps> = ({ users, currentUser }) => {
  const [previousUsers, setPreviousUsers] = useState<User[]>([]);
  const [userChanges, setUserChanges] = useState<{ type: 'joined' | 'left'; user: User }[]>([]);

  const formatLastActivity = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    
    if (diff < 1000) return 'just now';
    if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return `${Math.floor(diff / 3600000)}h ago`;
  };

  const isUserActive = (timestamp: number) => {
    const now = Date.now();
    return now - timestamp < 10000; // Active if last activity within 10 seconds
  };

  // Track user changes for join/leave indicators
  useEffect(() => {
    const currentUserIds = new Set(users.map(user => user.id));
    const previousUserIds = new Set(previousUsers.map(user => user.id));

    const joinedUsers = users.filter(user => !previousUserIds.has(user.id));
    const leftUsers = previousUsers.filter(user => !currentUserIds.has(user.id));

    const changes: { type: 'joined' | 'left'; user: User }[] = [
      ...joinedUsers.map(user => ({ type: 'joined' as const, user })),
      ...leftUsers.map(user => ({ type: 'left' as const, user }))
    ];

    if (changes.length > 0) {
      setUserChanges(changes);
      
      // Clear changes after 3 seconds
      setTimeout(() => {
        setUserChanges([]);
      }, 3000);
    }

    setPreviousUsers([...users]);
  }, [users, previousUsers]);

  return (
    <div className="user-list">
      <h3 className="user-list-title">Active Users ({users.length})</h3>
      
      {/* User change indicators */}
      {userChanges.length > 0 && (
        <div className="user-change-indicators">
          {userChanges.map((change, index) => (
            <div 
              key={`${change.type}-${change.user.id}-${index}`}
              className={`user-change-indicator ${change.type}`}
            >
              {change.type === 'joined' ? '👋' : '👋'} {change.user.name} {change.type === 'joined' ? 'joined' : 'left'}
            </div>
          ))}
        </div>
      )}
      
      <div className="user-list-content">
        {users.map((user) => (
          <div 
            key={user.id} 
            className={`user-item ${user.id === currentUser?.id ? 'current-user' : ''} ${isUserActive(user.lastActivity) ? 'active' : 'inactive'}`}
          >
            <div className="user-info">
              <div className="user-avatar">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name} width="40" height="40" />
                ) : (
                  <span>{user.name.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="user-details">
                <div className="user-name">
                  {user.name}
                  {user.id === currentUser?.id && ' (You)'}
                </div>
                <div className="user-activity">
                  {user.isTyping ? (
                    <span className="typing-indicator">typing...</span>
                  ) : (
                    <span className="last-activity">
                      {isUserActive(user.lastActivity) ? 'online' : formatLastActivity(user.lastActivity)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className={`status-indicator ${isUserActive(user.lastActivity) ? 'online' : 'offline'}`} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserList;
