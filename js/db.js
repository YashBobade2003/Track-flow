import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

const APPLICATIONS_COLLECTION = "applications";

export const VALID_STATUSES = ["Wishlist", "Applied", "Interview", "Offer", "Rejected"];
export const VALID_WORK_MODES = ["Remote", "Hybrid", "On-site"];

function getTimestampMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.seconds === "number") return ts.seconds * 1000;
  return 0;
}

/**
 * Sorts applications client-side (newest appliedDate first, then newest createdAt)
 * to avoid requiring a Firestore composite index on fresh projects.
 * @param {Array<Record<string, any>>} items
 */
function sortApplications(items) {
  return items.sort((a, b) => {
    const dateA = a.appliedDate || "";
    const dateB = b.appliedDate || "";
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }
    return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
  });
}

/**
 * Subscribes to real-time updates for the signed-in user's applications.
 * @param {string} userId
 * @param {(applications: Array<Record<string, any>>) => void} onData
 * @param {(error: Error) => void} onError
 * @returns {() => void} Unsubscribe function
 */
export function subscribeToUserApplications(userId, onData, onError) {
  const appsQuery = query(
    collection(db, APPLICATIONS_COLLECTION),
    where("userId", "==", userId)
  );

  return onSnapshot(
    appsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      onData(sortApplications(items));
    },
    (error) => {
      if (typeof onError === "function") {
        onError(error);
      }
    }
  );
}

/**
 * Creates a new application document owned by the current authenticated user.
 * @param {{
 *   company: string,
 *   role: string,
 *   location?: string,
 *   workMode: string,
 *   status: string,
 *   appliedDate?: string,
 *   jobUrl?: string,
 *   notes?: string
 * }} data
 */
export async function createApplication(data) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("You must be signed in to add an application.");
  }

  const payload = {
    userId: user.uid,
    company: data.company.trim(),
    role: data.role.trim(),
    location: (data.location || "").trim(),
    workMode: VALID_WORK_MODES.includes(data.workMode) ? data.workMode : "Remote",
    status: VALID_STATUSES.includes(data.status) ? data.status : "Applied",
    appliedDate: data.appliedDate || "",
    jobUrl: (data.jobUrl || "").trim(),
    notes: (data.notes || "").trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  return addDoc(collection(db, APPLICATIONS_COLLECTION), payload);
}

/**
 * Updates an existing application document.
 * @param {string} id
 * @param {Record<string, any>} updates
 */
export async function updateApplication(id, updates) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("You must be signed in to update an application.");
  }

  const sanitized = { ...updates };
  delete sanitized.id;
  delete sanitized.userId;
  delete sanitized.createdAt;

  if (typeof sanitized.company === "string") sanitized.company = sanitized.company.trim();
  if (typeof sanitized.role === "string") sanitized.role = sanitized.role.trim();
  if (typeof sanitized.location === "string") sanitized.location = sanitized.location.trim();
  if (typeof sanitized.jobUrl === "string") sanitized.jobUrl = sanitized.jobUrl.trim();
  if (typeof sanitized.notes === "string") sanitized.notes = sanitized.notes.trim();

  const docRef = doc(db, APPLICATIONS_COLLECTION, id);
  return updateDoc(docRef, {
    ...sanitized,
    updatedAt: serverTimestamp()
  });
}

/**
 * Updates only the status field of an application.
 * @param {string} id
 * @param {string} status
 */
export async function updateApplicationStatus(id, status) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Invalid status: ${status}`);
  }
  return updateApplication(id, { status });
}

/**
 * Deletes an application document by ID.
 * @param {string} id
 */
export async function deleteApplication(id) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("You must be signed in to delete an application.");
  }
  const docRef = doc(db, APPLICATIONS_COLLECTION, id);
  return deleteDoc(docRef);
}
