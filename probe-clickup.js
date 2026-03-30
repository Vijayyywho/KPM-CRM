import fs from "fs";

async function probe() {
    const key = "pk_67321364_XNNJTM28JHGWL9G4KCE7XJJ1ATC3NSHT";

    // Fetch Teams
    const teamsRes = await fetch('https://api.clickup.com/api/v2/team', { headers: { Authorization: key } });
    if (!teamsRes.ok) { console.error("Teams error", await teamsRes.text()); return; }
    const teamsData = await teamsRes.json();

    console.log("Found Teams:");
    for (const team of teamsData.teams) {
        console.log(`- ${team.name} (ID: ${team.id})`);

        // Fetch Spaces
        const spacesRes = await fetch(`https://api.clickup.com/api/v2/team/${team.id}/space`, { headers: { Authorization: key } });
        if (!spacesRes.ok) continue;
        const spacesData = await spacesRes.json();

        for (const space of spacesData.spaces) {
            console.log(`  > Space: ${space.name} (ID: ${space.id})`);
        }
    }
}
probe();
