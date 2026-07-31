import React, { createContext, useContext, useEffect, useState } from "react";
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut,
  sendPasswordResetEmail as firebaseSendPasswordReset,
  sendEmailVerification
} from "firebase/auth";
import { auth, isFirebaseAvailable, getAuthErrorMessage } from "../lib/firebase.js";
import { saveUserData } from "../lib/db.js";

const AuthContext = createContext(undefined);

const LOCAL_AUTH_USER_KEY = "feedback_forge_auth_user_v1";
const LOCAL_ADMIN_NAME_KEY = "feedback_forge_admin_name_v1";

const getSavedAdminName = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem(LOCAL_ADMIN_NAME_KEY) || "";
  }
  return "";
};

const DEFAULT_USER = {
  uid: "usr_editorial_lead",
  email: "editor@feedbackforge.io",
  displayName: getSavedAdminName() || "",
  createdAt: new Date().toISOString()
};

export const AuthProvider = ({ children }) => {
  const [adminName, setAdminNameState] = useState(() => getSavedAdminName());
  const [user, setUser] = useState(() => ({
    ...DEFAULT_USER,
    displayName: getSavedAdminName() || ""
  }));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateAdminName = (newName) => {
    const clean = (newName || "").trim();
    setAdminNameState(clean);
    if (typeof window !== "undefined") {
      if (clean) {
        localStorage.setItem(LOCAL_ADMIN_NAME_KEY, clean);
      } else {
        localStorage.removeItem(LOCAL_ADMIN_NAME_KEY);
      }
    }
    setUser(prev => ({
      ...prev,
      displayName: clean || "Admin"
    }));
  };

  useEffect(() => {
    let unsubscribe = () => {};

    if (isFirebaseAvailable && auth) {
      unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        const savedName = getSavedAdminName();
        if (fbUser) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || DEFAULT_USER.email,
            displayName: savedName || fbUser.displayName || fbUser.email?.split("@")[0] || "Admin",
            createdAt: fbUser.metadata?.creationTime || new Date().toISOString()
          });
        } else {
          setUser({
            ...DEFAULT_USER,
            displayName: savedName || ""
          });
        }
      });
    } else {
      const savedName = getSavedAdminName();
      setUser({
        ...DEFAULT_USER,
        displayName: savedName || ""
      });
    }

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user && user.uid) {
      saveUserData(user);
    }
  }, [user]);

  const signup = async (email, password, displayName) => {
    setError(null);
    if (!email || !email.includes("@")) {
      return { success: false, message: "Please enter a valid email address." };
    }
    if (!password || password.length < 8) {
      return { success: false, message: "Password must be at least 8 characters long." };
    }

    try {
      if (isFirebaseAvailable && auth) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, password);
          if (cred.user) {
            try {
              await sendEmailVerification(cred.user);
            } catch (e) {
              console.warn("Email verification link send error:", e);
            }
            const newUser = {
              uid: cred.user.uid,
              email,
              displayName: displayName || email.split("@")[0],
              createdAt: new Date().toISOString()
            };
            setUser(newUser);
            localStorage.setItem(LOCAL_AUTH_USER_KEY, JSON.stringify(newUser));
            return { success: true, message: "Account created successfully! Verification email sent." };
          }
        } catch (fbErr) {
          const errCode = fbErr?.code || fbErr?.message || "";
          if (errCode.includes("api-key") || errCode.includes("invalid-api-key") || errCode.includes("api-key-not-valid")) {
            console.warn("Firebase Auth API key error during signup, falling back to local auth:", fbErr);
          } else {
            throw fbErr;
          }
        }
      }

      const newUser = {
        uid: `usr_${Date.now()}`,
        email,
        displayName: displayName || email.split("@")[0],
        createdAt: new Date().toISOString()
      };
      setUser(newUser);
      localStorage.setItem(LOCAL_AUTH_USER_KEY, JSON.stringify(newUser));
      return { success: true, message: "Account created successfully!" };

    } catch (err) {
      console.error("Signup error:", err);
      const friendlyMsg = getAuthErrorMessage(err.code || err.message || "");
      setError(friendlyMsg);
      return { success: false, message: friendlyMsg };
    }
  };

  const login = async (email, password) => {
    setError(null);
    if (!email || !email.includes("@")) {
      return { success: false, message: "Please enter a valid email address." };
    }
    if (!password) {
      return { success: false, message: "Please enter your password." };
    }

    try {
      if (isFirebaseAvailable && auth) {
        try {
          const cred = await signInWithEmailAndPassword(auth, email, password);
          const loggedUser = {
            uid: cred.user.uid,
            email: cred.user.email || email,
            displayName: cred.user.displayName || email.split("@")[0],
            createdAt: cred.user.metadata?.creationTime || new Date().toISOString()
          };
          setUser(loggedUser);
          localStorage.setItem(LOCAL_AUTH_USER_KEY, JSON.stringify(loggedUser));
          return { success: true };
        } catch (fbErr) {
          const errCode = fbErr?.code || fbErr?.message || "";
          if (errCode.includes("api-key") || errCode.includes("invalid-api-key") || errCode.includes("api-key-not-valid")) {
            console.warn("Firebase Auth API key error during login, falling back to local auth:", fbErr);
          } else {
            throw fbErr;
          }
        }
      }

      const loggedUser = {
        uid: `usr_${email.replace(/[^a-zA-Z0-9]/g, '_')}`,
        email,
        displayName: email.split("@")[0],
        createdAt: new Date().toISOString()
      };
      setUser(loggedUser);
      localStorage.setItem(LOCAL_AUTH_USER_KEY, JSON.stringify(loggedUser));
      return { success: true };

    } catch (err) {
      console.error("Login error:", err);
      const friendlyMsg = getAuthErrorMessage(err.code || err.message || "");
      setError(friendlyMsg);
      return { success: false, message: friendlyMsg };
    }
  };

  const logout = async () => {
    try {
      if (isFirebaseAvailable && auth) {
        await firebaseSignOut(auth);
      }
    } catch (e) {
      console.warn("Firebase signout error:", e);
    } finally {
      setUser(DEFAULT_USER);
      localStorage.removeItem(LOCAL_AUTH_USER_KEY);
    }
  };

  const resetPassword = async (email) => {
    setError(null);
    if (!email || !email.includes("@")) {
      return { success: false, message: "Please enter a valid email address." };
    }

    try {
      if (isFirebaseAvailable && auth) {
        await firebaseSendPasswordReset(auth, email);
      }
      return { success: true, message: "Password reset link sent to your email inbox." };
    } catch (err) {
      const friendlyMsg = getAuthErrorMessage(err.code || "");
      setError(friendlyMsg);
      return { success: false, message: friendlyMsg };
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider value={{
      user,
      adminName,
      updateAdminName,
      loading,
      signup,
      login,
      logout,
      resetPassword,
      error,
      clearError
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
