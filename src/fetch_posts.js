import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import fs from "fs";

const config = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf-8"));

const app = initializeApp(config);
const db = getFirestore(app);

async function fetchPosts() {
    try {
        const querySnapshot = await getDocs(collection(db, "clients"));
        const results = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            results.push({
                company: data.company,
                postsPerMonth: data.postsPerMonth,
                actualPosts: data.posts ? data.posts.length : 0
            });
        });
        console.log(JSON.stringify(results, null, 2));
        process.exit(0);
    } catch (error) {
        console.error("Error fetching documents: ", error);
        process.exit(1);
    }
}

fetchPosts();
