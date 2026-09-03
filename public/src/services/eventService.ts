import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  getDocs,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { EventItem } from '../types.ts';

const EVENTS_COLLECTION = 'events';

/**
 * Subscribe to real-time updates for a user's events
 */
export function subscribeUserEvents(
  userId: string,
  onUpdate: (events: EventItem[]) => void,
  onError?: (err: Error) => void
) {
  if (!userId) {
    onUpdate([]);
    return () => {};
  }

  const q = query(
    collection(db, EVENTS_COLLECTION),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const events: EventItem[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        events.push({
          id: docSnap.id,
          userId: data.userId,
          title: data.title || 'Untitled Event',
          type: data.type || 'General',
          date: data.date || '',
          time: data.time || '',
          location: data.location || '',
          description: data.description || '',
          budget: Number(data.budget) || 0,
          guestCount: Number(data.guestCount) || 0,
          status: data.status || 'planning',
          theme: data.theme || '',
          schedule: Array.isArray(data.schedule) ? data.schedule : [],
          checklist: Array.isArray(data.checklist) ? data.checklist : [],
          budgetBreakdown: Array.isArray(data.budgetBreakdown) ? data.budgetBreakdown : [],
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
      });

      // Sort by date ascending (soonest first)
      events.sort((a, b) => {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      });

      onUpdate(events);
    },
    (error) => {
      console.error('Firestore events subscription error:', error);
      if (onError) onError(error);
    }
  );
}

/**
 * Fetch a single event by ID
 */
export async function getEventById(eventId: string): Promise<EventItem | null> {
  const docRef = doc(db, EVENTS_COLLECTION, eventId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    id: snap.id,
    userId: data.userId,
    title: data.title || '',
    type: data.type || 'General',
    date: data.date || '',
    time: data.time || '',
    location: data.location || '',
    description: data.description || '',
    budget: Number(data.budget) || 0,
    guestCount: Number(data.guestCount) || 0,
    status: data.status || 'planning',
    theme: data.theme || '',
    schedule: Array.isArray(data.schedule) ? data.schedule : [],
    checklist: Array.isArray(data.checklist) ? data.checklist : [],
    budgetBreakdown: Array.isArray(data.budgetBreakdown) ? data.budgetBreakdown : [],
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt || new Date().toISOString(),
  };
}

/**
 * Create a new event document in Firestore
 */
export async function createEvent(
  userId: string,
  eventData: Omit<EventItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!userId) throw new Error('User must be authenticated to create an event.');

  const newDoc = {
    ...eventData,
    userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    serverCreated: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, EVENTS_COLLECTION), newDoc);
  return docRef.id;
}

/**
 * Update an existing event in Firestore
 */
export async function updateEvent(
  eventId: string,
  updates: Partial<Omit<EventItem, 'id' | 'userId'>>
): Promise<void> {
  const docRef = doc(db, EVENTS_COLLECTION, eventId);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Delete an event in Firestore
 */
export async function deleteEvent(eventId: string): Promise<void> {
  const docRef = doc(db, EVENTS_COLLECTION, eventId);
  await deleteDoc(docRef);
}
