import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Task } from '../../types';
import {
  ArrowLeft,
  Calendar,
  MessageSquare,
  Video,
  Camera,
  Phone,
  MapPin,
  Globe,
  Instagram,
  Layout,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  Filter,
  User,
  RotateCw,
  History,
  X
} from 'lucide-react';
import { format, parseISO, differenceInDays, addDays } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { getUnifiedTasks, getUnifiedWorkspace, getClickUpKey } from '../../services/clickupService';
import { getClientMeta, updateClientMeta, ClientMeta, ContractRecord } from '../../services/clientService';
import { DeliverableCard } from '../DeliverableCard';

const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, staggerChildren: 0.1 } }
};

export const ClickUpWorkspaceView = ({ listId }: { listId: string }) => {
  // Extract ID from URL if necessary (e.g. https://app.clickup.com/v/l/li/90180181057)
  const id = listId?.trim().split('/').pop()?.split('#')[0] || listId;
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Overview' | 'Posts' | 'Reels' | 'Shoots' | 'Add-ons'>('Overview');
  const [postFilter, setPostFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [clickupData, setClickupData] = useState<{ formattedTasks: Task[], stats: any } | null>(null);
  const [listDetails, setListDetails] = useState<any>(null);
  const [fetchError, setFetchError] = useState('');

  const [meta, setMeta] = useState<ClientMeta>({
    monthlyAmount: 25000,
    tenure: 'Active subscription',
    postsPerMonth: 0,
    reelsPerMonth: 0,
    shootsPerMonth: 2,
    clientName: '',
    company: '',
    email: '',
    phone: '',
    website: '',
    instagram: '',
    clientType: 'New',
    sector: '',
    services: '',
    status: 'Active',
    joinDate: format(new Date(), 'yyyy-MM-dd'),
    onboardingDate: format(new Date(), 'yyyy-MM-dd'),
    platforms: '',
    hasHistoricalPayments: false,
    businessName: '',
    streetAddress: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (isManual = false) => {
    if (!id) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (isManual) setRefreshing(true);
    else setLoading(true);

    setFetchError('');
    try {
      // 1. Get Workspace Info (List or Folder)
      const workspaceInfo = await getUnifiedWorkspace(id, isManual);
      const { type, data: wsData } = workspaceInfo;

      // 2. Get Tasks (Aggregated if Folder)
      const [tasksReq, metaReq] = await Promise.all([
        getUnifiedTasks(id, type, isManual),
        getClientMeta(id)
      ]);

      if (wsData) {
        setListDetails({
          ...wsData,
          displayName: wsData.folder?.name || wsData.name,
          type // 'list' or 'folder'
        });
        setClickupData(tasksReq);

        if (metaReq) {
          setMeta(m => ({ ...m, ...metaReq }));
        } else {
          setMeta(m => ({ ...m, clientName: wsData.name }));
        }
      }
    } catch (err: any) {
      console.error('Error fetching client detail:', err);
      setFetchError(err.message || 'An error occurred while fetching data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();

    // Auto-sync every 30 seconds (using cache)
    const interval = window.setInterval(() => {
      loadData(false);
    }, 30000);

    return () => window.clearInterval(interval);
  }, [id]);

  const handleRefresh = () => loadData(true);

  const handleSaveMeta = async () => {
    if (!id) return;
    setSavingMeta(true);
    try {
      await updateClientMeta(id, meta);
      setIsEditingMeta(false);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes('permission')) {
        // Silently fail firestore but continue UI flow since local storage is updated
        setIsEditingMeta(false);
        setShowSuccessToast(true); // Still show success because it SAVED to local storage
        setTimeout(() => setShowSuccessToast(false), 3000);
      } else {
        const errMsg = err.message || JSON.stringify(err);
        alert(`Failed to save metadata: ${errMsg}`);
      }
    }
    setSavingMeta(false);
  };

  const handleRenewContract = async () => {
    if (!id) return;
    setSavingMeta(true);

    try {
      const today = new Date();

      const newHistoryRecord: ContractRecord = {
        startDate: meta.contractStartDate || format(today, 'yyyy-MM-dd'),
        endDate: meta.contractEndDate || format(addDays(today, 30), 'yyyy-MM-dd'),
        duration: meta.contractEndDate && meta.contractStartDate
          ? differenceInDays(parseISO(meta.contractEndDate), parseISO(meta.contractStartDate))
          : 30,
        renewalDate: format(today, 'yyyy-MM-dd')
      };

      const newHistory = [...(meta.contractHistory || []), newHistoryRecord];
      const newStartDate = format(today, 'yyyy-MM-dd');
      const newEndDate = format(addDays(today, 30), 'yyyy-MM-dd');

      const updatedMeta = {
        ...meta,
        contractHistory: newHistory,
        contractStartDate: newStartDate,
        contractEndDate: newEndDate,
        status: 'Active'
      };

      await updateClientMeta(id, updatedMeta);
      setMeta(updatedMeta);

      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
    } catch (err: any) {
      console.error(err);
      if (!err.message?.includes('permission')) {
        alert(`Failed to renew contract: ${err.message || JSON.stringify(err)}`);
      } else {
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 3000);
      }
    }
    setSavingMeta(false);
  };

  const isReel = (t: Task) => t.title.toLowerCase().includes('reel');
  const isShoot = (t: Task) => t.title.toLowerCase().includes('shoot');
  const isPost = (t: Task) => t.title.toLowerCase().includes('post') || (!t.title.toLowerCase().includes('reel') && !t.title.toLowerCase().includes('shoot'));

  const availableMonths = [...new Set(clickupData?.formattedTasks?.map(t => {
    try {
      // Use dueDate if available, otherwise createdAt
      const dateStr = t.dueDate || t.createdAt;
      if (!dateStr) return null;
      return format(parseISO(dateStr), 'MMMM yyyy');
    } catch { return null; }
  }).filter(Boolean) as string[])].sort((a, b) => {
    // Sort descending (newest first)
    return new Date(b).getTime() - new Date(a).getTime();
  });

  const filterByMonth = (t: Task) => {
    if (monthFilter === 'All') return true;
    try {
      const dateStr = t.dueDate || t.createdAt;
      if (!dateStr) return false;
      return format(parseISO(dateStr), 'MMMM yyyy') === monthFilter;
    } catch { return false; }
  };

  const displayPosts = (clickupData?.formattedTasks.filter(isPost) || [])
    .filter(filterByMonth)
    .filter(post =>
      postFilter === 'All' ? true : (post.clickupStatus?.toLowerCase() === postFilter.toLowerCase() || post.status.toLowerCase() === postFilter.toLowerCase())
    );
  const displayReels = (clickupData?.formattedTasks.filter(isReel) || []).filter(filterByMonth);
  const displayShoots = (clickupData?.formattedTasks.filter(isShoot) || []).filter(filterByMonth);

  const completedPosts = displayPosts.filter(p => ['Completed', 'Published', 'Closed'].includes(p.status)).length;
  const completedReels = displayReels.filter(r => ['Completed', 'Published', 'Closed'].includes(r.status)).length;
  const completedShoots = displayShoots.filter(s => ['Completed', 'Published', 'Closed'].includes(s.status)).length;

  const statusOptions = [
    'All',
    ...(listDetails?.statuses?.map((s: any) => s.status) || [])
  ];

  const capitalize = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

  const tabs = ['Overview', 'Posts', 'Reels', 'Shoots', 'Add-ons'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (fetchError || !listDetails) {
    const currentKey = getClickUpKey();
    const maskedKey = currentKey ? `${currentKey.substring(0, 5)}...${currentKey.substring(currentKey.length - 4)}` : 'NOT FOUND';
    const isLocal = localStorage.getItem('kpm_clickup_api_key') !== null;
    const hasKey = !!currentKey;

    return (
      <div className="max-w-3xl mx-auto mt-12 p-10 bg-white rounded-[2.5rem] border border-gray-100 shadow-xl text-center">
        {!hasKey ? (
          <>
            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6 text-amber-500">
              <AlertCircle size={40} />
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">API Key Required</h2>
            <p className="text-gray-500 mb-8 font-medium">Please set your ClickUp API Key in the settings to enable data synchronization.</p>
            <Link to="/settings" className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-black shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95">
              Go to Settings
            </Link>
          </>
        ) : (
          <>
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
              <AlertCircle size={40} />
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Workspace Not Found</h2>
            <p className="text-gray-500 mb-8 font-medium">We encountered an issue while synchronising with ClickUp (ID: {id}).</p>
            <div className="flex justify-center space-x-4">
              <button onClick={() => loadData(true)} className="inline-flex items-center px-6 py-3 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors">
                Try Again
              </button>
              <Link to="/settings" className="inline-flex items-center px-6 py-3 bg-gray-50 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-100 transition-colors">
                Check API Key
              </Link>
            </div>
          </>
        )}

        <div className="bg-gray-50 rounded-3xl p-8 mb-8 text-left border border-gray-100">
          <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Diagnostic Information</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-gray-200/50">
              <span className="text-xs font-bold text-gray-500">Error Status</span>
              <span className="text-xs font-black text-red-600">{fetchError || '404 Not Found'}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-200/50">
              <span className="text-xs font-bold text-gray-500">ID Attempted</span>
              <span className="text-xs font-mono font-bold text-gray-900">{id}</span>
            </div>
            {listId !== id && (
              <div className="flex items-center justify-between py-2 border-b border-gray-200/50">
                <span className="text-xs font-bold text-gray-500">Original Input</span>
                <span className="text-xs font-mono font-bold text-gray-400 truncate max-w-[200px]">{listId}</span>
              </div>
            )}
            <div className="flex items-center justify-between py-2 border-b border-gray-200/50">
              <span className="text-xs font-bold text-gray-500">API Key Source</span>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-gray-200 text-gray-600">{isLocal ? 'Local Override' : 'System Default'}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-xs font-bold text-gray-500">Active Token</span>
              <span className="text-xs font-mono font-bold text-gray-400">{maskedKey}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4">
          <Link
            to="/settings"
            className="w-full sm:w-auto px-8 py-3 bg-blue-600 text-white rounded-xl text-xs font-black shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95"
          >
            Go to Integration Settings
          </Link>
          <a
            href={`https://app.clickup.com/v/l/li/${id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-8 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-black hover:bg-gray-50 transition-all"
          >
            Verify ID in ClickUp
          </a>
        </div>

        <div className="mt-8 pt-8 border-t border-gray-50">
          <Link to="/clients" className="text-xs font-black uppercase text-gray-400 hover:text-blue-600 tracking-widest transition-colors flex items-center justify-center">
            <ArrowLeft className="w-3 h-3 mr-2" /> Return to Workspaces
          </Link>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial="hidden" animate="visible" variants={containerVariants} className="space-y-10 max-w-[1240px] mx-auto p-10">

      {/* Top Header */}
      <div className="flex items-start space-x-6">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-tight">
            {meta.clientName || listDetails.displayName}
          </h1>
          <div className="flex items-center mt-1 space-x-4">
            <button
              onClick={() => { setActiveTab('Overview'); setIsEditingMeta(true); }}
              className="text-sm text-gray-500 font-medium flex items-center hover:text-blue-600 transition-colors group"
            >
              {listDetails?.displayName || listDetails?.name} {meta?.sector ? `• ${meta.sector}` : ''}
              <Layout className="h-3 w-3 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
            <div className="h-4 w-px bg-gray-200" />
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border transition-all cursor-pointer shadow-sm active:scale-95 ${refreshing
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-gray-100 text-gray-500 hover:text-blue-600 hover:border-blue-100'
                }`}
            >
              <RotateCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="text-[10px] font-black uppercase tracking-widest">{refreshing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Header Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Monthly Package */}
        <button
          onClick={() => { setActiveTab('Overview'); setIsEditingMeta(true); }}
          className="bg-[#E8EFFE] p-6 rounded-2xl relative overflow-hidden group text-left transition-all hover:ring-2 hover:ring-blue-200 active:scale-[0.98]"
        >
          <h3 className="text-xs font-semibold text-blue-600 tracking-tight mb-3">Monthly Package</h3>
          <p className="text-[28px] font-bold text-blue-900 tracking-tight">₹{(meta.monthlyAmount || 0).toLocaleString()}</p>
          <p className="text-[10px] text-blue-500 mt-2 font-medium">{meta.tenure || 'Active subscription'}</p>
          <div className="absolute top-4 right-4 text-blue-300 group-hover:text-blue-500 transition-colors">
            <span className="text-lg font-serif italic">₹</span>
          </div>
        </button>

        {/* Contract Days Left */}
        <button
          onClick={() => { setActiveTab('Overview'); setIsEditingMeta(true); }}
          className={`${(() => {
            const days = meta.contractEndDate ? differenceInDays(parseISO(meta.contractEndDate), new Date()) : -1;
            if (days < 0) return 'bg-red-50 hover:ring-red-200 text-red-600';
            if (days < 30) return 'bg-amber-50 hover:ring-amber-200 text-amber-600';
            return 'bg-blue-50 hover:ring-blue-200 text-blue-600';
          })()} p-6 rounded-2xl relative overflow-hidden group text-left transition-all hover:ring-2 active:scale-[0.98] border border-transparent`}
        >
          <h3 className="text-xs font-semibold opacity-80 tracking-tight mb-3 uppercase">Status</h3>
          <p className="text-[28px] font-bold tracking-tight">
            {meta.contractEndDate
              ? (differenceInDays(parseISO(meta.contractEndDate), new Date()) < 0
                ? `Expired`
                : `${differenceInDays(parseISO(meta.contractEndDate), new Date())}`)
              : 'N/A'}
          </p>
          <p className="text-[10px] opacity-70 mt-2 font-medium">
            {meta.contractEndDate
              ? (differenceInDays(parseISO(meta.contractEndDate), new Date()) < 0
                ? `${Math.abs(differenceInDays(parseISO(meta.contractEndDate), new Date()))} days ago`
                : 'Days Left')
              : 'Contract Validity'}
          </p>
          <div className="absolute top-4 right-4 opacity-20 group-hover:opacity-40 transition-opacity">
            <AlertCircle className="h-5 w-5" />
          </div>
        </button>

        {/* Posts Progress */}
        <button
          onClick={() => { setActiveTab('Overview'); setIsEditingMeta(true); }}
          className="bg-[#E4FCEE] p-6 rounded-2xl relative overflow-hidden group text-left transition-all hover:ring-2 hover:ring-emerald-200 active:scale-[0.98]"
        >
          <h3 className="text-xs font-semibold text-emerald-600 tracking-tight mb-3">Posts Progress</h3>
          <p className="text-[28px] font-bold text-emerald-900 tracking-tight">{completedPosts}/{meta.postsPerMonth || displayPosts.length || 0}</p>
          <p className="text-[10px] text-emerald-500 mt-2 font-medium bg-emerald-100/50 w-fit px-2 py-0.5 rounded">&nbsp;</p>
          <div className="absolute top-4 right-4 text-emerald-300 group-hover:text-emerald-500 transition-colors">
            <MessageSquare className="h-5 w-5" />
          </div>
        </button>

        {/* Reels Progress */}
        <button
          onClick={() => { setActiveTab('Overview'); setIsEditingMeta(true); }}
          className="bg-[#F5E5FF] p-6 rounded-2xl relative overflow-hidden group text-left transition-all hover:ring-2 hover:ring-purple-200 active:scale-[0.98]"
        >
          <h3 className="text-xs font-semibold text-purple-600 tracking-tight mb-3">Reels Progress</h3>
          <p className="text-[28px] font-bold text-purple-900 tracking-tight">{completedReels}/{meta.reelsPerMonth || displayReels.length || 0}</p>
          <p className="text-[10px] text-purple-500 mt-2 font-medium bg-purple-100/50 w-fit px-2 py-0.5 rounded">&nbsp;</p>
          <div className="absolute top-4 right-4 text-purple-300 group-hover:text-purple-500 transition-colors">
            <Video className="h-5 w-5" />
          </div>
        </button>

        {/* Shoots */}
        <button
          onClick={() => { setActiveTab('Overview'); setIsEditingMeta(true); }}
          className="bg-[#FFF0E0] p-6 rounded-2xl relative overflow-hidden group text-left transition-all hover:ring-2 hover:ring-orange-200 active:scale-[0.98]"
        >
          <h3 className="text-xs font-semibold text-orange-600 tracking-tight mb-3">Shoots</h3>
          <p className="text-[28px] font-bold text-orange-900 tracking-tight">{completedShoots}/{meta.shootsPerMonth || displayShoots.length || 0}</p>
          <p className="text-[10px] text-orange-500 mt-2 font-medium">This month</p>
          <div className="absolute top-4 right-4 text-orange-300 group-hover:text-orange-500 transition-colors">
            <Calendar className="h-5 w-5" />
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <div className="space-y-6">
          {/* Main Tabs Navigation */}
          <div className="border-b border-gray-100 flex items-center space-x-6 pb-2 overflow-x-auto custom-scrollbar">
            {tabs.map((tab) => {
              const count = tab === 'Posts' ? displayPosts.length :
                tab === 'Reels' ? displayReels.length :
                  tab === 'Shoots' ? displayShoots.length : 0;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`text-sm font-semibold transition-all pb-2 border-b-2 px-1 flex items-center shrink-0 ${tab === 'Add-ons'
                    ? 'bg-emerald-500 text-white rounded-md border-none pb-1 px-3 py-1 mb-2 hover:bg-emerald-600 shadow-sm'
                    : activeTab === tab
                      ? 'border-gray-900 text-gray-900'
                      : 'border-transparent text-gray-400 hover:text-gray-700'
                    }`}
                >
                  {tab}
                  {['Posts', 'Reels', 'Shoots'].includes(tab) && (
                    <span className={`ml-2 px-1.5 py-0.5 rounded-md text-[9px] font-black ${activeTab === tab ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-400'
                      }`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="w-full">
            <AnimatePresence mode="wait">
              <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>

                {/* OVERVIEW TAB */}
                {activeTab === 'Overview' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Client Information Card */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 relative">
                      <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-bold text-gray-900 tracking-tight">Client Information</h3>
                        <button
                          onClick={() => isEditingMeta ? handleSaveMeta() : setIsEditingMeta(true)}
                          disabled={savingMeta}
                          className={`flex items-center px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 ${isEditingMeta
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200'
                            : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                          {savingMeta ? 'Saving...' : (isEditingMeta ? <><CheckCircle className="h-4 w-4 mr-2" /> Save Changes</> : 'Edit Client Info')}
                        </button>
                      </div>

                      <AnimatePresence>
                        {showSuccessToast && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-16 right-6 z-20 bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-emerald-200 flex items-center"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Client Information Updated Successfully
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {isEditingMeta ? (
                        <div className="space-y-4 overflow-y-auto max-h-[600px] custom-scrollbar pr-2">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Client Name</label>
                              <input type="text" value={meta.clientName || ''} onChange={(e) => setMeta({ ...meta, clientName: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Company</label>
                              <input type="text" value={meta.company || ''} onChange={(e) => setMeta({ ...meta, company: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Email</label>
                              <input type="email" value={meta.email || ''} onChange={(e) => setMeta({ ...meta, email: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Phone</label>
                              <input type="text" value={meta.phone || ''} onChange={(e) => setMeta({ ...meta, phone: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Website</label>
                              <input type="text" value={meta.website || ''} onChange={(e) => setMeta({ ...meta, website: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Instagram</label>
                              <input type="text" value={meta.instagram || ''} onChange={(e) => setMeta({ ...meta, instagram: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Sector</label>
                              <input type="text" value={meta.sector || ''} onChange={(e) => setMeta({ ...meta, sector: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Client Type</label>
                              <select value={meta.clientType || ''} onChange={(e) => setMeta({ ...meta, clientType: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium">
                                <option value="New">New</option>
                                <option value="Retained">Retained</option>
                                <option value="VIP">VIP</option>
                              </select>
                            </div>
                            <div className="col-span-2">
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Status</label>
                              <select value={meta.status || 'Active'} onChange={(e) => setMeta({ ...meta, status: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium">
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                                <option value="On Hold">On Hold</option>
                                <option value="Archived">Archived</option>
                              </select>
                            </div>
                            <div className="col-span-2">
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Services (mission)</label>
                              <textarea rows={2} value={meta.services || ''} onChange={(e) => setMeta({ ...meta, services: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium resize-none" />
                            </div>
                            <div className="col-span-2">
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Platforms</label>
                              <textarea rows={2} value={meta.platforms || ''} onChange={(e) => setMeta({ ...meta, platforms: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium resize-none" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Contract Start Date</label>
                              <input type="date" value={meta.contractStartDate || ''} onChange={(e) => setMeta({ ...meta, contractStartDate: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Contract End Date</label>
                              <input type="date" value={meta.contractEndDate || ''} onChange={(e) => setMeta({ ...meta, contractEndDate: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                            </div>
                          </div>

                          <div className="pt-4 border-t border-gray-100">
                            <h4 className="text-[10px] font-black uppercase text-gray-900 mb-4 tracking-[0.2em]">Address Details</h4>
                            <div className="space-y-4">
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Business Name</label>
                                <input type="text" value={meta.businessName || ''} onChange={(e) => setMeta({ ...meta, businessName: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                              </div>
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Street Address</label>
                                <input type="text" value={meta.streetAddress || ''} onChange={(e) => setMeta({ ...meta, streetAddress: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                              </div>
                              <div className="grid grid-cols-3 gap-4">
                                <div>
                                  <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">City</label>
                                  <input type="text" value={meta.city || ''} onChange={(e) => setMeta({ ...meta, city: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                                </div>
                                <div>
                                  <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">State</label>
                                  <input type="text" value={meta.state || ''} onChange={(e) => setMeta({ ...meta, state: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                                </div>
                                <div>
                                  <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Pincode</label>
                                  <input type="text" value={meta.pincode || ''} onChange={(e) => setMeta({ ...meta, pincode: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-gray-100">
                            <h4 className="text-[10px] font-black uppercase text-gray-900 mb-4 tracking-[0.2em]">Package Quotas</h4>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Monthly Amount (₹)</label>
                                <input type="number" value={meta.monthlyAmount || ''} onChange={(e) => setMeta({ ...meta, monthlyAmount: Number(e.target.value) })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                              </div>
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Onboarding Date</label>
                                <input type="date" value={meta.onboardingDate || ''} onChange={(e) => setMeta({ ...meta, onboardingDate: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-medium" />
                              </div>
                              <div className="grid grid-cols-3 gap-2 col-span-2">
                                <div>
                                  <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Posts</label>
                                  <input type="number" value={meta.postsPerMonth || ''} onChange={(e) => setMeta({ ...meta, postsPerMonth: Number(e.target.value) })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-bold text-center" />
                                </div>
                                <div>
                                  <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Reels</label>
                                  <input type="number" value={meta.reelsPerMonth || ''} onChange={(e) => setMeta({ ...meta, reelsPerMonth: Number(e.target.value) })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-bold text-center" />
                                </div>
                                <div>
                                  <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Shoots</label>
                                  <input type="number" value={meta.shootsPerMonth || ''} onChange={(e) => setMeta({ ...meta, shootsPerMonth: Number(e.target.value) })} className="mt-1 w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2 font-bold text-center" />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6 overflow-y-auto max-h-[600px] custom-scrollbar pr-2">
                          {/* Section: Identity */}
                          <div>
                            <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Identity & Contact</h4>
                            <div className="space-y-4">
                              <div className="flex items-start">
                                <User className="w-4 h-4 text-gray-400 mr-4 mt-1" />
                                <div>
                                  <p className="text-sm font-bold text-gray-900">{meta.clientName || 'N/A'}</p>
                                  <p className="text-[11px] text-gray-400 font-medium italic">{meta.company || 'Direct AOS Connection'}</p>
                                </div>
                              </div>
                              <div className="flex items-start">
                                <MessageSquare className="w-4 h-4 text-gray-400 mr-4 mt-1" />
                                <div>
                                  <p className="text-sm font-bold text-gray-900">{meta.email || 'N/A'}</p>
                                  <p className="text-[11px] text-gray-400 font-medium italic">Primary Email</p>
                                </div>
                              </div>
                              <div className="flex items-start">
                                <Phone className="w-4 h-4 text-gray-400 mr-4 mt-0.5" />
                                <div>
                                  <p className="text-sm font-bold text-gray-900">{meta.phone || 'N/A'}</p>
                                  <p className="text-[11px] text-gray-400 font-medium italic">Direct Line</p>
                                </div>
                              </div>
                              <div className="flex items-start">
                                <Globe className="w-4 h-4 text-gray-400 mr-4 mt-0.5" />
                                <div>
                                  <a href={meta.website?.startsWith('http') ? meta.website : `https://${meta.website}`} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-blue-600 hover:underline">
                                    {meta.website || 'N/A'}
                                  </a>
                                  <p className="text-[11px] text-gray-400 font-medium italic">Website</p>
                                </div>
                              </div>
                              <div className="flex items-start">
                                <Instagram className="w-4 h-4 text-gray-400 mr-4 mt-0.5" />
                                <div>
                                  <p className="text-sm font-bold text-gray-900">{meta.instagram ? `@${meta.instagram}` : 'N/A'}</p>
                                  <p className="text-[11px] text-gray-400 font-medium italic">Instagram</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Section: Business Info */}
                          <div className="pt-6 border-t border-gray-50">
                            <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Business Classification</h4>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                                <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Sector</p>
                                <p className="text-xs font-bold text-gray-900">{meta.sector || 'N/A'}</p>
                              </div>
                              <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                                <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Client Type</p>
                                <p className="text-xs font-bold text-emerald-700">{meta.clientType || 'New'}</p>
                              </div>
                              <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                                <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Status</p>
                                <p className="text-xs font-bold text-blue-700">{meta.status || 'Active'}</p>
                              </div>
                              <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                                <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Services</p>
                                <p className="text-xs font-bold text-gray-900 truncate" title={meta.services}>{meta.services || 'N/A'}</p>
                              </div>
                            </div>
                          </div>

                          {/* Section: Platforms */}
                          <div className="pt-6 border-t border-gray-50">
                            <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Content Platforms</h4>
                            <div className="bg-blue-50/30 p-4 rounded-xl border border-blue-50">
                              <p className="text-xs font-medium text-gray-700 leading-relaxed italic">{meta.platforms || "No platforms specified."}</p>
                            </div>
                          </div>

                          {/* Section: Contract Status */}
                          <div className="pt-6 border-t border-gray-50">
                            <div className="flex items-center justify-between mb-4">
                              <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em]">Contract Lifecycle</h4>
                              <div className="flex space-x-2">
                                <button
                                  onClick={(e) => { e.stopPropagation(); setIsHistoryModalOpen(true); }}
                                  className="text-[10px] font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg flex items-center hover:bg-blue-100 transition-colors"
                                >
                                  <History className="w-3 h-3 mr-1" /> View History
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (window.confirm('Are you sure you want to renew this contract? The current period will be saved to history.')) {
                                      handleRenewContract();
                                    }
                                  }}
                                  disabled={savingMeta}
                                  className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg flex items-center hover:bg-emerald-100 transition-colors disabled:opacity-50"
                                >
                                  <RotateCw className={`w-3 h-3 mr-1 ${savingMeta ? 'animate-spin' : ''}`} /> Renew Contract
                                </button>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Duration</p>
                                <p className="text-xs font-bold text-gray-900">{meta.contractStartDate ? format(parseISO(meta.contractStartDate), 'MMM dd, yyyy') : 'N/A'} — {meta.contractEndDate ? format(parseISO(meta.contractEndDate), 'MMM dd, yyyy') : 'N/A'}</p>
                              </div>
                              <div className={`p-4 rounded-2xl border ${(() => {
                                const days = meta.contractEndDate ? differenceInDays(parseISO(meta.contractEndDate), new Date()) : -1;
                                if (days < 0) return 'bg-red-50 border-red-100';
                                if (days < 30) return 'bg-amber-50 border-amber-100';
                                return 'bg-emerald-50 border-emerald-100';
                              })()}`}>
                                <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Status</p>
                                <p className={`text-xl font-black ${(() => {
                                  const days = meta.contractEndDate ? differenceInDays(parseISO(meta.contractEndDate), new Date()) : -1;
                                  if (days < 0) return 'text-red-600';
                                  if (days < 30) return 'text-amber-600';
                                  return 'text-emerald-600';
                                })()}`}>
                                  {meta.contractEndDate
                                    ? (differenceInDays(parseISO(meta.contractEndDate), new Date()) < 0
                                      ? `Expired ${Math.abs(differenceInDays(parseISO(meta.contractEndDate), new Date()))} days ago`
                                      : `${differenceInDays(parseISO(meta.contractEndDate), new Date())} Days Left`)
                                    : 'N/A'}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Section: Address */}
                          <div className="pt-6 border-t border-gray-50">
                            <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Billing Address</h4>
                            <div className="space-y-2">
                              {meta.businessName && <p className="text-sm font-bold text-gray-900">{meta.businessName}</p>}
                              <p className="text-xs font-medium text-gray-500 flex items-start">
                                <MapPin className="w-3.5 h-3.5 mr-2 mt-0.5 text-gray-400" />
                                <span>
                                  {meta.streetAddress || 'N/A'}<br />
                                  {meta.city || ''}{meta.state ? `, ${meta.state}` : ''}{meta.pincode ? ` - ${meta.pincode}` : ''}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="pt-6 border-t border-gray-50">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-gray-600">Onboarding Date:</span>
                              <span className="text-xs font-black text-gray-900">{meta.onboardingDate || 'N/A'}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ClickUp Workspace Sync Card & Live Preview */}
                    <div className="space-y-6">
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-blue-100/50 transition-colors" />
                        <div className="flex items-center justify-between mb-6 relative">
                          <h3 className="text-xl font-bold text-gray-900 tracking-tight flex items-center">
                            <MessageSquare className="w-5 h-5 mr-2 text-blue-500" /> Overview of Posts
                          </h3>
                          <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                            {displayPosts.length} Total
                          </span>
                        </div>
                        <div className="space-y-3 relative">
                          {displayPosts.slice(0, 4).map(post => (
                            <div key={post.id} className="group/item flex items-center p-3.5 bg-gray-50/50 hover:bg-white rounded-xl border border-gray-100 hover:border-blue-100 hover:shadow-md hover:shadow-blue-500/5 transition-all cursor-default">
                              <div className="h-9 w-9 rounded-lg flex items-center justify-center mr-4 bg-white text-blue-600 group-hover/item:bg-blue-600 group-hover/item:text-white transition-all shadow-sm border border-gray-100">
                                <MessageSquare size={16} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[13px] font-bold text-gray-900 truncate group-hover/item:text-blue-600 transition-colors">{post.title}</p>
                                <div className="flex items-center mt-1 space-x-3">
                                  <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${['Completed', 'Published', 'Closed'].includes(post.status) ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>
                                    {post.status}
                                  </span>
                                  {post.dueDate && (
                                    <span className="text-[10px] font-medium text-gray-400 flex items-center">
                                      <Calendar size={10} className="mr-1" />
                                      {format(parseISO(post.dueDate), 'MMM dd')}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {post.clickupUrl && (
                                <a
                                  href={post.clickupUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 text-gray-300 hover:text-blue-600 hover:bg-white rounded-lg transition-all shadow-sm hover:shadow-md"
                                  title="View in ClickUp"
                                >
                                  <ExternalLink size={14} />
                                </a>
                              )}
                            </div>
                          ))}
                          {displayPosts.length === 0 && (
                            <div className="py-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">No posts scripted yet.</p>
                            </div>
                          )}
                          {displayPosts.length > 4 && (
                            <button
                              onClick={() => setActiveTab('Posts')}
                              className="w-full py-2.5 text-[11px] font-black uppercase text-blue-600 tracking-widest hover:bg-blue-50/50 rounded-lg transition-all border border-transparent hover:border-blue-100 mt-2"
                            >
                              Explore {displayPosts.length - 4} more posts →
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col">
                        <div className="flex items-center justify-between mb-8">
                          <h3 className="text-xl font-bold text-gray-900 tracking-tight flex items-center">
                            <Layout className="w-5 h-5 mr-2 text-blue-500" /> ClickUp Integration
                          </h3>
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-100">
                            {listDetails.type === 'folder' ? 'Folder Sync' : 'List Sync'}
                          </span>
                        </div>

                        <div className="space-y-4 flex-1">
                          <div className="flex items-center justify-between py-3 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-500">{listDetails?.type === 'folder' ? 'Folder Name' : 'List Name'}</span>
                            <span className="text-sm font-semibold text-gray-900">{listDetails?.name || 'Loading...'}</span>
                          </div>
                          <div className="flex items-center justify-between py-3 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-500">Workspace ID</span>
                            <span className="text-xs font-mono font-medium text-gray-400">{listDetails?.id || id}</span>
                          </div>
                          <div className="flex items-center justify-between py-3 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-500">Live Task Feed</span>
                            <span className="text-sm font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-md">{clickupData?.formattedTasks?.length || 0} Total</span>
                          </div>

                          {/* Raw Status Breakdown */}
                          {clickupData?.formattedTasks && clickupData.formattedTasks.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-100">
                              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Status Breakdown</p>
                              <div className="grid grid-cols-1 gap-2">
                                {Object.entries(
                                  clickupData.formattedTasks.reduce((acc: any, t) => {
                                    const s = t.clickupStatus || 'No Status';
                                    acc[s] = (acc[s] || 0) + 1;
                                    return acc;
                                  }, {})
                                ).sort((a: any, b: any) => b[1] - a[1]).map(([status, count]: any) => (
                                  <div key={status} className="flex items-center justify-between text-[11px]">
                                    <span className="text-gray-500 font-bold truncate mr-2">{status}</span>
                                    <span className="font-black text-gray-900 bg-gray-50 px-1.5 py-0.5 rounded">{count}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-8">
                          <a
                            href={listDetails?.type === 'folder'
                              ? `https://app.clickup.com/${listDetails?.space?.id || ''}/v/o/f/${listDetails?.id || id}`
                              : `https://app.clickup.com/${listDetails?.space?.id || ''}/v/l/li/${listDetails?.id || id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center px-4 py-3 bg-gray-900 text-white text-sm font-semibold tracking-wide rounded-xl hover:bg-black transition-all shadow-md shadow-gray-200 active:scale-95"
                          >
                            <ExternalLink className="w-4 h-4 mr-2" /> Open in ClickUp
                          </a>
                        </div>
                      </div>

                      {/* Small Live Preview of Latest Tasks */}
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Latest Content Updates</h4>
                        <div className="space-y-3">
                          {clickupData?.formattedTasks.slice(0, 3).map(task => (
                            <div key={task.id} className="flex items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center mr-3 ${task.title.toLowerCase().includes('reel') ? 'bg-purple-100 text-purple-600' : task.title.toLowerCase().includes('shoot') ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                                {task.title.toLowerCase().includes('reel') ? <Video size={14} /> : task.title.toLowerCase().includes('shoot') ? <Camera size={14} /> : <MessageSquare size={14} />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-black text-gray-900 truncate">{task.title}</p>
                                <p className="text-[10px] font-bold text-gray-400 uppercase">{task.status}</p>
                              </div>
                            </div>
                          ))}
                          {(!clickupData?.formattedTasks || clickupData.formattedTasks.length === 0) && (
                            <p className="text-xs text-gray-400 font-bold text-center py-4">No tasks found in this list</p>
                          )}
                          <button onClick={() => setActiveTab('Posts')} className="w-full py-2 text-[10px] font-black uppercase text-blue-600 tracking-widest hover:bg-blue-50 rounded-lg transition-all">
                            View All Tasks →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* POSTS TAB */}
                {activeTab === 'Posts' && (
                  <div className="space-y-6">
                    {/* Month/Year Filter Selection */}
                    <div className="flex overflow-x-auto pb-2 mb-4 no-scrollbar space-x-2">
                      <button
                        onClick={() => setMonthFilter('All')}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${monthFilter === 'All' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white text-gray-400 border border-gray-100 hover:border-blue-200'}`}
                      >
                        All Time
                      </button>
                      {availableMonths.map(month => (
                        <button
                          key={month}
                          onClick={() => setMonthFilter(month)}
                          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${monthFilter === month ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white text-gray-400 border border-gray-100 hover:border-blue-200'}`}
                        >
                          {month}
                        </button>
                      ))}
                    </div>

                    {/* Status Filter Bar - Premium Custom UI */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white px-8 py-5 rounded-[2.5rem] border border-gray-100 shadow-xl shadow-blue-500/5 relative">
                      <div className="flex items-center mb-4 sm:mb-0">
                        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-2.5 rounded-2xl mr-4 shadow-lg shadow-blue-200">
                          <Filter className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <span className="text-base font-black text-gray-900 block leading-tight">Content Pipeline</span>
                          <span className="text-[10px] text-blue-500 font-bold uppercase tracking-widest mt-0.5 block">Live Workflow Tracker</span>
                        </div>
                      </div>

                      <div className="relative">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setIsFilterOpen(!isFilterOpen)}
                          className="flex items-center justify-between bg-gray-50/80 backdrop-blur-sm border border-gray-200 text-gray-900 text-xs font-black rounded-2xl pl-5 pr-4 py-3.5 hover:bg-white hover:border-blue-300 hover:shadow-lg hover:shadow-blue-500/10 transition-all min-w-[240px] text-left"
                        >
                          <span className="truncate mr-4">
                            {postFilter === 'All' ? 'All Pipeline Stages' : capitalize(postFilter)}
                          </span>
                          <div className={`transition-transform duration-300 ${isFilterOpen ? 'rotate-180' : ''}`}>
                            <Layout size={14} className={isFilterOpen ? 'text-blue-500' : 'text-gray-400'} />
                          </div>
                        </motion.button>

                        <AnimatePresence>
                          {isFilterOpen && (
                            <>
                              <div
                                className="fixed inset-0 z-30"
                                onClick={() => setIsFilterOpen(false)}
                              />
                              <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                transition={{ type: "spring", damping: 20, stiffness: 300 }}
                                className="absolute right-0 top-full mt-3 w-72 bg-white/95 backdrop-blur-xl border border-gray-100 rounded-3xl shadow-2xl shadow-blue-900/10 z-40 overflow-hidden py-3"
                              >
                                <div className="px-4 py-2 border-b border-gray-50 mb-2">
                                  <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Select Layout Stage</span>
                                </div>
                                <div className="max-h-[400px] overflow-y-auto custom-scrollbar px-2">
                                  {statusOptions.map((status) => {
                                    const count = status === 'All'
                                      ? clickupData?.formattedTasks.filter(isPost).length
                                      : clickupData?.formattedTasks.filter(t => isPost(t) && t.status.toLowerCase() === status.toLowerCase()).length;

                                    return (
                                      <motion.button
                                        key={status}
                                        whileHover={{ x: 4, backgroundColor: 'rgba(59, 130, 246, 0.05)' }}
                                        onClick={() => {
                                          setPostFilter(status);
                                          setIsFilterOpen(false);
                                        }}
                                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors group ${postFilter === status ? 'bg-blue-50/50' : ''
                                          }`}
                                      >
                                        <span className={`text-[11px] font-black ${postFilter === status ? 'text-blue-600' : 'text-gray-600'
                                          }`}>
                                          {status === 'All' ? 'View All Stages' : capitalize(status)}
                                        </span>
                                        {count !== undefined && count > 0 && (
                                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${postFilter === status ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
                                            }`}>
                                            {count}
                                          </span>
                                        )}
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {displayPosts.map(post => <DeliverableCard key={post.id} item={post} type="post" variant="list" />)}
                      {displayPosts.length === 0 && (
                        <div className="col-span-1 p-20 text-center bg-gray-50/50 rounded-[2rem] border border-gray-100">
                          <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No posts scripted yet.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* REELS TAB */}
                {activeTab === 'Reels' && (
                  <div className="space-y-6">
                    {/* Month/Year Filter Selection */}
                    <div className="flex overflow-x-auto pb-2 mb-4 no-scrollbar space-x-2">
                      <button
                        onClick={() => setMonthFilter('All')}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${monthFilter === 'All' ? 'bg-purple-600 text-white shadow-lg shadow-purple-200' : 'bg-white text-gray-400 border border-gray-100 hover:border-purple-200'}`}
                      >
                        All History
                      </button>
                      {availableMonths.map(month => (
                        <button
                          key={month}
                          onClick={() => setMonthFilter(month)}
                          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${monthFilter === month ? 'bg-purple-600 text-white shadow-lg shadow-purple-200' : 'bg-white text-gray-400 border border-gray-100 hover:border-purple-200'}`}
                        >
                          {month}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {displayReels.map(reel => <DeliverableCard key={reel.id} item={reel} type="reel" variant="list" />)}
                      {displayReels.length === 0 && (
                        <div className="col-span-1 p-20 text-center bg-gray-50/50 rounded-[2rem] border border-gray-100">
                          <Video className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No reels scripted yet.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SHOOTS TAB */}
                {activeTab === 'Shoots' && (
                  <div className="space-y-6">
                    {/* Month/Year Filter Selection */}
                    <div className="flex overflow-x-auto pb-2 mb-4 no-scrollbar space-x-2">
                      <button
                        onClick={() => setMonthFilter('All')}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${monthFilter === 'All' ? 'bg-orange-600 text-white shadow-lg shadow-orange-200' : 'bg-white text-gray-400 border border-gray-100 hover:border-orange-200'}`}
                      >
                        All Events
                      </button>
                      {availableMonths.map(month => (
                        <button
                          key={month}
                          onClick={() => setMonthFilter(month)}
                          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${monthFilter === month ? 'bg-orange-600 text-white shadow-lg shadow-orange-200' : 'bg-white text-gray-400 border border-gray-100 hover:border-orange-200'}`}
                        >
                          {month}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {displayShoots.map(shoot => <DeliverableCard key={shoot.id} item={shoot} type="shoot" variant="list" />)}
                      {displayShoots.length === 0 && (
                        <div className="col-span-1 p-20 text-center bg-gray-50/50 rounded-[2rem] border border-gray-100">
                          <Camera className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No shoots scheduled yet.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ADD-ONS TAB */}
                {activeTab === 'Add-ons' && (
                  <div className="p-20 text-center bg-white rounded-3xl border border-gray-100 shadow-sm">
                    <Layout className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Add-ons Store Coming Soon</p>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Contract History Modal */}
      <AnimatePresence>
        {isHistoryModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight flex items-center">
                    <History className="w-5 h-5 mr-2 text-blue-500" /> Contract History
                  </h2>
                  <p className="text-xs text-gray-500 mt-1 font-medium">Record of previous contracts and renewals.</p>
                </div>
                <button
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-8 overflow-y-auto bg-gray-50/30 flex-1">
                {!meta.contractHistory || meta.contractHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <History className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No past contracts found</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {meta.contractHistory.map((record, index) => (
                      <div key={index} className="bg-white border text-left border-gray-100 p-5 rounded-2xl shadow-sm flex items-center justify-between relative overflow-hidden">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500"></div>
                        <div className="pl-2">
                          <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Contract Period</p>
                          <p className="text-sm font-bold text-gray-900">
                            {format(parseISO(record.startDate), 'MMM dd, yyyy')} — {format(parseISO(record.endDate), 'MMM dd, yyyy')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Duration</p>
                          <p className="text-sm font-bold text-gray-700">{record.duration} days</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Renewed On</p>
                          <p className="text-sm font-bold text-gray-700">{format(parseISO(record.renewalDate), 'MMM dd, yyyy')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
};
