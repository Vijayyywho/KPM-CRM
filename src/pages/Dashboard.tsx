import React, { useState, useEffect } from 'react';
import { TrendingUp, Briefcase, MessageSquare, Video, Camera, ArrowUpRight, ArrowDownRight, Layout, CreditCard, Bell, AlertCircle, Calendar, CheckCircle2, ChevronRight, Users } from 'lucide-react';
import { BarChart, Bar, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { getClientTasks } from '../services/clickupService';
import { getAllServices, getAllPayments, getClientMasters, getAllQuotations, getInvoices } from '../services/crmService';
import { motion, AnimatePresence } from 'framer-motion';
import { DeliverableCard } from '../components/DeliverableCard';
import { Task, PaymentRecord, ServiceRecord, ClientMaster, QuotationRecord, InvoiceRecord } from '../types';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { format, parseISO, isAfter, isBefore, addDays, differenceInDays } from 'date-fns';

const COLORS = ['#00afd1', '#8b5cf6', '#f97316'];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

export const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'All' | 'Posts' | 'Reels' | 'Shoots'>('All');
  const [dashboardStats, setDashboardStats] = useState({
    totalClients: 0,
    activeClients: 0,
    mrr: 0,
    avgRev: 0,
    activeRate: 0,
    unpaidRevenue: 0
  });

  const [clientPerformance, setClientPerformance] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [clients, setClients] = useState<ClientMaster[]>([]);

  useEffect(() => {
    const fetchGlobalData = async () => {
      try {
        const safeFetch = async (task: any, fallback: any) => {
          try { return await task; } catch (e) { console.error("Safe fetch error:", e); return fallback; }
        };

        const [allServices, allPayments, allClientsMaster, allQuots, allInvoices, oldClientsDocs] = await Promise.all([
          safeFetch(getAllServices(false), []),
          safeFetch(getAllPayments(false), []),
          safeFetch(getClientMasters(false), []),
          safeFetch(getAllQuotations(false), []),
          safeFetch(getInvoices(false), []),
          safeFetch(getDocs(collection(db, 'clients')).then(s => s.docs), [])
        ]);

        console.log("FETCH: Raw counts", {
          services: allServices.length,
          payments: allPayments.length,
          clientsMaster: allClientsMaster.length,
          oldClients: oldClientsDocs.length
        });

        const oldClients = oldClientsDocs.map((doc: any) => ({ id: doc.id, ...(doc.data() as any) }));
        const allClients = [...allClientsMaster];

        // Add unique old clients by company name if not already in clients_master
        oldClients.forEach(oc => {
          const ocCompany = (oc.company || oc.clientName || '').toLowerCase();
          if (ocCompany && !allClients.some(c => (c.company || '').toLowerCase() === ocCompany)) {
            allClients.push({
              id: oc.id,
              name: oc.clientName || oc.name || 'Legacy Client',
              company: oc.company || oc.clientName || 'Legacy Company',
              status: oc.status === 'Active' ? 'Active' : 'Inactive',
              createdAt: oc.createdAt || new Date().toISOString(),
              updatedAt: oc.updatedAt || new Date().toISOString()
            } as any);
          }
        });

        setClients(allClients);
        const today = new Date();

        // --- CALC METRICS ---
        const activeClients = allClients.filter(c => c.status === 'Active');
        const mrr = allServices
          .filter(s => s.status === 'Active' && s.billingCycle === 'Monthly')
          .reduce((acc, s) => acc + (s.amount || 0), 0);

        const avgRev = activeClients.length > 0 ? mrr / activeClients.length : 0;
        const activeRate = allClients.length > 0 ? (activeClients.length / allClients.length) * 100 : 0;
        const unpaidRevenue = allInvoices
          .filter(inv => inv.status !== 'Paid' && inv.status !== 'Draft')
          .reduce((acc, inv) => acc + (inv.totalAmount || 0), 0);

        setDashboardStats({
          totalClients: allClients.length,
          activeClients: activeClients.length,
          mrr,
          avgRev,
          activeRate,
          unpaidRevenue
        });

        // --- CALC ALERTS ---
        const newAlerts: any[] = [];
        allPayments.forEach(p => {
          try {
            if ((p.pendingAmount || 0) > 0 && p.paymentDate) {
              const pDate = parseISO(p.paymentDate);
              if (isBefore(pDate, today)) {
                const client = allClients.find(c => c.id === p.clientId);
                newAlerts.push({
                  id: `pay-${p.id}`,
                  type: 'Overdue',
                  severity: 'critical',
                  message: `Payment Overdue: ₹${p.pendingAmount.toLocaleString()} from ${client?.company || 'Client'}`,
                  date: p.paymentDate,
                  link: `/clients/${p.clientId}`
                });
              }
            }
          } catch (err) { console.warn("Error parsing payment date", p.id); }
        });

        allServices.forEach(s => {
          try {
            if (s.status === 'Active' && s.endDate) {
              const end = parseISO(s.endDate);
              const daysLeft = differenceInDays(end, today);
              if (daysLeft >= 0 && daysLeft <= 14) {
                const client = allClients.find(c => c.id === s.clientId);
                newAlerts.push({
                  id: `svc-${s.id}`,
                  type: 'Renewal',
                  severity: daysLeft <= 3 ? 'critical' : 'warning',
                  message: `Service Expiring: ${s.serviceName} (${client?.company}) in ${daysLeft} days`,
                  date: s.endDate,
                  link: `/clients/${s.clientId}`
                });
              }
            }
          } catch (err) { console.warn("Error parsing service date", s.id); }
        });

        setAlerts(newAlerts.sort((a, b) => b.severity === 'critical' ? 1 : -1).slice(0, 5));

        // --- CALC CLIENT PERFORMANCE ---
        const perfData = await Promise.all(allClients.map(async (client) => {
          const clientServices = allServices.filter(s => s.clientId === client.id && s.status === 'Active');
          const clientRev = clientServices.reduce((acc, s) => acc + (s.amount || 0), 0);

          let posts = 0, reels = 0, shoots = 0;
          const listId = client.clickupListId || clientServices.find(s => s.clickupListId)?.clickupListId;

          if (listId) {
            try {
              const { formattedTasks } = await getClientTasks(listId, false);
              formattedTasks.forEach(t => {
                const title = t.title.toLowerCase();
                if (title.includes('reel')) reels++;
                else if (title.includes('shoot')) shoots++;
                else posts++;
              });
            } catch (e) {
              console.error(`ClickUp error for ${client.company}`, e);
            }
          }

          const latestExpiry = clientServices.length > 0
            ? new Date(Math.max(...clientServices.map(s => s.endDate ? new Date(s.endDate).getTime() : 0)))
            : null;

          return {
            id: client.id,
            name: client.name,
            company: client.company,
            revenue: clientRev,
            posts,
            reels,
            shoots,
            status: client.status,
            expiryDate: latestExpiry ? format(latestExpiry, 'dd/MM/yyyy') : 'N/A',
            isExpired: latestExpiry ? isBefore(latestExpiry, today) : false
          };
        }));

        setClientPerformance(perfData.sort((a, b) => b.revenue - a.revenue));

      } catch (e: any) {
        console.error("Dashboard fetch error:", e);
        if (e.message?.includes('index')) {
          alert("One or more database collections require an index. Please check the browser console for the link to create it.");
        } else {
          alert("Error loading dashboard data: " + (e.message || "Unknown error"));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchGlobalData();
  }, []);

  const cards = [
    { name: 'Total Clients', value: dashboardStats.totalClients, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', sub: 'In Database' },
    { name: 'Active Clients', value: dashboardStats.activeClients, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', sub: `${dashboardStats.activeRate.toFixed(1)}% Active Rate` },
    { name: 'Pending Receivables', value: `₹${dashboardStats.unpaidRevenue.toLocaleString()}`, icon: CreditCard, color: 'text-rose-600', bg: 'bg-rose-50', sub: 'Outstanding Invoices' },
    { name: 'Monthly Revenue', value: `₹${dashboardStats.mrr.toLocaleString()}`, icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-50', sub: 'Monthly Recurring' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-black text-gray-900 tracking-tight">Agency Dashboard</h1>
          <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mt-1">Real-time Performance & Brand Oversight</p>
        </div>
      </div>

      {/* Automated System Alerts */}
      <AnimatePresence>
        {alerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {alerts.map((alert) => (
              <a
                href={alert.link}
                key={alert.id}
                className={`group flex items-center p-5 rounded-[2rem] border transition-all duration-500 hover:shadow-2xl hover:-translate-y-1 ${alert.severity === 'critical'
                  ? 'bg-rose-50 border-rose-100 shadow-rose-200/20'
                  : 'bg-white border-gray-100'
                  }`}
              >
                <div className={`p-3 rounded-2xl mr-4 ${alert.severity === 'critical' ? 'bg-rose-100 text-rose-600' : 'bg-gray-100 text-gray-600'}`}>
                  {alert.type === 'Overdue' ? <AlertCircle size={20} /> : <Calendar size={20} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[9px] font-black uppercase text-gray-400 tracking-widest mb-1">{alert.type}</p>
                  <p className={`text-sm font-bold truncate ${alert.severity === 'critical' ? 'text-rose-900' : 'text-gray-900'}`}>{alert.message}</p>
                </div>
                <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-900 transition-colors ml-2" />
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.name} className="bg-white rounded-[2.5rem] p-8 border border-gray-50 shadow-sm hover:shadow-2xl hover:border-gray-100 transition-all duration-500 group">
              <div className="flex items-center justify-between mb-6">
                <div className={`p-4 rounded-[1.5rem] ${card.bg} group-hover:scale-110 transition-transform duration-500`}>
                  <Icon className={`h-6 w-6 ${card.color}`} />
                </div>
                <div className="flex items-center text-[10px] font-black uppercase tracking-widest text-emerald-500 bg-emerald-50/50 px-3 py-1 rounded-full border border-emerald-100/50">
                  <ArrowUpRight className="h-3 w-3 mr-1" /> Live
                </div>
              </div>
              <div>
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">{card.name}</h3>
                <p className="text-3xl font-black text-gray-900 tracking-tighter">{card.value}</p>
                <p className="text-[11px] font-bold text-gray-500 mt-2 opacity-60">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-8">
        <div className="bg-white p-10 rounded-[3rem] border border-gray-50 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight flex items-center">
                Active Client Performance
                <span className="ml-3 px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-widest rounded-full border border-blue-100">
                  {dashboardStats.activeClients} Active
                </span>
              </h3>
              <p className="text-sm text-gray-400 font-medium mt-1">Real-time oversight of brand billings and content execution.</p>
            </div>

            <div className="flex bg-gray-50/80 p-1.5 rounded-2xl border border-gray-100">
              {['Active', 'All'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`px-8 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${activeTab === tab || (tab === 'Active' && activeTab !== 'All') ? 'bg-white text-gray-900 shadow-xl shadow-gray-200/50' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {clientPerformance
              .filter(p => activeTab === 'All' ? true : p.status === 'Active')
              .map((client, idx) => (
                <motion.div
                  key={client.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group flex flex-col lg:flex-row items-center justify-between p-6 rounded-[2.5rem] bg-white border border-gray-50 hover:border-indigo-100 hover:bg-indigo-50/20 hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-500 cursor-pointer"
                  onClick={() => window.location.href = `/clients/${client.id}`}
                >
                  <div className="flex items-center w-full lg:w-[350px] mb-6 lg:mb-0">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 flex items-center justify-center text-indigo-600 font-black text-lg shadow-sm mr-4 sm:mr-6 group-hover:scale-110 transition-transform flex-shrink-0">
                      {(client.company || client.name || 'C').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg font-black text-gray-900 leading-none mb-1.5 truncate">{client.name || 'Unknown Client'}</p>
                      <div className="flex items-center text-[10px] font-black text-gray-400 uppercase tracking-widest truncate">
                        <Briefcase size={12} className="mr-1.5 opacity-60" />
                        {client.company || 'No Company'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-12 items-center flex-1 w-full lg:ml-12">
                    <div className="text-left sm:text-center lg:text-left">
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1 opacity-60">Revenue</p>
                      <p className="text-sm font-black text-indigo-600">₹{client.revenue.toLocaleString()}<span className="text-[10px] text-gray-400 ml-1">/mo</span></p>
                    </div>

                    <div className="flex gap-3 sm:gap-5 justify-start sm:justify-center lg:justify-start">
                      <div className="text-center group/count">
                        <MessageSquare size={14} className="mx-auto text-blue-400 mb-1 group-hover/count:scale-125 transition-transform" />
                        <span className="text-xs font-black text-gray-700">{client.posts}</span>
                      </div>
                      <div className="text-center group/count">
                        <Video size={14} className="mx-auto text-purple-400 mb-1 group-hover/count:scale-125 transition-transform" />
                        <span className="text-xs font-black text-gray-700">{client.reels}</span>
                      </div>
                      <div className="text-center group/count">
                        <Camera size={14} className="mx-auto text-amber-400 mb-1 group-hover/count:scale-125 transition-transform" />
                        <span className="text-xs font-black text-gray-700">{client.shoots}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 justify-start sm:justify-center lg:justify-center">
                      <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${client.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-gray-50 text-gray-400 border-gray-100'}`}>
                        {client.status}
                      </span>
                      {client.isExpired && (
                        <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-100 animate-pulse">
                          Expired
                        </span>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1 opacity-60">Next Renewal</p>
                      <p className="text-[11px] font-black text-gray-700 flex items-center justify-end">
                        <Calendar size={12} className="mr-1.5 opacity-40" />
                        {client.expiryDate}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
