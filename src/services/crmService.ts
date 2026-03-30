import {
    collection, addDoc, setDoc, getDocs, getDoc, doc, updateDoc, deleteDoc, query, where, orderBy, serverTimestamp,
    Query, DocumentData, QuerySnapshot
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ClientMaster, ServiceRecord, PaymentRecord, QuotationRecord, ContractDocument, WeeklyContentTracker, InvoiceRecord, AgencySettings } from '../types';
import { getClientTasks } from './clickupService';
import { getClientMeta } from './clientService';
import { addDays, parseISO } from 'date-fns';

/**
 * Helper to fetch documents with a fallback to unordered fetch if the ordered query fails
 * (usually due to a missing composite index).
 */
async function safeGetDocs(
    colName: string,
    orderedQuery: Query<DocumentData>,
    unorderedQuery: Query<DocumentData>,
    sortField: string = 'createdAt'
): Promise<QuerySnapshot<DocumentData>> {
    try {
        return await getDocs(orderedQuery);
    } catch (err: any) {
        // If it's a 400/index error, fallback to unordered and sort client-side
        if (err.message?.includes('index') || err.code === 'failed-precondition' || String(err).includes('400')) {
            console.warn(`Firestore index missing for ${colName}.${sortField}. Falling back to client-side sort.`);
            const snap = await getDocs(unorderedQuery);

            // We manually override the docs array with a sorted version for the consumer
            // Note: This is a bit of a hack since QuerySnapshot is read-only in typical usage,
            // but we can return the snapshot and let the caller handle it, or sort the mapped results.
            // Better: Return the snapshot and a flag, or just handle sorting in the caller.
            return snap;
        }
        throw err;
    }
}

const clientSideSort = (a: any, b: any, field: string = 'createdAt') => {
    const dateA = a[field] ? new Date(a[field]).getTime() : 0;
    const dateB = b[field] ? new Date(b[field]).getTime() : 0;
    return dateB - dateA; // Descending
};

// Clients Master
export const getClientMasters = async (ordered = true): Promise<ClientMaster[]> => {
    const colRef = collection(db, 'clients_master');
    const qOrdered = query(colRef, orderBy('createdAt', 'desc'));

    try {
        const snap = ordered ? await getDocs(qOrdered) : await getDocs(colRef);
        return snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as ClientMaster));
    } catch (err: any) {
        console.warn("Falling back to unordered client fetch:", err.message);
        const snap = await getDocs(colRef);
        return snap.docs
            .map(doc => ({ id: doc.id, ...(doc.data() as any) } as ClientMaster))
            .sort((a, b) => clientSideSort(a, b));
    }
};

export const getClientMasterById = async (id: string): Promise<ClientMaster | null> => {
    const docSnap = await getDoc(doc(db, 'clients_master', id));
    if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() } as ClientMaster;
    return null;
};

export const createClientMaster = async (data: Partial<ClientMaster>): Promise<string> => {
    const newRef = await addDoc(collection(db, 'clients_master'), {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    });
    return newRef.id;
};

export const updateClientMaster = async (id: string, data: Partial<ClientMaster>) => {
    const docRef = doc(db, 'clients_master', id);
    await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
};

export const deleteClientMaster = async (id: string) => {
    await deleteDoc(doc(db, 'clients_master', id));
};

// Services
export const getServicesByClient = async (clientId: string): Promise<ServiceRecord[]> => {
    // We fetch all and filter client-side to be 100% sure we don't miss anything due to type mismatches or hidden spaces
    const q = query(collection(db, 'services'));
    const snap = await getDocs(q);
    const services = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ServiceRecord));

    const filtered = services.filter(s => {
        const docClientId = String(s.clientId || '').trim();
        const targetId = String(clientId || '').trim();
        return docClientId === targetId;
    });

    console.log(`FETCH_DEBUG: Total services in DB: ${services.length}. Found ${filtered.length} for client ${clientId}`);
    return filtered;
};

export const getAllServices = async (ordered = true): Promise<ServiceRecord[]> => {
    const colRef = collection(db, 'services');
    const qOrdered = query(colRef, orderBy('createdAt', 'desc'));

    try {
        const snap = ordered ? await getDocs(qOrdered) : await getDocs(colRef);
        return snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as ServiceRecord));
    } catch (err: any) {
        const snap = await getDocs(colRef);
        return snap.docs
            .map(doc => ({ id: doc.id, ...(doc.data() as any) } as ServiceRecord))
            .sort((a, b) => clientSideSort(a, b));
    }
};

