import React, { useState, useEffect } from 'react';
import { FittingRoom } from './components/FittingRoom';
import { LoginForm } from './components/LoginForm';
import { useAvatarStore } from './stores/avatarStore';
import { clothingAPI, authAPI } from './api/client';
import { ClothingItem } from './types/index';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [clothingItems, setClothingItems] = useState<ClothingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { currentAvatar, generateAvatarFromMeasurements } = useAvatarStore();

  useEffect(() => {
    checkAuthentication();
    loadClothingItems();
  }, []);

  const checkAuthentication = () => {
    const token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    
    if (token && userData) {
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  };

  const loadClothingItems = async () => {
    try {
      const response = await clothingAPI.getAll();
      setClothingItems(response.data.data.items);
    } catch (error) {
      console.error('Failed to load clothing items:', error);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    try {
      const response = await authAPI.login({ email, password });
      const { token, user } = response.data.data;
      
      localStorage.setItem('auth_token', token);
      localStorage.setItem('user_data', JSON.stringify(user));
      setIsAuthenticated(true);

      // Create a default avatar if none exists
      if (!currentAvatar) {
        const defaultMeasurements = {
          height: 170,
          chest: 90,
          waist: 80,
          hips: 95,
          shoulderWidth: 45,
          armLength: 60,
          legLength: 85,
          timestamp: new Date().toISOString(),
          scanId: crypto.randomUUID()
        };
        await generateAvatarFromMeasurements(defaultMeasurements);
      }
    } catch (error) {
      console.error('Login failed:', error);
      alert('Login failed. Please check your credentials.');
    }
  };

  const handleRegister = async (email: string, password: string, firstName: string, lastName: string) => {
    try {
      const response = await authAPI.register({ email, password, firstName, lastName });
      const { token, user } = response.data.data;
      
      localStorage.setItem('auth_token', token);
      localStorage.setItem('user_data', JSON.stringify(user));
      setIsAuthenticated(true);

      // Create a default avatar for new users
      const defaultMeasurements = {
        height: 170,
        chest: 90,
        waist: 80,
        hips: 95,
        shoulderWidth: 45,
        armLength: 60,
        legLength: 85,
        timestamp: new Date().toISOString(),
        scanId: crypto.randomUUID()
      };
      await generateAvatarFromMeasurements(defaultMeasurements);
    } catch (error) {
      console.error('Registration failed:', error);
      alert('Registration failed. Please try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    setIsAuthenticated(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading Virtual Fitting Room...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8 animate-fade-in">
              <div className="mb-6">
                <div className="w-20 h-20 mx-auto bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-3xl">👗</span>
                </div>
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">
                Virtual Fitting Room
              </h1>
              <p className="text-gray-600 text-lg">Experience camera-powered virtual clothing try-on</p>
              <div className="flex items-center justify-center space-x-2 mt-4">
                <div className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full font-medium">
                  📱 Camera Powered
                </div>
                <div className="px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full font-medium">
                  🎯 AI Fitting
                </div>
              </div>
            </div>
            <div className="animate-slide-up">
              <LoginForm onLogin={handleLogin} onRegister={handleRegister} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Logout button - top right */}
      <div className="absolute top-4 right-4 z-50">
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600 bg-white px-3 py-1 rounded-full shadow-sm">
            {JSON.parse(localStorage.getItem('user_data') || '{}').email}
          </span>
          <button
            onClick={handleLogout}
            className="px-4 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors shadow-lg"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Full-screen FittingRoom */}
      <FittingRoom
        clothingItems={clothingItems}
        onFittingComplete={(result) => {
          console.log('Fitting analysis complete:', result);
        }}
      />
    </div>
  );
}

export default App;