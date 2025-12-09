
import type { User } from '../types';

const getApiUrl = () => {
  return import.meta.env?.VITE_API_URL || 'http://localhost:3001';
};

const BASE_URL = getApiUrl();
const API_URL = `${BASE_URL}/api`;
const STORAGE_KEY_SESSION = 'mindpulse_session';

export const apiLogin = async (email: string, password: string): Promise<User> => {
  try {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      const data = await response.json();
      if (response.status === 403 && data.error === 'ACCOUNT_PENDING') {
        throw new Error('ACCOUNT_PENDING');
      }
      if (response.status === 403 && data.error === 'ACCOUNT_REJECTED') {
        // Create custom error object to pass the reason
        const err: any = new Error('ACCOUNT_REJECTED');
        err.reason = data.reason;
        throw err;
      }
      throw new Error('Invalid credentials');
    }

    const data = await response.json();
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(data.user));
    return data.user;
  } catch (error) {
    console.error("Login Error:", error);
    throw error;
  }
};

export const apiSignup = async (name: string, email: string, role: 'member' | 'admin', groupCode: string, password: string, requestAccess: boolean = false): Promise<User> => {
  try {
    const response = await fetch(`${API_URL}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, role, groupCode, password, requestAccess }) 
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.code || errorData.error || 'Signup failed');
    }

    const data = await response.json();
    if (data.user.status === 'pending') {
      // Don't log them in yet, just return the user so UI can show success message
      return data.user;
    }
    
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(data.user));
    return data.user;
  } catch (error) {
    console.error("Signup Error:", error);
    throw error;
  }
};

export const apiLogout = async () => {
  localStorage.removeItem(STORAGE_KEY_SESSION);
};

export const getSession = (): User | null => {
  const stored = localStorage.getItem(STORAGE_KEY_SESSION);
  return stored ? JSON.parse(stored) : null;
};

export const getGroupMembers = async (groupId: string): Promise<User[]> => {
  try {
    const response = await fetch(`${API_URL}/users?groupId=${groupId}`);
    if (!response.ok) return [];
    return await response.json();
  } catch (e) {
    console.error("Failed to fetch members", e);
    return [];
  }
};

export const fetchPendingRequests = async (groupId: string): Promise<User[]> => {
  try {
    const response = await fetch(`${API_URL}/groups/${groupId}/requests`);
    if (!response.ok) return [];
    return await response.json();
  } catch (e) {
    console.error("Failed to fetch pending requests", e);
    return [];
  }
};

export const approveUser = async (userId: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/users/${userId}/approve`, {
      method: 'POST'
    });
    return response.ok;
  } catch (e) {
    console.error("Failed to approve user", e);
    return false;
  }
};

export const rejectUser = async (userId: string, reason?: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/users/${userId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    });
    return response.ok;
  } catch (e) {
    console.error("Failed to reject user", e);
    return false;
  }
};