export const createService = async (data: Partial<ServiceRecord>) => {
    if (!data.clientId) throw new Error("Missing clientId: Cannot link service to a client.");
    if (!data.serviceName) throw new Error("Missing serviceName: Project name is required.");

    try {
        const finalDoc = {
            ...data,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        console.log("FIRESTORE_WRITE: Adding to 'services' collection:", finalDoc);
        const newRef = await addDoc(collection(db, 'services'), finalDoc);
        console.log("FIRESTORE_WRITE_SUCCESS: ID =", newRef.id);
        return newRef.id;
    } catch (err: any) {
        console.error("Firestore Error in createService:", err);
        throw err;
    }
};

export const updateService = async (id: string, data: Partial<ServiceRecord>) => {
    const docRef = doc(db, 'services', id);
    await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
};

export const deleteService = async (id: string) => {
    const docRef = doc(db, 'services', id);
    await deleteDoc(docRef);
};

// Payments
export const getPaymentsByClient = async (clientId: string): Promise<PaymentRecord[]> => {
    const q = query(collection(db, 'payments'));
    const snap = await getDocs(q);
    return snap.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as PaymentRecord))
        .filter(p => !p.recordType || p.recordType === 'payment')
        .filter(p => String(p.clientId || '').trim() === String(clientId || '').trim());
};

export const getAllPayments = async (ordered = true): Promise<PaymentRecord[]> => {
    const colRef = collection(db, 'payments');
    const qOrdered = query(colRef, orderBy('createdAt', 'desc'));

    try {
        const snap = ordered ? await getDocs(qOrdered) : await getDocs(colRef);
        return snap.docs
            .map(doc => ({ id: doc.id, ...(doc.data() as any) } as PaymentRecord))
            .filter(p => !p.recordType || p.recordType === 'payment')
            .sort((a, b) => (ordered && snap.metadata.fromCache ? clientSideSort(a, b) : 0)); // Sort if we fell back or used cache
    } catch (err: any) {
        const snap = await getDocs(colRef);
        return snap.docs
            .map(doc => ({ id: doc.id, ...(doc.data() as any) } as PaymentRecord))
            .filter(p => !p.recordType || p.recordType === 'payment')
            .sort((a, b) => clientSideSort(a, b));
    }
};

export const createPayment = async (data: Partial<PaymentRecord>) => {
    const newRef = await addDoc(collection(db, 'payments'), {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    });
    return newRef.id;
};

export const updatePayment = async (id: string, data: Partial<PaymentRecord>) => {
    const docRef = doc(db, 'payments', id);
    await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
};

export const deletePayment = async (id: string) => {
    await deleteDoc(doc(db, 'payments', id));
};

// Quotations
export const createQuotation = async (data: Partial<QuotationRecord>) => {
    const newRef = await addDoc(collection(db, 'quotations'), {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    });
    return newRef.id;
};

export const updateQuotation = async (id: string, data: Partial<QuotationRecord>) => {
    const docRef = doc(db, 'quotations', id);
    await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
};

export const deleteQuotation = async (id: string) => {
    await deleteDoc(doc(db, 'quotations', id));
};

export const getQuotationsByClient = async (clientId: string): Promise<QuotationRecord[]> => {
    const q = query(collection(db, 'quotations'));
    const snap = await getDocs(q);
    const quotations = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as QuotationRecord));
    return quotations.filter(q => String(q.clientId || '').trim() === String(clientId || '').trim());
};

export const getAllQuotations = async (ordered = true): Promise<QuotationRecord[]> => {
    const colRef = collection(db, 'quotations');
    const qOrdered = query(colRef, orderBy('createdAt', 'desc'));

    try {
        const snap = ordered ? await getDocs(qOrdered) : await getDocs(colRef);
        return snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as QuotationRecord));
    } catch (err: any) {
        const snap = await getDocs(colRef);
        return snap.docs
            .map(doc => ({ id: doc.id, ...(doc.data() as any) } as QuotationRecord))
            .sort((a, b) => clientSideSort(a, b));
    }
};

export const convertQuotationToService = async (quotation: QuotationRecord) => {
    const serviceData: Partial<ServiceRecord> = {
        clientId: quotation.clientId,
        serviceName: quotation.services[0]?.title || `Service ${quotation.quotationNumber}`,
        amount: quotation.totalAmount,
        billingCycle: 'Monthly',
        status: 'Active',
        startDate: new Date().toISOString(),
        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
        clickupListId: '',
        notes: `Converted from Quotation ${quotation.quotationNumber}.`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'services'), serviceData);
    return { ...serviceData, id: docRef.id };
};

