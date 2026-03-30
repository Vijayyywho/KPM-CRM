import { collection, doc, setDoc, getDoc, getDocs, onSnapshot, query, orderBy, serverTimestamp, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Client } from '../types';

const CLIENTS_COLLECTION = 'clients';

// Local storage sync helpers
const migrateOldStatuses = (client: Client): Client => {
  const mapStatus = (s: string) => {
    switch (s) {
      case 'Yet to make': return 'Planning';
      case 'WIP': return 'In Progress';
      case 'Made': return 'Review';
      case 'Done': return 'Completed';
      default: return s;
    }
  };

  return {
    ...client,
    posts: client.posts?.map(p => ({ ...p, status: mapStatus(p.status) as any })) || [],
    reels: client.reels?.map(r => ({ ...r, status: mapStatus(r.status) as any })) || [],
    shoots: client.shoots?.map(s => ({ ...s, status: mapStatus(s.status) as any })) || [],
  };
};

const getStoredClients = (): Client[] => {
  const stored = localStorage.getItem('kpm_clients');
  if (!stored) return [];
  const parsed = JSON.parse(stored) as Client[];
  return parsed.map(migrateOldStatuses);
};

const syncToLocalStorage = (clients: Client[]) => {
  localStorage.setItem('kpm_clients', JSON.stringify(clients));
};

export const subscribeToClients = (callback: (clients: Client[]) => void) => {
  // Initial callback with stored data for fast load
  const initialClients = getStoredClients();
  if (initialClients.length > 0) {
    callback(initialClients);
  }

  const q = query(collection(db, CLIENTS_COLLECTION), orderBy('createdAt', 'desc'));

  return onSnapshot(q, (snapshot) => {
    const clients: Client[] = [];
    snapshot.forEach((doc) => {
      const rawData = { id: doc.id, ...doc.data() } as Client;
      clients.push(migrateOldStatuses(rawData));
    });

    // Only update if we received data from Firestore to avoid wiping local mocks
    if (clients.length > 0) {
      syncToLocalStorage(clients);
      callback(clients);
    }
  }, (error: any) => {
    // If Firestore fails, we still have our local storage callback from above
    if (error.message?.includes('index') || error.code === 'failed-precondition') {
      console.error('[Firestore] Index required for clients collection. Please check Firebase Console.', error);
    } else {
      console.warn('[Firestore] Subscription failed, using local storage:', error);
    }
  });
};

export const addClient = async (clientData: Omit<Client, 'id'>) => {
  const id = Math.random().toString(36).substr(2, 9);
  const newClient = { ...clientData, id };

  // Sync to local storage immediately for persistence across refreshes
  const current = getStoredClients();
  syncToLocalStorage([newClient, ...current]);

  try {
    const newClientRef = doc(collection(db, CLIENTS_COLLECTION));
    const clientWithTimestamp = {
      ...clientData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    await setDoc(newClientRef, clientWithTimestamp);
    return newClientRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, CLIENTS_COLLECTION);
  }
};

export const updateClient = async (clientId: string, data: Partial<Client>) => {
  // Sync to local storage immediately
  const current = getStoredClients();
  const updated = current.map(c => c.id === clientId ? { ...c, ...data } : c);
  syncToLocalStorage(updated);

  try {
    const clientRef = doc(db, CLIENTS_COLLECTION, clientId);
    await updateDoc(clientRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.warn('Firestore update failed, relying on local storage:', error);
  }
};

export const deleteClient = async (clientId: string) => {
  // Sync to local storage immediately
  const current = getStoredClients();
  const filtered = current.filter(c => c.id !== clientId);
  syncToLocalStorage(filtered);

  try {
    const clientRef = doc(db, CLIENTS_COLLECTION, clientId);
    await deleteDoc(clientRef);
  } catch (error) {
    console.warn('Firestore delete failed, relying on local storage:', error);
  }
};

export interface ContractRecord {
  startDate: string;
  endDate: string;
  duration: number;
  renewalDate: string;
}

export interface ClientMeta {
  displayName?: string;
  monthlyAmount?: number;
  tenure?: string;
  postsPerMonth?: number;
  reelsPerMonth?: number;
  shootsPerMonth?: number;
  clientName?: string;
  phone?: string;
  address?: string;
  website?: string;
  instagram?: string;
  clientType?: string;
  onboardingDate?: string;
  sector?: string;
  services?: string;
  company?: string;
  email?: string;
  status?: string;
  joinDate?: string;
  platforms?: string;
  hasHistoricalPayments?: boolean;
  businessName?: string;
  streetAddress?: string;
  city?: string;
  state?: string;
  pincode?: string;
  contractStartDate?: string;
  contractEndDate?: string;
  localTimestamp?: number;
  contractHistory?: ContractRecord[];
}

export const getClientMeta = async (clickupListId: string): Promise<ClientMeta | null> => {
  const localKey = `meta_${clickupListId}`;
  const stored = localStorage.getItem(localKey);
  const localMeta = stored ? JSON.parse(stored) as ClientMeta : null;

  try {
    let docRef = doc(db, 'clients_meta', clickupListId);
    let docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      docRef = doc(db, 'clients', clickupListId);
      docSnap = await getDoc(docRef);
    }

    if (docSnap.exists()) {
      const dbMeta = docSnap.data() as ClientMeta;
      const dbTimestamp = (dbMeta as any).updatedAt?.toMillis?.() || 0;

      // Only overwrite local storage if DB data is newer than our last successful local write
      if (!localMeta || !localMeta.localTimestamp || dbTimestamp > localMeta.localTimestamp) {
        localStorage.setItem(localKey, JSON.stringify(dbMeta));
        return dbMeta;
      }
      return localMeta;
    }
  } catch (error) {
    console.warn("[Firestore] Failed to get doc:", error);
  }

  return localMeta;
};

