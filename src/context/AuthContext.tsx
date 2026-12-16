import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import type { SavedAddress, UserProfile } from '../lib/types';

export const AUTHORIZED_ADMIN_EMAIL = 'rehan62088@gmail.com';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOut: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  localWishlist: string[];
  updateCustomerProfile: (data: { displayName?: string; phone?: string }) => Promise<void>;
  saveAddress: (address: Omit<SavedAddress, 'id'> & { id?: string }) => Promise<void>;
  removeAddress: (addressId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_WISHLIST_KEY = 'twrstoree_wishlist_v1';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === AUTHORIZED_ADMIN_EMAIL
  );

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!firebaseUser || !firebaseUser.email) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialWishlist = guestWishlist.slice(0, 50);
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || '').slice(0, 100),
            email: firebaseUser.email,
            phone: '',
            addresses: [],
            wishlist: initialWishlist,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Failed to initialize user profile:', err);
      }

      unsubProfile = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          }
          setLoading(false);
        },
        (error) => {
          setLoading(false);
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
  };

  const localWishlist = user && profile ? profile.wishlist || [] : guestWishlist;

  const toggleWishlist = async (productId: string) => {
    const cleanId = productId.slice(0, 128);
    if (!user) {
      setGuestWishlist((prev) => {
        const next = prev.includes(cleanId)
          ? prev.filter((id) => id !== cleanId)
          : [...prev, cleanId].slice(0, 50);
        try {
          localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
      return;
    }

    const current = profile?.wishlist || [];
    const next = current.includes(cleanId)
      ? current.filter((id) => id !== cleanId)
      : [...current, cleanId].slice(0, 50);

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        wishlist: next,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const updateCustomerProfile = async (data: { displayName?: string; phone?: string }) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: (data.displayName ?? profile?.displayName ?? '').trim().slice(0, 100),
        phone: (data.phone ?? profile?.phone ?? '').trim().slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const saveAddress = async (address: Omit<SavedAddress, 'id'> & { id?: string }) => {
    if (!user) return;
    const existingAddresses = profile?.addresses || [];
    const addrId = address.id || `addr_${Date.now()}`;
    const entry: SavedAddress = {
      id: addrId,
      label: address.label.trim().slice(0, 40) || 'Home',
      fullName: address.fullName.trim().slice(0, 100),
      phone: address.phone.trim().slice(0, 16),
      line1: address.line1.trim().slice(0, 200),
      line2: (address.line2 || '').trim().slice(0, 200),
      landmark: (address.landmark || '').trim().slice(0, 120),
      city: address.city.trim().slice(0, 80),
      state: address.state.trim().slice(0, 80),
      pincode: address.pincode.trim().slice(0, 6),
    };

    const filtered = existingAddresses.filter((a) => a.id !== addrId);
    const next = [entry, ...filtered].slice(0, 5);

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        addresses: next,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const removeAddress = async (addressId: string) => {
    if (!user) return;
    const next = (profile?.addresses || []).filter((a) => a.id !== addressId);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        addresses: next,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        signInWithGoogle,
        signOut,
        toggleWishlist,
        localWishlist,
        updateCustomerProfile,
        saveAddress,
        removeAddress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
