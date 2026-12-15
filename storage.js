const STORAGE_KEY = 'hamyar-ai.conversations.v1';

export function readConversations() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(value)) return [];
    return value
      .filter((item) => item && typeof item.id === 'string' && Array.isArray(item.messages))
      .slice(0, 15);
  } catch {
    return [];
  }
}

export function writeConversations(conversations) {
  try {
    const compact = conversations.slice(0, 15).map((item) => ({
      ...item,
      messages: Array.isArray(item.messages) ? item.messages.slice(-20) : [],
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Storage can be disabled or full; chat still works for the current session.
  }
}

export function makeId() {
  return globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