export const getAllClientMeta = async (): Promise<Record<string, ClientMeta>> => {
  const metaMap: Record<string, ClientMeta> = {};

  // 1. First, populate from Local Storage for all clients (fastest)
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('meta_')) {
        const clickupListId = key.replace('meta_', '');
        const stored = localStorage.getItem(key);
        if (stored) {
          metaMap[clickupListId] = JSON.parse(stored);
        }
      }
    }
  } catch (e) {
    console.warn("Failed to read all client meta from local storage:", e);
  }

  // 2. Fetch from BOTH Firestore collections and merge
  try {
    const [snap1, snap2] = await Promise.all([
      getDocs(collection(db, 'clients')),
      getDocs(collection(db, 'clients_meta'))
    ]);

    const mergeMeta = (id: string, dbMeta: ClientMeta) => {
      const dbTimestamp = (dbMeta as any).updatedAt?.toMillis?.() || 0;
      const localMeta = metaMap[id];

      // Only overwrite local with DB if DB is newer than our last local update
      if (!localMeta || !localMeta.localTimestamp || dbTimestamp > localMeta.localTimestamp) {
        metaMap[id] = { ...localMeta, ...dbMeta };
      }
    };

    snap1.forEach(doc => mergeMeta(doc.id, doc.data() as ClientMeta));
    snap2.forEach(doc => mergeMeta(doc.id, doc.data() as ClientMeta));

  } catch (error) {
    console.error("[Firestore] Failed to fetch all meta:", error);
  }

  return metaMap;
};

export const updateClientMeta = async (clickupListId: string, meta: ClientMeta): Promise<void> => {
  // 1. Always save to local storage first for guaranteed persistence
  const localKey = `meta_${clickupListId}`;
  const metaWithTimestamp = { ...meta, localTimestamp: Date.now() };
  localStorage.setItem(localKey, JSON.stringify(metaWithTimestamp));

  try {
    // 2. Sanitize and try saving to Firestore
    const sanitizedMeta = JSON.parse(JSON.stringify(meta, (key, value) => {
      if (value === undefined) return undefined;
      if (typeof value === 'number' && isNaN(value)) return 0;
      return value;
    }));

    const firestoreData = {
      ...sanitizedMeta,
      name: meta.clientName || 'Unnamed Client',
      company: meta.clientName || 'Unnamed Company',
      status: 'Active',
      monthlyAmount: meta.monthlyAmount || 0,
      updatedAt: serverTimestamp()
    };

    const docRef = doc(db, 'clients_meta', clickupListId);
    await setDoc(docRef, firestoreData, { merge: true });
    console.log(`[Firestore] Successfully saved metadata for ${clickupListId}`);
  } catch (error: any) {
    if (error.message?.includes('permissions')) {
      console.warn("[Firestore] Cloud sync failed due to permissions. Data is saved locally in this browser.");
    } else {
      console.error("[Firestore] Sync failed:", error);
    }
    // We throw to let the caller (e.g., Edit Modal) know to show an error state if they want
    throw error;
  }
};
