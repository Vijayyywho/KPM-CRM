import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import fs from "fs";

const config = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf-8"));
const app = initializeApp(config);
const db = getFirestore(app);

async function wipe() {
    console.log("Starting full Firestore wipe...");
    try {
        const snap = await getDocs(collection(db, "clients"));
        let count = 0;
        for (const d of snap.docs) {
            await deleteDoc(doc(db, "clients", d.id));
            count++;
            console.log(`Deleted client: ${d.id}`);
        }
        console.log(`\nSuccess! Wiped ${count} clients. Database is now a blank slate ready for ClickUp natively!`);
        process.exit(0);
    } catch (e) {
        console.error("Failed to wipe:", e);
        process.exit(1);
    }
}
wipe();
