/// <reference types="vite/client" />
import { TaskStatus } from '../types';

// Map ClickUp granular statuses to our Dashboard UI
const CLICKUP_BASE_URL = '/clickup-api';

export function mapClickUpStatusToDashboardStatus(clickupStatus: string): TaskStatus {
    const status = clickupStatus.toLowerCase().trim();

    if (status.includes('planning')) return 'Planning';
    if (status.includes('planned')) return 'Planned';
    if (status.includes('progress') || status === 'wip' || status.includes('made')) return 'In Progress';
    if (status === 'review' || status === 'kpm review' || status.includes('pending kpm approval')) return 'Review';
    if (status.includes('changes')) return 'Changes';
    if (status.includes('approved') || status === 'ready for client') return 'Approved';
    if (status.includes('client review') || status.includes('sent to client') || status === 'client') return 'Client Review';
    if (status.includes('schedule')) return 'Scheduled';
    if (status.includes('publish')) return 'Published';
    if (status.includes('close')) return 'Closed';
    if (status.includes('complete') || status.includes('done')) return 'Completed';

    // Default fallback
    return 'Planning';
}

// Map ClickUp task data directly into our native Task architecture
export function parseClickUpTasks(tasks: any[]) {
    let published = 0;
    let scheduled = 0;
    let inProgress = 0;
    let review = 0;
    let pendingApproval = 0;

    const formattedTasks = tasks.map(task => {
        const dashboardStatus = mapClickUpStatusToDashboardStatus(task.status?.status || '');

        if (dashboardStatus === 'Published' || dashboardStatus === 'Closed') published++;
        else if (dashboardStatus === 'Scheduled') scheduled++;
        else if (dashboardStatus === 'In Progress' || dashboardStatus === 'Changes') inProgress++;
        else if (dashboardStatus === 'Review' || dashboardStatus === 'Client Review') review++;
        else if (dashboardStatus === 'Approved' || dashboardStatus === 'Completed') pendingApproval++;

        return {
            id: task.id,
            title: task.name,
            status: dashboardStatus,
            clickupStatus: task.status?.status,
            createdAt: new Date(parseInt(task.date_created)).toISOString(),
            completedAt: task.date_closed ? new Date(parseInt(task.date_closed)).toISOString() : undefined,
            clickupUrl: task.url,
            assignees: task.assignees?.map((a: any) => ({ username: a.username, profilePicture: a.profilePicture })) || [],
            dueDate: task.due_date ? new Date(parseInt(task.due_date)).toISOString() : undefined,
            priority: task.priority?.priority || undefined,
            tags: task.tags?.map((t: any) => t.name) || [],
            description: task.text_content || undefined,
        };
    });

    return { formattedTasks, stats: { published, scheduled, inProgress, review, pendingApproval } };
}

// Get API Key stored locally or in environment
export function getClickUpKey() {
    const key = localStorage.getItem('kpm_clickup_api_key') || (import.meta as any).env.VITE_CLICKUP_API_KEY;

    // Masked logging for debugging (only showing prefix and last 4)
    if (key) {
        const masked = key.length > 8 ? `${key.substring(0, 5)}...${key.substring(key.length - 4)}` : '***';
        const source = localStorage.getItem('kpm_clickup_api_key') ? 'localStorage' : 'environment';
        console.log(`[ClickUp Auth] Using key from ${source}: ${masked}`);
    } else {
        console.error("[ClickUp Auth] No API Key found in localStorage or environment!");
    }

    return key;
}

// Simple in-memory cache to prevent redundant fetching during navigation
const cache: Record<string, { data: any, timestamp: number }> = {};
const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes cache

export async function getClickUpList(listId: string, bypassCache: boolean = false) {
    const cacheKey = `list-${listId}`;
    if (!bypassCache && cache[cacheKey] && Date.now() - cache[cacheKey].timestamp < CACHE_DURATION_MS) {
        return cache[cacheKey].data;
    }

    const apiKey = getClickUpKey();
    if (!apiKey) throw new Error("ClickUp API Key not found. Please add it to your profile settings.");

    const response = await fetch(`${CLICKUP_BASE_URL}/list/${listId}`, {
        method: 'GET',
        headers: { Authorization: apiKey }
    });

    if (!response.ok) throw new Error(`ClickUp API Error: ${response.status}`);
    const data = await response.json();

    cache[cacheKey] = { data, timestamp: Date.now() };
    return data;
}

