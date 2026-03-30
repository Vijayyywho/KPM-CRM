import { Client, Platform } from '../types';

/**
 * Exports an array of Client objects to a CSV string.
 */
export const exportClientsToCSV = (clients: Client[]): string => {
    const headers = [
        'Name',
        'Company',
        'Email',
        'Phone',
        'Website',
        'Instagram',
        'Client Type',
        'Status',
        'Join Date',
        'Onboarding Date',
        'Expiry Date',
        'Monthly Amount',
        'Platforms',
        'Posts Per Month',
        'Reels Per Month',
        'Shoots Per Month',
        'Business Name',
        'Street Address',
        'City',
        'State',
        'Pincode'
    ];

    const rows = clients.map(client => [
        `"${client.name.replace(/"/g, '""')}"`,
        `"${client.company.replace(/"/g, '""')}"`,
        `"${client.email.replace(/"/g, '""')}"`,
        `"${client.phone.replace(/"/g, '""')}"`,
        `"${client.website.replace(/"/g, '""')}"`,
        `"${client.instagram.replace(/"/g, '""')}"`,
        `"${client.clientType.replace(/"/g, '""')}"`,
        client.status,
        client.joinDate,
        client.onboardingDate,
        client.expiryDate,
        client.monthlyAmount,
        `"${client.platforms.join(', ')}"`,
        client.postsPerMonth,
        client.reelsPerMonth,
        client.shootsPerMonth,
        `"${(client.address?.businessName || '').replace(/"/g, '""')}"`,
        `"${(client.address?.streetAddress || '').replace(/"/g, '""')}"`,
        `"${(client.address?.city || '').replace(/"/g, '""')}"`,
        `"${(client.address?.state || '').replace(/"/g, '""')}"`,
        `"${(client.address?.pincode || '').replace(/"/g, '""')}"`
    ].join(','));

    return [headers.join(','), ...rows].join('\n');
};

/**
 * Parses a CSV string into an array of partial Client objects (Omit<Client, 'id'>).
 */
export const parseCSVToClients = (csvString: string): Omit<Client, 'id' | 'posts' | 'reels' | 'shoots' | 'addOns'>[] => {
    const lines = csvString.trim().split('\n');
    if (lines.length < 2) return [];

    // Remove headers
    const dataLines = lines.slice(1);

    return dataLines.map(line => {
        // Simple CSV parser that handles quoted strings
        const values: string[] = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"' && line[i + 1] === '"') {
                current += '"';
                i++;
            } else if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                values.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        values.push(current);

        // Helper to get value by index or default
        const getValue = (idx: number) => values[idx]?.trim() || '';

        // Map to Client structure
        return {
            name: getValue(0),
            company: getValue(1),
            email: getValue(2),
            phone: getValue(3),
            website: getValue(4),
            instagram: getValue(5),
            clientType: getValue(6),
            status: (getValue(7) as any) || 'Active',
            joinDate: getValue(8),
            onboardingDate: getValue(9),
            expiryDate: getValue(10),
            monthlyAmount: Number(getValue(11)) || 0,
            platforms: (getValue(12).split(',').map(p => p.trim()).filter(p => p) as Platform[]),
            postsPerMonth: Number(getValue(13)) || 0,
            reelsPerMonth: Number(getValue(14)) || 0,
            shootsPerMonth: Number(getValue(15)) || 0,
            address: {
                businessName: getValue(16) || getValue(1), // Fallback to company
                streetAddress: getValue(17),
                city: getValue(18),
                state: getValue(19),
                pincode: getValue(20)
            },
            historicalPayments: true
        };
    });
};
