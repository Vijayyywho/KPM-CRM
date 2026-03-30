
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, getDoc } from "firebase/firestore";

const firebaseConfig = {
    "projectId": "ai-studio-applet-webapp-2d52d",
    "appId": "1:912643004452:web:5e2ef2c353e5bdc56660b1",
    "apiKey": "AIzaSyCPnwRvsEt3J2NAGGx8h4_PJ_kkG1pQR8s",
    "authDomain": "ai-studio-applet-webapp-2d52d.firebaseapp.com",
    "firestoreDatabaseId": "ai-studio-dfbb4885-3ec0-45d9-880b-91e5f6fa9463",
    "storageBucket": "ai-studio-applet-webapp-2d52d.firebasestorage.app",
    "messagingSenderId": "912643004452",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function check() {
    console.log("Checking Firestore 'clients' collection...");
    try {
        const querySnapshot = await getDocs(collection(db, 'clients'));
        console.log(`Found ${querySnapshot.size} clients.`);
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            console.log(`- ID: ${doc.id} | Name: ${data.clientName || data.name} | ListID in data: ${data.clickupListId}`);
        });
    } catch (e) {
        console.error("Error reading Firestore:", e.message);
    }
}

check();
