import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

// Define the shape of our User object
interface User {
  id: number;
  email: string;
  full_name: string;
  is_admin: boolean;
}

// Define the shape of the context
interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => void;
}

// Create the context
export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Define props for the provider component
interface AuthProviderProps {
  children: ReactNode;
}

const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'));
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // This effect runs when the app loads
    // It tries to fetch the user if a token is found in localStorage
    const fetchUser = async () => {
      if (token) {
        try {
          // Set the token on our API helper
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          // Fetch the user's details
          const response = await api.get('/auth/me');
          setUser(response.data);
        } catch (error) {
          // Token is invalid or expired
          console.error('Failed to fetch user', error);
          logout(); // Clear the bad token
        }
      }
      setIsLoading(false);
    };

    fetchUser();
  }, [token]);

  const login = async (newToken: string) => {
    // 1. Save token to localStorage
    localStorage.setItem('access_token', newToken);
    // 2. Set token in API helper
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    // 3. Update state
    setToken(newToken);
    // 4. Fetch and save user details
    try {
      const response = await api.get('/auth/me');
      setUser(response.data);
      // 5. Redirect to the admin dashboard
      navigate('/admin');
    } catch (error) {
      console.error('Failed to fetch user after login', error);
    }
  };

  const logout = () => {
    // Clear everything
    setUser(null);
    setToken(null);
    localStorage.removeItem('access_token');
    delete api.defaults.headers.common['Authorization'];
    // Redirect to login page
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {!isLoading && children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;