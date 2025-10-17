import React, { useState, useEffect } from 'react';
import { User, Message, CounterState } from '../types';

interface ActivityItem {
  id: string;
  type: 'user_joined' | 'user_left' | 'message_sent' | 'counter_updated' | 'user_typing';
  userId: string;
  userName: string;
  timestamp: number;
  data?: Record<string, unknown>;
}

interface ActivityFeedProps {
  users: User[];
  messages: Message[];
  counter: CounterState;
  currentUser: User | null;
}

const ActivityFeed: React.FC<ActivityFeedProps> = ({ 
  users, 
  messages, 
  counter, 
  currentUser 
}) => {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [previousUsers, setPreviousUsers] = useState<User[]>([]);
  const [previousMessages, setPreviousMessages] = useState<Message[]>([]);
  const [previousCounterValue, setPreviousCounterValue] = useState(0);

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'user_joined': return '👋';
      case 'user_left': return '👋';
      case 'message_sent': return '💬';
      case 'counter_updated': return '🔢';
      case 'user_typing': return '⌨️';
      default: return '📝';
    }
  };

  const getActivityText = (activity: ActivityItem) => {
    switch (activity.type) {
      case 'user_joined':
        return `${activity.userName} joined the session`;
      case 'user_left':
        return `${activity.userName} left the session`;
      case 'message_sent':
        return `${activity.userName} sent a message`;
      case 'counter_updated':
        return `${activity.userName} updated the counter to ${activity.data?.newValue}`;
      case 'user_typing':
        return `${activity.userName} is typing...`;
      default:
        return 'Activity occurred';
    }
  };

  // Track user changes
  useEffect(() => {
    const currentUserIds = new Set(users.map(user => user.id));
    const previousUserIds = new Set(previousUsers.map(user => user.id));

    const joinedUsers = users.filter(user => !previousUserIds.has(user.id));
    const leftUsers = previousUsers.filter(user => !currentUserIds.has(user.id));

    const newActivities: ActivityItem[] = [];

    joinedUsers.forEach(user => {
      if (user.id !== currentUser?.id) { // Don't track current user joining
        newActivities.push({
          id: `join_${user.id}_${Date.now()}`,
          type: 'user_joined',
          userId: user.id,
          userName: user.name,
          timestamp: Date.now()
        });
      }
    });

    leftUsers.forEach(user => {
      if (user.id !== currentUser?.id) { // Don't track current user leaving
        newActivities.push({
          id: `leave_${user.id}_${Date.now()}`,
          type: 'user_left',
          userId: user.id,
          userName: user.name,
          timestamp: Date.now()
        });
      }
    });

    if (newActivities.length > 0) {
      setActivities(prev => [...newActivities, ...prev].slice(0, 50)); // Keep last 50 activities
    }

    setPreviousUsers([...users]);
  }, [users, previousUsers, currentUser]);

  // Track new messages
  useEffect(() => {
    const newMessages = messages.filter(msg => 
      !previousMessages.some(prevMsg => prevMsg.id === msg.id)
    );

    const newActivities: ActivityItem[] = newMessages
      .filter(msg => msg.userId !== currentUser?.id) // Don't track own messages
      .map(msg => ({
        id: `msg_${msg.id}_${Date.now()}`,
        type: 'message_sent',
        userId: msg.userId,
        userName: msg.userName,
        timestamp: msg.timestamp
      }));

    if (newActivities.length > 0) {
      setActivities(prev => [...newActivities, ...prev].slice(0, 50));
    }

    setPreviousMessages([...messages]);
  }, [messages, previousMessages, currentUser]);

  // Track counter changes
  useEffect(() => {
    if (counter.value !== previousCounterValue && previousCounterValue !== 0) {
      const newActivity: ActivityItem = {
        id: `counter_${Date.now()}`,
        type: 'counter_updated',
        userId: '', // Counter updates don't have a specific user
        userName: counter.lastUpdatedBy || 'Someone',
        timestamp: counter.lastUpdatedAt,
        data: { newValue: counter.value }
      };

      setActivities(prev => [newActivity, ...prev].slice(0, 50));
    }

    setPreviousCounterValue(counter.value);
  }, [counter, previousCounterValue]);

  // Track typing indicators
  useEffect(() => {
    const typingUsers = users.filter(user => 
      user.isTyping && user.id !== currentUser?.id
    );

    const newActivities: ActivityItem[] = typingUsers.map(user => ({
      id: `typing_${user.id}_${Date.now()}`,
      type: 'user_typing',
      userId: user.id,
      userName: user.name,
      timestamp: Date.now()
    }));

    // Remove old typing activities and add new ones
    setActivities(prev => [
      ...newActivities,
      ...prev.filter(activity => 
        activity.type !== 'user_typing' || 
        typingUsers.some(user => user.id === activity.userId)
      )
    ].slice(0, 50));
  }, [users, currentUser]);

  return (
    <div className="activity-feed">
      <h3 className="activity-feed-title">Activity Feed</h3>
      <div className="activity-list">
        {activities.length === 0 ? (
          <div className="no-activity">
            <p>No recent activity</p>
          </div>
        ) : (
          activities.map((activity) => (
            <div 
              key={activity.id} 
              className={`activity-item ${activity.type}`}
            >
              <div className="activity-icon">
                {getActivityIcon(activity.type)}
              </div>
              <div className="activity-content">
                <div className="activity-text">
                  {getActivityText(activity)}
                </div>
                <div className="activity-time">
                  {formatTimestamp(activity.timestamp)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ActivityFeed;
