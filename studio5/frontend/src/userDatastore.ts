import { apiUrl } from './config/api';

export interface Address {
  id: string;
  street: string;
  city: string;
  zip: string;
  country: string;
  isDefault?: boolean;
}

export interface UserData {
  address?: {
    street?: string;
    city?: string;
    zip?: string;
    country?: string;
  };
  addresses?: Address[];
  wishlist?: string[];
  orders?: any[];
  name?: string;
  email?: string;
  phone?: string;
  photoURL?: string;
}

export const fetchUserData = async (uid: string): Promise<UserData> => {
  if (!uid) return {};
  try {
    const response = await fetch(apiUrl(`/api/users/${uid}`));
    if (response.ok) {
      return await response.json();
    }
  } catch (err) {
    console.error("fetchUserData error:", err);
  }
  return { wishlist: [], orders: [], address: { street: '', city: '', zip: '', country: '' } };
};

export const updateUserData = async (uid: string, data: Partial<UserData>) => {
  if (!uid) return;
  try {
    const response = await fetch(apiUrl(`/api/users/${uid}`), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      console.warn("Failed to sync user data to backend");
    }
  } catch (error) {
    console.error("updateUserData error:", error);
  }
};
