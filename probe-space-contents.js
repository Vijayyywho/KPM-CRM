import fs from "fs";

async function probe() {
    const key = "pk_67321364_XNNJTM28JHGWL9G4KCE7XJJ1ATC3NSHT";
    const spaceId = "90020303039";

    // 1. Fetch Folderless Lists
    const spaceListsRes = await fetch(`https://api.clickup.com/api/v2/space/${spaceId}/list`, { headers: { Authorization: key } });
    const spaceListsData = await spaceListsRes.json();
    console.log("Folderless Lists:", spaceListsData.lists?.map((l) => l.name) || spaceListsData);

    // 2. Fetch Folders
    const foldersRes = await fetch(`https://api.clickup.com/api/v2/space/${spaceId}/folder`, { headers: { Authorization: key } });
    const foldersData = await foldersRes.json();
    console.log("\nFolders found:", foldersData.folders?.length);

    for (const folder of foldersData.folders || []) {
        console.log(`\nFolder: ${folder.name} (ID: ${folder.id})`);
        // Fetch lists in folder
        const listsRes = await fetch(`https://api.clickup.com/api/v2/folder/${folder.id}/list`, { headers: { Authorization: key } });
        const listsData = await listsRes.json();
        for (const list of listsData.lists || []) {
            console.log(`  > List: ${list.name} (ID: ${list.id})`);
        }
    }
}
probe();
