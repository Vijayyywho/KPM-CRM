import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from './src/lib/firebase';

const wipeDeliverables = async () => {
    console.log('Starting deliverable wipe...');
    try {
        const clientsRef = collection(db, 'clients');
        const snapshot = await getDocs(clientsRef);

        let updatedCount = 0;

        for (const document of snapshot.docs) {
            const clientRef = doc(db, 'clients', document.id);
            await updateDoc(clientRef, {
                posts: [],
                reels: [],
                shoots: []
            });
            updatedCount++;
            console.log(`Wiped deliverables for client ${document.id}`);
        }

        console.log(`Successfully wiped deliverables for ${updatedCount} clients.`);
    } catch (error) {
        console.error('Error wiping deliverables:', error);
    }
};

wipeDeliverables();