export async function fetchClickUpFolder(folderId: string, bypassCache: boolean = false) {
    const cacheKey = `folder-${folderId}`;
    if (!bypassCache && cache[cacheKey] && Date.now() - cache[cacheKey].timestamp < CACHE_DURATION_MS) {
        return cache[cacheKey].data;
    }

    const apiKey = getClickUpKey();
    if (!apiKey) throw new Error("ClickUp API Key not found.");

    const response = await fetch(`${CLICKUP_BASE_URL}/folder/${folderId}`, {
        method: 'GET',
        headers: { Authorization: apiKey }
    });

    if (!response.ok) throw new Error(`ClickUp API Error: ${response.status}`);
    const data = await response.json();

    cache[cacheKey] = { data, timestamp: Date.now() };
    return data;
}

export async function getClientTasks(listId: string, bypassCache: boolean = false) {
    const cacheKey = `tasks-${listId}`;
    if (!bypassCache && cache[cacheKey] && Date.now() - cache[cacheKey].timestamp < CACHE_DURATION_MS) {
        return cache[cacheKey].data;
    }

    const apiKey = getClickUpKey();
    if (!apiKey) throw new Error("ClickUp API Key not found.");

    let allTasks: any[] = [];
    let page = 0;
    let hasMore = true;

    while (hasMore) {
        const response = await fetch(`${CLICKUP_BASE_URL}/list/${listId}/task?page=${page}&limit=100&include_subtasks=true&include_closed=true`, {
            method: 'GET',
            headers: { Authorization: apiKey }
        });

        if (!response.ok) break;

        const data = await response.json();
        const tasks = data.tasks || [];
        allTasks = [...allTasks, ...tasks];

        if (tasks.length === 100) page++;
        else hasMore = false;
        if (page > 50) break;
    }

    const parsedData = parseClickUpTasks(allTasks);
    cache[cacheKey] = { data: parsedData, timestamp: Date.now() };
    return parsedData;
}

export async function getSpaceLists(spaceId: string, bypassCache: boolean = false) {
    const cacheKey = `space-lists-${spaceId}`;
    if (!bypassCache && cache[cacheKey] && Date.now() - cache[cacheKey].timestamp < CACHE_DURATION_MS) {
        return cache[cacheKey].data;
    }

    const apiKey = getClickUpKey();
    if (!apiKey) throw new Error("ClickUp API Key not found.");

    let allLists: any[] = [];

    // Folderless lists
    try {
        const listRes = await fetch(`${CLICKUP_BASE_URL}/space/${spaceId}/list`, { headers: { Authorization: apiKey } });
        if (listRes.ok) {
            const listData = await listRes.json();
            allLists = listData.lists || [];
        }
    } catch (e) { }

    // Folders
    try {
        const folderRes = await fetch(`${CLICKUP_BASE_URL}/space/${spaceId}/folder`, { headers: { Authorization: apiKey } });
        if (folderRes.ok) {
            const folderData = await folderRes.json();
            const folders = folderData.folders || [];

            const folderPromises = folders.map(async (folder: any) => {
                const res = await fetch(`${CLICKUP_BASE_URL}/folder/${folder.id}/list`, { headers: { Authorization: apiKey } });
                if (!res.ok) return [];
                const data = await res.json();
                return (data.lists || []).map((l: any) => ({ ...l, folderName: folder.name }));
            });

            const folderListsArrays = await Promise.all(folderPromises);
            folderListsArrays.forEach(arr => { allLists = [...allLists, ...arr]; });
        }
    } catch (e) { }

    cache[cacheKey] = { data: allLists, timestamp: Date.now() };
    return allLists;
}