export const convertQuotationToContract = async (quotation: QuotationRecord) => {
    if (!quotation.clientId) throw new Error("Cannot convert quotation: Missing clientId.");

    const contractData: Partial<ContractDocument> = {
        clientId: quotation.clientId,
        startDate: new Date().toISOString(),
        endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
        contractValue: quotation.totalAmount || 0,
        status: 'Active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    console.log("FIRESTORE_WRITE: Attempting to create contract in 'contracts' collection:", contractData);

    try {
        const docRef = await addDoc(collection(db, 'contracts'), contractData);
        console.log("FIRESTORE_WRITE_SUCCESS: Contract created with ID:", docRef.id);
        return { ...contractData, id: docRef.id };
    } catch (err: any) {
        console.error("FIRESTORE_WRITE_ERROR: Failed to create contract:", err);
        throw err;
    }
};

// ==========================================
// AGENCY SETTINGS
// ==========================================

export const getAgencySettings = async (): Promise<AgencySettings | null> => {
    const docSnap = await getDoc(doc(db, 'settings', 'agency'));
    if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() } as AgencySettings;
    return null;
};

export const updateAgencySettings = async (data: AgencySettings) => {
    const docRef = doc(db, 'settings', 'agency');
    await setDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
};

// Contracts
export const getContractsByClient = async (clientId: string): Promise<ContractDocument[]> => {
    const q = query(collection(db, 'contracts'));
    const snap = await getDocs(q);
    const contracts = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ContractDocument));
    return contracts.filter(c => String(c.clientId || '').trim() === String(clientId || '').trim());
};

export const getAllContracts = async (ordered = true): Promise<ContractDocument[]> => {
    const colRef = collection(db, 'contracts');
    const qOrdered = query(colRef, orderBy('createdAt', 'desc'));

    try {
        const snap = ordered ? await getDocs(qOrdered) : await getDocs(colRef);
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ContractDocument));
    } catch (err: any) {
        const snap = await getDocs(colRef);
        return snap.docs
            .map(doc => ({ id: doc.id, ...doc.data() } as ContractDocument))
            .sort((a, b) => clientSideSort(a, b));
    }
};

export const createContract = async (data: Partial<ContractDocument>) => {
    const newRef = await addDoc(collection(db, 'contracts'), {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    });
    return newRef.id;
};

export const updateContract = async (id: string, data: Partial<ContractDocument>) => {
    const docRef = doc(db, 'contracts', id);
    await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
};

export const deleteContract = async (id: string) => {
    const docRef = doc(db, 'contracts', id);
    await deleteDoc(docRef);
};

// ==========================================
// WEEKLY TRACKING
// ==========================================

export const getWeeklyTrackers = async (ordered = true): Promise<WeeklyContentTracker[]> => {
    const colRef = collection(db, 'weekly_trackers');
    const qOrdered = query(colRef, orderBy('weekStartDate', 'desc'));

    try {
        const snap = ordered ? await getDocs(qOrdered) : await getDocs(colRef);
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WeeklyContentTracker));
    } catch (err: any) {
        const snap = await getDocs(colRef);
        return snap.docs
            .map(doc => ({ id: doc.id, ...doc.data() } as WeeklyContentTracker))
            .sort((a, b) => clientSideSort(a, b, 'weekStartDate'));
    }
};

export const addWeeklyTracker = async (data: WeeklyContentTracker) => {
    const { id, ...rest } = data;
    await addDoc(collection(db, 'weekly_trackers'), {
        ...rest,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    });
};

export const updateWeeklyTracker = async (id: string, data: Partial<WeeklyContentTracker>) => {
    const docRef = doc(db, 'weekly_trackers', id);
    await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
};

