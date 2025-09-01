import { useEffect, useState } from 'react';
import {
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously,
  signInWithPhoneNumber,
  RecaptchaVerifier,
} from 'firebase/auth';
import useFireBase from './useFireBase';
import { App } from 'antd';
import useUser from './useUser';
import { User } from '../utils/auth.types';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

export default function useAuth() {
  const { message } = App.useApp();
  const { firebaseAuth } = useFireBase();
  const { setUser, user } = useUser();
  const [loading, setLoading] = useState(true);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);

  // Initialize recaptcha verifier
  useEffect(() => {
    try {
      if (!document.getElementById('recaptcha-container')) {
        const container = document.createElement('div');
        container.id = 'recaptcha-container';
        document.body.appendChild(container);
      }

      if (!recaptchaVerifier) {
        const verifier = new RecaptchaVerifier(firebaseAuth, 'recaptcha-container', {
          size: 'invisible',
        });
        setRecaptchaVerifier(verifier);

        return () => {
          verifier.clear();
          const container = document.getElementById('recaptcha-container');
          if (container) {
            container.remove();
          }
        };
      }
    } catch (error) {
      console.error('Error initializing recaptcha:', error);
    }
  }, [firebaseAuth, recaptchaVerifier]);

  async function firebaseLoginWithGoogle() {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(firebaseAuth, provider);
      const idToken = await result.user.getIdToken();

      const response = await axios.post(`${API_BASE_URL}/auth/google`, { idToken });
      const { token, user: userData } = response.data;

      setUser(userData);
      localStorage.setItem('authToken', token);
      setLoading(false);
      return result;
    } catch (error) {
      message.error('Error signing in with Google');
      setLoading(false);
    }
  }

  async function firebaseLoginWithPhone(phoneNumber: string) {
    if (!recaptchaVerifier) {
      message.error('Recaptcha not initialized');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/phone`, {
        phoneNumber,
      });

      if (response.data.sessionInfo) {
        localStorage.setItem('phoneSessionInfo', response.data.sessionInfo);
        setLoading(false);
        return { verificationId: response.data.sessionInfo };
      }
    } catch (error) {
      message.error('Error signing in with phone number');
      setLoading(false);
    }
  }

  async function firebaseLoginAnonymously() {
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/anonymous`);
      const { token, user: userData } = response.data;

      setUser(userData);
      localStorage.setItem('authToken', token);
      setLoading(false);
      return response.data;
    } catch (error) {
      message.error('Error signing in anonymously');
      setLoading(false);
    }
  }

  const firebaseLogout = async () => {
    try {
      const currentUser = firebaseAuth.currentUser;
      if (currentUser) {
        await axios.post(`${API_BASE_URL}/auth/logout`, {
          uid: currentUser.uid,
        });
      }

      await signOut(firebaseAuth);
      setUser(null);
      localStorage.removeItem('authToken');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      axios
        .post(`${API_BASE_URL}/auth/verify`, { token })
        .then(response => {
          setUser(response.data.user);
        })
        .catch(() => {
          localStorage.removeItem('authToken');
          setUser(null);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, async currentUser => {
      if (!currentUser) {
        setUser(null);
      }
    });

    return () => unsubscribe();
  }, [firebaseAuth, setUser]);

  return {
    firebaseLoginWithGoogle,
    firebaseLogout,
    firebaseLoginWithPhone,
    firebaseLoginAnonymously,
    loading,
    user,
  };
}
