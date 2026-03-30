import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import fs from "fs";

const config = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf-8"));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

async function check() {
    console.log("Checking Aarambh Resort in Firestore...");
    try {
        const snap = await getDocs(collection(db, "clients_master"));
        const aarambh = snap.docs.find(d => d.data().company?.toLowerCase().includes("arambh") || d.data().name?.toLowerCase().includes("arambh"));

        if (aarambh) {
            console.log(`Found Client: ${aarambh.data().company} (ID: ${aarambh.id})`);
            console.log(`ClickUp List ID: ${aarambh.data().clickupListId}`);

            // Also check services for this client
            const servicesSnap = await getDocs(query(collection(db, "services"), where("clientId", "==", aarambh.id)));
            console.log("\nServices linked to this client:");
            servicesSnap.forEach(s => {
                console.log(`- Service: ${s.data().serviceName} (ClickUp ID: ${s.data().clickupListId})`);
            });
        } else {
            console.log("No client found with name matching 'Aarambh'.");
            console.log("All clients in master:");
            snap.docs.forEach(d => console.log(`- ${d.data().company}`));
        }
        process.exit(0);
    } catch (e) {
        console.error("Failed to check:", e);
        process.exit(1);
    }
}
check();
