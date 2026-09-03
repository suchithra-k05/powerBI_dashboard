import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { ConversationItem, ChatMessage } from '../types.ts';

const CONVERSATIONS_COLLECTION = 'conversations';

/**
 * Subscribe to real-time updates of user conversations
 */
export function subscribeUserConversations(
  userId: string,
  onUpdate: (conversations: ConversationItem[]) => void,
  onError?: (err: Error) => void
) {
  if (!userId) {
    onUpdate([]);
    return () => {};
  }

  const q = query(
    collection(db, CONVERSATIONS_COLLECTION),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const convs: ConversationItem[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        convs.push({
          id: docSnap.id,
          userId: data.userId,
          title: data.title || 'Event Planning Chat',
          eventId: data.eventId,
          eventTitle: data.eventTitle,
          messages: Array.isArray(data.messages) ? data.messages : [],
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
      });

      // Sort by updatedAt descending (newest activity first)
      convs.sort((a, b) => {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });

      onUpdate(convs);
    },
    (error) => {
      console.error('Firestore conversations subscription error:', error);
      if (onError) onError(error);
    }
  );
}

/**
 * Save or update a conversation
 */
export async function saveConversation(
  userId: string,
  conversationId: string | null,
  title: string,
  messages: ChatMessage[],
  eventId?: string,
  eventTitle?: string
): Promise<string> {
  if (!userId) throw new Error('User must be authenticated to save conversation.');

  if (conversationId) {
    const docRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
    await updateDoc(docRef, {
      title,
      messages,
      ...(eventId ? { eventId, eventTitle } : {}),
      updatedAt: new Date().toISOString(),
    });
    return conversationId;
  } else {
    const newDoc = {
      userId,
      title: title || 'New Conversation',
      messages,
      ...(eventId ? { eventId, eventTitle } : {}),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      serverCreated: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, CONVERSATIONS_COLLECTION), newDoc);
    return ref.id;
  }
}

/**
 * Delete a conversation
 */
export async function deleteConversation(conversationId: string): Promise<void> {
  const docRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await deleteDoc(docRef);
}
