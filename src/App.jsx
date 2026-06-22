import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { checkAuthSession, forceClientLogout } from './features/auth/authSlice';
import AppRoutes from './routes/routes';

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    // Attempt to restore user session on initial application load
    dispatch(checkAuthSession());

    // Register a global event listener to catch refresh token failures from axios
    const handleForceLogout = () => {
      dispatch(forceClientLogout());
    };

    window.addEventListener('auth-logout', handleForceLogout);

    return () => {
      window.removeEventListener('auth-logout', handleForceLogout);
    };
  }, [dispatch]);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