export const syncWeeklyProductionRecords = async () => {
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - (currentWeekStart.getDay() || 7) + 1); // Monday
    const weekStr = currentWeekStart.toISOString().split('T')[0];
    const weekEndStr = new Date(new Date(weekStr).getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [clients, trackers] = await Promise.all([
        getClientMasters(),
        getWeeklyTrackers()
    ]);

    const activeClients = clients.filter(c => c.status === 'Active');
    const existingClientIds = trackers.filter(t => t.weekStartDate === weekStr).map(t => t.clientId);

    for (const client of activeClients) {
        if (!existingClientIds.includes(client.id)) {
            const meta = await getClientMeta(client.clickupListId || client.id);
            const mPosts = meta?.postsPerMonth || 0;
            const mReels = meta?.reelsPerMonth || 0;
            const wPosts = Math.ceil(mPosts / 4);
            const wReels = Math.ceil(mReels / 4);

            const newTracker: Omit<WeeklyContentTracker, 'id'> = {
                clientId: client.id,
                clientName: client.company,
                weekStartDate: weekStr,
                weekEndDate: weekEndStr,
                monthlyPosts: mPosts,
                monthlyReels: mReels,
                weeklyPosts: wPosts,
                weeklyReels: wReels,
                carryForwardPosts: 0,
                carryForwardReels: 0,
                plannedPosts: wPosts,
                plannedReels: wReels,
                sentPosts: 0,
                sentReels: 0,
                approvedPosts: 0,
                approvedReels: 0,
                publishedPosts: 0,
                publishedReels: 0,
                pendingPosts: wPosts,
                pendingReels: wReels,
                status: 'Planned',
                paymentStatus: 'Pending',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            await addDoc(collection(db, 'weekly_trackers'), newTracker);
        }
    }
};

export const syncClickUpToWeeklyTracker = async (trackerId: string) => {
    const docRef = doc(db, 'weekly_trackers', trackerId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error("Tracker not found");

    const tracker = { id: docSnap.id, ...docSnap.data() } as WeeklyContentTracker;
    const client = await getClientMasterById(tracker.clientId);
    const listId = client?.clickupListId;

    if (!listId) throw new Error("ClickUp List ID not found for this client");

    const { formattedTasks } = await getClientTasks(listId, true); // Bypass cache

    const weekStart = new Date(tracker.weekStartDate);
    const weekEnd = new Date(tracker.weekEndDate);
    weekEnd.setHours(23, 59, 59, 999);

    const weekTasks = formattedTasks.filter(task => {
        if (!task.dueDate) return false;
        const due = new Date(task.dueDate);
        return due >= weekStart && due <= weekEnd;
    });

    let sentP = 0, sentR = 0;
    let appP = 0, appR = 0;
    let pubP = 0, pubR = 0;

    weekTasks.forEach(task => {
        const title = task.title.toLowerCase();
        const isReel = title.includes('reel') || task.tags?.some((t: string) => t.toLowerCase().includes('reel'));
        const isShoot = title.includes('shoot');

        if (isShoot) return;

        const status = task.status; // Dashboard status from clickupService mapping

        if (['Review', 'Client Review', 'Approved', 'Scheduled', 'Completed', 'Published', 'Closed'].includes(status)) {
            if (isReel) sentR++; else sentP++;
        }
        if (['Approved', 'Scheduled', 'Completed', 'Published', 'Closed'].includes(status)) {
            if (isReel) appR++; else appP++;
        }
        if (['Published', 'Closed'].includes(status)) {
            if (isReel) pubR++; else pubP++;
        }
    });

    const pendingP = Math.max(0, tracker.plannedPosts - sentP);
    const pendingR = Math.max(0, tracker.plannedReels - sentR);
    const overallStatus = (pendingP === 0 && pendingR === 0) ? 'Completed' : 'In Progress';

    await updateDoc(docRef, {
        sentPosts: sentP, sentReels: sentR,
        approvedPosts: appP, approvedReels: appR,
        publishedPosts: pubP, publishedReels: pubR,
        pendingPosts: pendingP, pendingReels: pendingR,
        status: overallStatus,
        updatedAt: new Date().toISOString()
    });
};

// ==========================================
// INVOICES
// ==========================================

export const getInvoices = async (ordered = true): Promise<InvoiceRecord[]> => {
    const colRef = collection(db, 'payments');
    const qBase = query(colRef, where('recordType', '==', 'invoice'));
    const qOrdered = query(qBase, orderBy('createdAt', 'desc'));

    try {
        const snap = ordered ? await getDocs(qOrdered) : await getDocs(qBase);
        return snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as InvoiceRecord));
    } catch (err: any) {
        // Fallback for composite index (recordType + createdAt)
        const snap = await getDocs(qBase);
        return snap.docs
            .map(doc => ({ id: doc.id, ...(doc.data() as any) } as InvoiceRecord))
            .sort((a, b) => clientSideSort(a, b));
    }
};

export const createInvoice = async (data: Partial<InvoiceRecord>) => {
    console.log("FIRESTORE_WRITE: Adding invoice to 'payments' collection:", data);
    const newRef = await addDoc(collection(db, 'payments'), {
        ...data,
        recordType: 'invoice',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    });
    console.log("FIRESTORE_WRITE_SUCCESS: ID =", newRef.id);
    return newRef.id;
};

export const updateInvoice = async (id: string, data: Partial<InvoiceRecord>) => {
    const docRef = doc(db, 'payments', id);
    await updateDoc(docRef, {
        ...data,
        updatedAt: new Date().toISOString()
    });
};

export const deleteInvoice = async (id: string) => {
    await deleteDoc(doc(db, 'payments', id));
};
