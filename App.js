import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AppProvider } from './src/data/AppContext';
import LoginScreen from './src/screens/LoginScreen';
import AdminDashboard from './src/screens/AdminDashboard';
import EmployeeDashboard from './src/screens/EmployeeDashboard';

export default function App() {
  const [user, setUser] = useState(null);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setUser(null);
  };

  return (
    <AppProvider>
      <StatusBar style="light" />
      {!user
        ? <LoginScreen onLogin={handleLogin} />
        : user.role === 'admin'
          ? <AdminDashboard onLogout={handleLogout} />
          : <EmployeeDashboard currentUser={user} onLogout={handleLogout} />
      }
    </AppProvider>
  );
}
