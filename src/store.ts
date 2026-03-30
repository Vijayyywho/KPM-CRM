import { Client, DashboardStats } from './types';
import { v4 as uuidv4 } from 'uuid';
import { addMonths, format, subDays, subMonths } from 'date-fns';

const now = new Date();

export const mockClients: Client[] = [
  {
    id: uuidv4(),
    name: 'Rahul Sharma',
    company: 'TechNova Solutions',
    email: 'rahul@technova.com',
    phone: '+91 9876543210',
    website: 'www.technova.com',
    instagram: '@technova_in',
    clientType: 'B2B Tech',
    status: 'Active',
    joinDate: format(subMonths(now, 2), 'yyyy-MM-dd'),
    onboardingDate: format(subMonths(now, 2), 'yyyy-MM-dd'),
    expiryDate: format(addMonths(now, 10), 'yyyy-MM-dd'),
    monthlyAmount: 45000,
    platforms: ['LinkedIn', 'Twitter'],
    address: {
      businessName: 'TechNova Solutions Pvt Ltd',
      streetAddress: '123 Tech Park, Sector 44',
      city: 'Gurugram',
      state: 'Haryana',
      pincode: '122003',
    },
    postsPerMonth: 12,
    reelsPerMonth: 4,
    shootsPerMonth: 1,
    historicalPayments: true,
    posts: [
      { id: uuidv4(), title: 'Product Launch Post', status: 'Completed', createdAt: format(subDays(now, 5), 'yyyy-MM-dd') },
      { id: uuidv4(), title: 'Team Culture Post', status: 'Planning', createdAt: format(now, 'yyyy-MM-dd') },
    ],
    reels: [
      { id: uuidv4(), title: 'Office Tour Reel', status: 'Completed', createdAt: format(subDays(now, 10), 'yyyy-MM-dd') },
    ],
    shoots: [
      { id: uuidv4(), title: 'Product Photography', date: format(addDays(now, 2), 'yyyy-MM-dd'), status: 'Planning' },
    ],
    addOns: [
      { id: uuidv4(), name: 'SEO Audit', price: 15000, date: format(subDays(now, 15), 'yyyy-MM-dd') },
    ]
  },
  {
    id: uuidv4(),
    name: 'Priya Patel',
    company: 'Bloom Boutique',
    email: 'priya@bloomboutique.in',
    phone: '+91 9123456789',
    website: 'www.bloomboutique.in',
    instagram: '@bloom_boutique',
    clientType: 'Retail/Fashion',
    status: 'Active',
    joinDate: format(subMonths(now, 6), 'yyyy-MM-dd'),
    onboardingDate: format(subMonths(now, 6), 'yyyy-MM-dd'),
    expiryDate: format(addMonths(now, 6), 'yyyy-MM-dd'),
    monthlyAmount: 25000,
    platforms: ['Instagram', 'Facebook'],
    address: {
      businessName: 'Bloom Boutique',
      streetAddress: '45 Fashion Street, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
    },
    postsPerMonth: 15,
    reelsPerMonth: 8,
    shootsPerMonth: 2,
    historicalPayments: true,
    posts: [
      { id: uuidv4(), title: 'Summer Collection Teaser', status: 'Completed', createdAt: format(subDays(now, 2), 'yyyy-MM-dd') },
      { id: uuidv4(), title: 'Customer Review', status: 'Completed', createdAt: format(subDays(now, 1), 'yyyy-MM-dd') },
      { id: uuidv4(), title: 'Styling Tips', status: 'Planning', createdAt: format(now, 'yyyy-MM-dd') },
    ],
    reels: [
      { id: uuidv4(), title: 'Behind the Scenes', status: 'Completed', createdAt: format(subDays(now, 3), 'yyyy-MM-dd') },
      { id: uuidv4(), title: 'New Arrivals Try-on', status: 'Planning', createdAt: format(now, 'yyyy-MM-dd') },
    ],
    shoots: [
      { id: uuidv4(), title: 'Summer Collection Shoot', date: format(subDays(now, 5), 'yyyy-MM-dd'), status: 'Completed' },
    ],
    addOns: []
  },
  {
    id: uuidv4(),
    name: 'Amit Kumar',
    company: 'FitLife Gym',
    email: 'info@fitlifegym.com',
    phone: '+91 9988776655',
    website: 'www.fitlifegym.com',
    instagram: '@fitlife_gym',
    clientType: 'Fitness',
    status: 'Expired',
    joinDate: format(subMonths(now, 14), 'yyyy-MM-dd'),
    onboardingDate: format(subMonths(now, 14), 'yyyy-MM-dd'),
    expiryDate: format(subMonths(now, 2), 'yyyy-MM-dd'),
    monthlyAmount: 30000,
    platforms: ['Instagram', 'Facebook', 'YouTube'],
    address: {
      businessName: 'FitLife Gym',
      streetAddress: '78 Fitness Avenue, Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560034',
    },
    postsPerMonth: 20,
    reelsPerMonth: 10,
    shootsPerMonth: 1,
    historicalPayments: true,
    posts: [],
    reels: [],
    shoots: [],
    addOns: [
      { id: uuidv4(), name: 'Website Redesign', price: 50000, date: format(subMonths(now, 10), 'yyyy-MM-dd') },
    ]
  }
];

// Helper function that was missing
function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export const mockStats: DashboardStats = {
  totalRevenue: 70000, // Active clients only
  activeClients: 2,
  avgRevenuePerClient: 35000,
  addOnsPurchased: 1,
  revenueGrowth: 12.5,
  clientsGrowth: 5.0,
};

export const monthlyRevenueData = [
  { name: 'Jan', revenue: 50000 },
  { name: 'Feb', revenue: 55000 },
  { name: 'Mar', revenue: 55000 },
  { name: 'Apr', revenue: 60000 },
  { name: 'May', revenue: 65000 },
  { name: 'Jun', revenue: 70000 },
];

export const addOnRevenueData = [
  { name: 'SEO', value: 30000 },
  { name: 'Web Dev', value: 50000 },
  { name: 'Ads Management', value: 20000 },
  { name: 'Branding', value: 15000 },
];

// Local Storage Helpers
export const getStoredClients = (): Client[] => {
  try {
    const stored = localStorage.getItem('kpm_clients');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to parse clients from local storage', e);
  }
  // Initialize with mock data if empty
  localStorage.setItem('kpm_clients', JSON.stringify(mockClients));
  return mockClients;
};

export const saveStoredClients = (clients: Client[]) => {
  localStorage.setItem('kpm_clients', JSON.stringify(clients));
};
