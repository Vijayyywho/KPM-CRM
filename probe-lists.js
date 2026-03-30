
async function probe() {
    const key = "pk_67321364_XNNJTM28JHGWL9G4KCE7XJJ1ATC3NSHT";
    const spaces = ["90020303039", "90020521958", "90162450731"];

    for (const spaceId of spaces) {
        console.log(`Checking Space: ${spaceId}`);

        // 1. Folderless lists
        const listRes = await fetch(`https://api.clickup.com/api/v2/space/${spaceId}/list`, { headers: { Authorization: key } });
        if (listRes.ok) {
            const listData = await listRes.json();
            for (const list of listData.lists || []) {
                console.log(`  - List: ${list.name} (ID: ${list.id})`);
            }
        }

        // 2. Folders
        const folderRes = await fetch(`https://api.clickup.com/api/v2/space/${spaceId}/folder`, { headers: { Authorization: key } });
        if (folderRes.ok) {
            const folderData = await folderRes.json();
            for (const folder of folderData.folders || []) {
                console.log(`  > Folder: ${folder.name} (ID: ${folder.id})`);
                const folderListRes = await fetch(`https://api.clickup.com/api/v2/folder/${folder.id}/list`, { headers: { Authorization: key } });
                if (folderListRes.ok) {
                    const folderListData = await folderListRes.json();
                    for (const list of folderListData.lists || []) {
                        console.log(`    - List: ${list.name} (ID: ${list.id})`);
                    }
                }
            }
        }
    }
}
probe();