export async function getSpaceTasks(spaceId: string, bypassCache: boolean = false) {
    const cacheKey = `space-tasks-${spaceId}`;
    if (!bypassCache && cache[cacheKey] && Date.now() - cache[cacheKey].timestamp < CACHE_DURATION_MS) {
        return cache[cacheKey].data;
    }

    const apiKey = getClickUpKey();
    if (!apiKey) throw new Error("ClickUp API Key not found.");

    let allTasks: any[] = [];
    let page = 0;
    let hasMore = true;

    while (hasMore) {
        const response = await fetch(`${CLICKUP_BASE_URL}/space/${spaceId}/task?page=${page}&limit=100&include_subtasks=true&include_closed=true`, {
            method: 'GET',
            headers: { Authorization: apiKey }
        });

        if (!response.ok) break;

        const data = await response.json();
        const tasks = data.tasks || [];
        allTasks = [...allTasks, ...tasks];

        if (tasks.length === 100) page++;
        else hasMore = false;
        if (page > 30) break;
    }

    cache[cacheKey] = { data: allTasks, timestamp: Date.now() };
    return allTasks;
}

export async function getUnifiedWorkspace(id: string, bypassCache: boolean = false) {
    try {
        const list = await getClickUpList(id, bypassCache);
        return { type: 'list', data: list };
    } catch (e) {
        try {
            const folder = await fetchClickUpFolder(id, bypassCache);
            return { type: 'folder', data: folder };
        } catch (err) {
            try {
                const apiKey = getClickUpKey();
                const res = await fetch(`${CLICKUP_BASE_URL}/space/${id}`, { headers: { Authorization: apiKey || '' } });
                if (res.ok) {
                    const space = await res.json();
                    return { type: 'space', data: space };
                }
                throw new Error("Not a Space");
            } catch (spaceErr) {
                throw new Error(`Workspace Not Found: ${id}`);
            }
        }
    }
}

export async function getUnifiedTasks(id: string, type: string, bypassCache: boolean = false) {
    if (type === 'list') return getClientTasks(id, bypassCache);

    const apiKey = getClickUpKey();
    let listIds: string[] = [];

    if (type === 'folder') {
        const listsRes = await fetch(`${CLICKUP_BASE_URL}/folder/${id}/list`, { headers: { Authorization: apiKey || '' } });
        if (listsRes.ok) {
            const listsData = await listsRes.json();
            listIds = (listsData.lists || []).map((l: any) => l.id);
        }
    } else if (type === 'space') {
        const [foldersRes, listsRes] = await Promise.all([
            fetch(`${CLICKUP_BASE_URL}/space/${id}/folder`, { headers: { Authorization: apiKey || '' } }),
            fetch(`${CLICKUP_BASE_URL}/space/${id}/list`, { headers: { Authorization: apiKey || '' } })
        ]);

        if (foldersRes.ok) {
            const foldersData = await foldersRes.json();
            const folderPromises = (foldersData.folders || []).map((f: any) =>
                fetch(`${CLICKUP_BASE_URL}/folder/${f.id}/list`, { headers: { Authorization: apiKey || '' } }).then(r => r.json())
            );
            const folderLists = await Promise.all(folderPromises);
            folderLists.forEach(fl => { listIds.push(...(fl.lists || []).map((l: any) => l.id)); });
        }
        if (listsRes.ok) {
            const listsData = await listsRes.json();
            listIds.push(...(listsData.lists || []).map((l: any) => l.id));
        }
    }

    if (listIds.length === 0) {
        if (type === 'list') return getClientTasks(id, bypassCache);
        throw new Error("No lists found");
    }

    const results = await Promise.all(listIds.map(listId => getClientTasks(listId, bypassCache)));
    const allFormattedTasks: any[] = [];
    const totalStats = { published: 0, scheduled: 0, inProgress: 0, review: 0, pendingApproval: 0 };

    results.forEach(res => {
        allFormattedTasks.push(...res.formattedTasks);
        totalStats.published += res.stats.published;
        totalStats.scheduled += res.stats.scheduled;
        totalStats.inProgress += res.stats.inProgress;
        totalStats.review += res.stats.review;
        totalStats.pendingApproval += res.stats.pendingApproval;
    });

    return { formattedTasks: allFormattedTasks, stats: totalStats };
}
