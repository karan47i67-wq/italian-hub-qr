import RestaurantProSuite from './components/RestaurantProSuite.jsx';
import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import CustomerPage from './pages/CustomerPage.jsx';
import StaffPage from './pages/StaffPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ErrorBoundary>
            <CustomerPage />
          <RestaurantProSuite />
</ErrorBoundary>
        }
      />
      <Route
        path="/staff"
        element={
          <ErrorBoundary>
            <StaffPage />
          <RestaurantProSuite />
</ErrorBoundary>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
