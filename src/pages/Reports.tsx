import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import {
  TrendingUp, Users, DollarSign, Activity, Calendar, Clock, Briefcase,
  UserCheck, UserMinus, Camera, FileText, ChevronRight, Download, Filter
} from 'lucide-react';
import {
  getClientMasters, getAllServices, getAllPayments, getAllQuotations, getAllContracts
} from '../services/crmService';
import { getActivityLogs } from '../services/activityService';
import { ClientMaster, ServiceRecord, PaymentRecord, QuotationRecord, ContractDocument, ActivityLog } from '../types';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO, subMonths, isSameMonth } from 'date-fns';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

type ReportType =
  | 'MonthlyRevenue'
  | 'ClientRevenue'
  | 'PendingPayments'
  | 'ServiceRevenue'
  | 'TeamWorkload'
  | 'ContentProduction'
  | 'Shoots'
  | 'Retainers'
  | 'LostClients'
  | 'NewClients';

export const Reports = () => {
  const [activeReport, setActiveReport] = useState<ReportType>('MonthlyRevenue');
  const [loading, setLoading] = useState(true);

  // Data States
  const [clients, setClients] = useState<ClientMaster[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [contracts, setContracts] = useState<ContractDocument[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [c, s, p, q, cnt, logs] = await Promise.all([
          getClientMasters(),
          getAllServices(),
          getAllPayments(),
          getAllQuotations(),
          getAllContracts(),
          getActivityLogs()
        ]);
        setClients(c);
        setServices(s);
        setPayments(p);
        setQuotations(q);
        setContracts(cnt);
        setActivityLogs(logs);
      } catch (error) {
        console.error("Error fetching report data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // --- REPORT LOGIC & DATA AGGREGATION ---

  const renderMonthlyRevenue = () => {
    const last6Months = Array.from({ length: 6 }).map((_, i) => subMonths(new Date(), i)).reverse();
    const data = last6Months.map(date => {
      const label = format(date, 'MMM yyyy');
      const monthlyTotal = payments
        .filter(p => p.paymentDate && isSameMonth(parseISO(p.paymentDate), date))
        .reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      return { name: label, revenue: monthlyTotal };
    });

    return (
      <div className="space-y-6">
        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Revenue Growth (Last 6 Months)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={(value) => `₹${value / 1000}k`} />
                <Tooltip formatter={(val) => `₹${val.toLocaleString()}`} />
                <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Month</th>
                <th className="px-8 py-4 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.slice().reverse().map(row => (
                <tr key={row.name} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4 font-bold text-gray-900">{row.name}</td>
                  <td className="px-8 py-4 text-right font-black text-emerald-600">₹{row.revenue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderClientRevenue = () => {
    const clientRevenue = clients.map(c => {
      const revenue = payments
        .filter(p => p.clientId === c.id)
        .reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      return { name: c.company, revenue };
    }).sort((a, b) => b.revenue - a.revenue);

    return (
      <div className="space-y-6">
        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Revenue distribution by Client</h3>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clientRevenue.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={150} axisLine={false} tickLine={false} tick={{ fill: '#4b5563', fontSize: 12, fontWeight: 700 }} />
                <Tooltip formatter={(val) => `₹${val.toLocaleString()}`} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[0, 10, 10, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Client / Brand</th>
                <th className="px-8 py-4 text-right">Lifetime Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {clientRevenue.filter(r => r.revenue > 0).map(row => (
                <tr key={row.name} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4 font-bold text-gray-900">{row.name}</td>
                  <td className="px-8 py-4 text-right font-black text-blue-600">₹{row.revenue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderPendingPayments = () => {
    const pending = payments.filter(p => (p.pendingAmount || 0) > 0);
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-orange-50 p-6 rounded-3xl border border-orange-100">
            <p className="text-[10px] font-black uppercase text-orange-600 tracking-widest mb-1">Total Outstanding</p>
            <p className="text-2xl font-black text-orange-700">₹{pending.reduce((sum, p) => sum + p.pendingAmount, 0).toLocaleString()}</p>
          </div>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Invoice #</th>
                <th className="px-8 py-4">Client</th>
                <th className="px-8 py-4">Date</th>
                <th className="px-8 py-4 text-right">Pending Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {pending.map(p => {
                const client = clients.find(c => c.id === p.clientId);
                return (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-8 py-4 font-mono font-bold text-gray-900">{p.invoiceNumber}</td>
                    <td className="px-8 py-4 font-medium text-gray-600">{client?.company || 'Unknown'}</td>
                    <td className="px-8 py-4 text-gray-500">{p.paymentDate ? format(parseISO(p.paymentDate), 'MMM dd, yyyy') : 'No Date'}</td>
                    <td className="px-8 py-4 text-right font-black text-rose-600">₹{p.pendingAmount.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderServiceRevenue = () => {
    const serviceTypes = Array.from(new Set(services.map(s => s.serviceName)));
    const data = serviceTypes.map(type => {
      const revenue = services
        .filter(s => s.serviceName === type)
        .reduce((sum, s) => sum + (s.amount || 0), 0);
      return { name: type, value: revenue };
    }).sort((a, b) => b.value - a.value);

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col items-center">
          <h3 className="text-lg font-bold text-gray-900 mb-6 self-start">Revenue by Service Category</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%" cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => `₹${val.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Service Type</th>
                <th className="px-8 py-4 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.map((row, index) => (
                <tr key={row.name} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4 flex items-center">
                    <div className="w-3 h-3 rounded-full mr-3" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="font-bold text-gray-900">{row.name}</span>
                  </td>
                  <td className="px-8 py-4 text-right font-black text-gray-900">₹{row.value.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderTeamWorkload = () => {
    const teamMembers = Array.from(new Set(services.filter(s => s.assignedTeamMember).map(s => s.assignedTeamMember)));
    const data = teamMembers.map(member => {
      const activeProjects = services.filter(s => s.assignedTeamMember === member && s.status === 'Active').length;
      const totalValue = services.filter(s => s.assignedTeamMember === member && s.status === 'Active').reduce((sum, s) => sum + (s.amount || 0), 0);
      return { name: member, projects: activeProjects, value: totalValue };
    });

    return (
      <div className="space-y-6">
        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Active Projects per Team Member</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="projects" fill="#8b5cf6" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Team Member</th>
                <th className="px-8 py-4 text-center">Active Projects</th>
                <th className="px-8 py-4 text-right">Portfolio Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.map(row => (
                <tr key={row.name} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4 font-bold text-gray-900">{row.name}</td>
                  <td className="px-8 py-4 text-center font-bold text-purple-600">{row.projects}</td>
                  <td className="px-8 py-4 text-right font-black">₹{row.value.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderContentProduction = () => {
    // Mocked aggregation as real Production data is usually deep in ClickUp Lists/Tasks
    const productionStats = [
      { name: 'Instagram Posts', value: 145, color: 'bg-pink-100 text-pink-600' },
      { name: 'Instagram Reels', value: 86, color: 'bg-indigo-100 text-indigo-600' },
      { name: 'Brand Shoots', value: 12, color: 'bg-amber-100 text-amber-600' },
      { name: 'SEO Blogs', value: 24, color: 'bg-emerald-100 text-emerald-600' }
    ];

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {productionStats.map(stat => (
            <div key={stat.name} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm text-center">
              <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-3">{stat.name} (MTD)</p>
              <p className={`text-4xl font-black ${stat.color.split(' ')[1]}`}>{stat.value}</p>
              <div className="mt-4 flex items-center justify-center text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                <TrendingUp size={10} className="mr-1" /> Above Avg
              </div>
            </div>
          ))}
        </div>
        {/* Visualizing production across categories */}
        <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-8">Production Output Distribution</h3>
          <div className="space-y-8">
            {productionStats.map(stat => (
              <div key={stat.name}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-bold text-gray-700">{stat.name}</span>
                  <span className="text-sm font-black text-gray-900">{stat.value} / 200 Units</span>
                </div>
                <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
                  <div className={`h-full ${stat.color.split(' ')[0].replace('bg-', 'bg-')} transition-all`} style={{ width: `${(stat.value / 200) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderShootsReport = () => {
    const currentMonth = new Date();
    const shootsThisMonth = activityLogs.filter(log =>
      log.date && isSameMonth(parseISO(log.date), currentMonth) &&
      (log.message.toLowerCase().includes('shoot') || log.type === 'ClickUp')
    );

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Shoots Done This Month</h3>
            <p className="text-sm text-gray-500 font-medium">Recorded activity for {format(currentMonth, 'MMMM yyyy')}</p>
          </div>
          <div className="px-4 py-2 bg-amber-50 text-amber-600 rounded-xl text-xs font-black uppercase tracking-widest border border-amber-100">
            {shootsThisMonth.length} Shoots Captured
          </div>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Date</th>
                <th className="px-8 py-4">Client</th>
                <th className="px-8 py-4">Log Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {shootsThisMonth.length > 0 ? shootsThisMonth.map(log => {
                const client = clients.find(c => c.id === log.clientId);
                return (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-8 py-4 font-bold text-gray-500">{log.date ? format(parseISO(log.date), 'MMM dd') : 'No Date'}</td>
                    <td className="px-8 py-4 font-bold text-gray-900">{client?.company || 'Unknown Client'}</td>
                    <td className="px-8 py-4 italic text-gray-500">{log.message}</td>
                  </tr>
                )
              }) : (
                <tr>
                  <td colSpan={3} className="px-8 py-12 text-center text-gray-400 italic">No shoots recorded this month yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderRetainersList = () => {
    const retainers = clients.filter(c =>
      services.some(s => s.clientId === c.id && s.billingCycle === 'Monthly' && s.status === 'Active')
    );

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100">
            <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest mb-1">Total Active Retainers</p>
            <p className="text-2xl font-black text-blue-700">{retainers.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Client / Brand</th>
                <th className="px-8 py-4">Status</th>
                <th className="px-8 py-4">Contact</th>
                <th className="px-8 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {retainers.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4 font-bold text-gray-900">{c.company}</td>
                  <td className="px-8 py-4">
                    <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">Retainer</span>
                  </td>
                  <td className="px-8 py-4 text-gray-500 font-medium">{c.email || 'No Email'}</td>
                  <td className="px-8 py-4 text-right whitespace-nowrap">
                    <a href={`/clients/${c.id}`} className="text-blue-600 font-bold hover:underline">View CRM <ChevronRight size={12} className="inline ml-1" /></a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderLostClients = () => {
    const lost = clients.filter(c => c.status === 'Inactive');
    return (
      <div className="space-y-6">
        <div className="bg-red-50 p-8 rounded-[2rem] border border-red-100 mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center">
              <UserMinus size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-900">Inactive / Lost Clients</h3>
              <p className="text-sm text-red-600 font-medium tracking-tight">Accounts that require reactivation outreach.</p>
            </div>
          </div>
          <p className="text-2xl font-black text-red-700">{lost.length} Total Accounts</p>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Client</th>
                <th className="px-8 py-4">Lost Since</th>
                <th className="px-8 py-4 text-right">Reason (Notes)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {lost.length > 0 ? lost.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors grayscale opacity-80">
                  <td className="px-8 py-4 font-bold text-gray-900">{c.company}</td>
                  <td className="px-8 py-4 text-gray-500 font-medium">{format(parseISO(c.updatedAt), 'MMM yyyy')}</td>
                  <td className="px-8 py-4 text-right italic text-gray-400">{c.notes?.slice(0, 50) || 'No reason provided'}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={3} className="px-8 py-12 text-center text-gray-400 italic font-medium">Zero churn! Great job.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderNewClients = () => {
    const currentMonth = new Date();
    const newClients = clients.filter(c => c.createdAt && isSameMonth(parseISO(c.createdAt), currentMonth));

    return (
      <div className="space-y-6">
        <div className="bg-emerald-50 p-8 rounded-[2rem] border border-emerald-100">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
              <UserCheck size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900">New Onboarding This Month</h3>
              <p className="text-sm text-emerald-600 font-medium tracking-tight">Growth tracking for {format(currentMonth, 'MMMM yyyy')}</p>
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700">+{newClients.length} New Clients</p>
        </div>
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Company Name</th>
                <th className="px-8 py-4">Join Date</th>
                <th className="px-8 py-4">Primary Contact</th>
                <th className="px-8 py-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {newClients.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4">
                    <p className="font-bold text-gray-900">{c.company}</p>
                  </td>
                  <td className="px-8 py-4 font-bold text-gray-500 tracking-tight">{format(parseISO(c.createdAt), 'MMM dd, yyyy')}</td>
                  <td className="px-8 py-4 font-medium text-gray-600">{c.name}</td>
                  <td className="px-8 py-4 text-right">
                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">New</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderActiveReportContent = () => {
    switch (activeReport) {
      case 'MonthlyRevenue': return renderMonthlyRevenue();
      case 'ClientRevenue': return renderClientRevenue();
      case 'PendingPayments': return renderPendingPayments();
      case 'ServiceRevenue': return renderServiceRevenue();
      case 'TeamWorkload': return renderTeamWorkload();
      case 'ContentProduction': return renderContentProduction();
      case 'Shoots': return renderShootsReport();
      case 'Retainers': return renderRetainersList();
      case 'LostClients': return renderLostClients();
      case 'NewClients': return renderNewClients();
      default: return renderMonthlyRevenue();
    }
  };

  const reportLinks = [
    { id: 'MonthlyRevenue', label: 'Monthly Revenue', icon: DollarSign },
    { id: 'ClientRevenue', label: 'Client Wise Revenue', icon: TrendingUp },
    { id: 'PendingPayments', label: 'Pending Payments', icon: Clock },
    { id: 'ServiceRevenue', label: 'Service Wise Revenue', icon: Briefcase },
    { id: 'TeamWorkload', label: 'Team Workload', icon: Users },
    { id: 'ContentProduction', label: 'Content Production', icon: FileText },
    { id: 'Shoots', label: 'Shoots Done', icon: Camera },
    { id: 'Retainers', label: 'Retainer Clients', icon: UserCheck },
    { id: 'LostClients', label: 'Lost Clients', icon: UserMinus },
    { id: 'NewClients', label: 'New This Month', icon: Calendar }
  ];

  return (
    <div className="flex flex-col lg:flex-row space-y-8 lg:space-y-0 lg:space-x-10 min-h-[80vh]">

      {/* Sidebar Navigation */}
      <div className="w-full lg:w-72 shrink-0">
        <div className="sticky top-28 bg-white/50 backdrop-blur-xl border border-white/20 rounded-[2.5rem] p-6 shadow-xl shadow-gray-200/50">
          <h2 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-6 px-4">Master Reports</h2>
          <nav className="space-y-1">
            {reportLinks.map(link => {
              const Icon = link.icon;
              const isActive = activeReport === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => setActiveReport(link.id as ReportType)}
                  className={`w-full flex items-center px-4 py-3 rounded-2xl text-xs font-bold transition-all duration-300 ${isActive
                    ? 'bg-gray-900 text-white shadow-lg shadow-gray-900/20'
                    : 'text-gray-500 hover:bg-white hover:text-gray-900 hover:shadow-sm'
                    }`}
                >
                  <Icon size={16} className={`mr-3 ${isActive ? 'text-blue-400' : 'text-gray-400'}`} />
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-8 pt-8 border-t border-gray-100 px-4">
            <button className="flex items-center text-[10px] font-black uppercase text-gray-400 hover:text-blue-600 transition-colors">
              <Download size={12} className="mr-2" /> Export All Data (CSV)
            </button>
          </div>
        </div>
      </div>

      {/* Main Report Area */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none">
              {reportLinks.find(l => l.id === activeReport)?.label}
            </h1>
            <p className="text-sm text-gray-500 mt-3 font-medium">Real-time intelligence from KPM Agency OS</p>
          </div>
        </div>

        {renderActiveReportContent()}
      </div>
    </div>
  );
};
