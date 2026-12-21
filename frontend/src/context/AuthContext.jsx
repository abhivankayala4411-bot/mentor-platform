
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { api } from '@/services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const updateUser = (session) => {
    if (!session?.user) {
      setUser(null);
      localStorage.removeItem('sb_access_token');
      return;
    }

    const authUser = session.user;

    setUser({
      id: authUser.id,
      name: authUser.user_metadata?.name || authUser.email,
      email: authUser.email,
      role: authUser.user_metadata?.role || 'student',
      profile_image: authUser.user_metadata?.avatar_url || null,
    });

    localStorage.setItem('sb_access_token', session.access_token);
  };

  const syncUserToBackend = async (session) => {
    try {
      const authUser = session.user;

      const response = await api.post('/auth/register', {
        supabase_user_id: authUser.id,
        email: authUser.email,
        name: authUser.user_metadata?.name || authUser.email,
        role: authUser.user_metadata?.role || 'student',
      });

      // Use the backend's local user ID for sessions, chat and WebRTC.
      const backendUser = response.data;
      setUser({
        id: backendUser.id,
        name: backendUser.name,
        email: backendUser.email,
        role: backendUser.role,
        profile_image: backendUser.profile_image || authUser.user_metadata?.avatar_url || null,
      });
      return backendUser;
    } catch (err) {
      console.warn('Backend user sync warning:', err.message);
    }
  };

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (mounted && data.session) {
          updateUser(data.session);
          await syncUserToBackend(data.session);
        }
      } catch (err) {
        console.error('Auth initialization error:', err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      updateUser(session);

      if (session && ['SIGNED_IN', 'TOKEN_REFRESHED'].includes(event)) {
        setTimeout(() => {
          syncUserToBackend(session);
        }, 0);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      updateUser(data.session);
      await syncUserToBackend(data.session);
    } catch (err) {
      throw new Error(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const signup = async (name, email, password, role) => {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            name,
            role,
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        updateUser(data.session);
        await syncUserToBackend(data.session);
      }

      return {
        user: data.user,
        session: data.session,
        needsEmailConfirmation: !data.session,
      };
    } catch (err) {
      throw new Error(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.warn('Signout warning:', err.message);
    } finally {
      setUser(null);
      localStorage.removeItem('sb_access_token');
    }
  };

  const value = {
    user,
    loading,
    isStudent: user?.role === 'student',
    isMentor: user?.role === 'mentor',
    login,
    signup,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};
