import {
    collection, getDocs, query, orderBy
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ActivityLog } from '../types';

export const getActivityLogs = async (): Promise<ActivityLog[]> => {
    try {
        const q = query(collection(db, 'activity_logs'), orderBy('date', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivityLog));
    } catch (error) {
        console.error("Error fetching activity logs:", error);
        return [];
    }
};
