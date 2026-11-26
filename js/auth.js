import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { auth } from "./firebase-config.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates email and password before calling Firebase Auth.
 * @param {string} email
 * @param {string} password
 * @returns {{ valid: boolean, emailError: string, passwordError: string }}
 */
export function validateAuthInputs(email, password) {
  const trimmedEmail = email.trim();
  let emailError = "";
  let passwordError = "";

  if (!trimmedEmail) {
    emailError = "Email address is required.";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    emailError = "Please enter a valid email address.";
  }

  if (!password) {
    passwordError = "Password is required.";
  } else if (password.length < 6) {
    passwordError = "Password must be at least 6 characters.";
  }

  return {
    valid: !emailError && !passwordError,
    emailError,
    passwordError
  };
}

/**
 * Maps Firebase Auth error codes to user-friendly messages.
 * @param {unknown} error
 * @returns {string}
 */
export function mapAuthError(error) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";

  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please check your credentials and try again.";
    case "auth/invalid-email":
      return "The email address format is not valid.";
    case "auth/weak-password":
      return "Password is too weak. Please use at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection and try again.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not enabled in Firebase Authentication.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact support for assistance.";
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
    case "auth/invalid-api-key":
      return "Invalid Firebase API key. Please check js/firebase-config.js.";
    default:
      return "Authentication failed. Please verify your Firebase configuration and try again.";
  }
}

/**
 * Subscribes to Firebase authentication state changes.
 * @param {(user: import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js").User | null) => void} callback
 * @returns {() => void}
 */
export function subscribeToAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Signs in an existing user with email and password.
 * @param {string} email
 * @param {string} password
 */
export function signInUser(email, password) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

/**
 * Creates a new user account with email and password.
 * @param {string} email
 * @param {string} password
 */
export function signUpUser(email, password) {
  return createUserWithEmailAndPassword(auth, email.trim(), password);
}

/**
 * Signs out the currently authenticated user.
 */
export function signOutUser() {
  return signOut(auth);
}
