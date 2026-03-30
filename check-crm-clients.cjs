const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');
const firebaseConfig = require('./firebase-applet-config.json');

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function checkCRM() {
    console.log("Checking Firestore 'clients_master' collection...");
    const snap = await getDocs(collection(db, 'clients_master'));
    console.log(`Found ${snap.docs.length} clients master docs.`);
    snap.forEach(doc => {
        console.log(`- ID: ${doc.id}, Company: ${doc.data().company}, ClickUpID: ${doc.data().clickupListId}`);
    });
    process.exit(0);
}

checkCRM();
