import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, User, Briefcase, CreditCard, FileText, FileSignature,
  Edit2, Plus, Building2, MapPin, Phone, Mail, Globe, Instagram,
  Facebook, X, Calendar, CheckCircle, Clock, XCircle, Layout,
  ChevronRight, MessageSquare, ExternalLink, Zap, Info, Video, Trash2, ChevronDown
} from 'lucide-react';
import {
  getClientMasterById, getServicesByClient, getPaymentsByClient, getQuotationsByClient,
  getContractsByClient, createService, updateService, updateClientMaster,
  createContract, updateContract, getAllServices, deleteService
} from '../services/crmService';
import { getClientTasks } from '../services/clickupService';
import { ClientMaster, ServiceRecord, PaymentRecord, QuotationRecord, ContractDocument, Task } from '../types';
import { format, startOfWeek, endOfWeek } from 'date-fns';
import { ClickUpWorkspaceView } from '../components/crm/ClickUpWorkspaceView';
import { QuotationModal, PaymentModal, ContractModal } from '../components/crm';
import { DeliverableCard } from '../components/DeliverableCard';

const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
};

interface ServiceModalProps {
  isOpen: boolean;
  clientId: string;
  onClose: () => void;
  onSave: () => void;
  initialData?: ServiceRecord | null;
}

const ServiceModal = ({ isOpen, clientId, onClose, onSave, initialData }: ServiceModalProps) => {
  const [formData, setFormData] = useState<Partial<ServiceRecord>>({
    clientId,
    serviceName: '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(new Date().setMonth(new Date().getMonth() + 1)), 'yyyy-MM-dd'),
    amount: 0,
    billingCycle: 'Monthly',
    status: 'Active',
    clickupListId: '',
    assignedTeamMember: '',
    notes: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        clientId,
        serviceName: '',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(new Date(new Date().setMonth(new Date().getMonth() + 1)), 'yyyy-MM-dd'),
        amount: 0,
        billingCycle: 'Monthly',
        status: 'Active',
        clickupListId: '',
        assignedTeamMember: '',
        notes: ''
      });
    }
  }, [initialData, clientId, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("SUBMITTING SERVICE:", formData);
    setIsSaving(true);
    try {
      if (initialData?.id) {
        await updateService(initialData.id, formData as any);
        alert("Service updated successfully!");
      } else {
        console.log("SERVICE_MODAL: Calling createService with:", formData);
        const newId = await createService(formData as any);
        console.log("SERVICE_MODAL_SUCCESS: New Service ID =", newId);
        alert("Success! Project / Service added to database.");
      }
      onSave();
      onClose();
    } catch (err: any) {
      console.error("SERVICE MODAL ERROR:", err);
      alert(`Oops! Something went wrong: ${err.message || 'Unknown error'}`);
      onSave();
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-bold text-gray-900 tracking-tight">{initialData ? 'Edit Service' : 'Create New Service'}</h2>
            <p className="text-xs text-gray-500 mt-1 font-medium">{initialData ? 'Update service details and configuration.' : 'Add a new monthly project or service entry.'}</p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:bg-gray-50 rounded-full transition-colors"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-8 overflow-y-auto bg-gray-50/30">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-700 mb-1 block">Service Name (e.g. Social Media Management) *</label>
              <input required value={formData.serviceName} onChange={e => setFormData({ ...formData, serviceName: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">Start Date *</label>
              <input type="date" required value={formData.startDate} onChange={e => setFormData({ ...formData, startDate: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">End Date *</label>
              <input type="date" required value={formData.endDate} onChange={e => setFormData({ ...formData, endDate: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">Amount (₹) *</label>
              <input
                type="number"
                required
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">Billing Cycle</label>
              <select value={formData.billingCycle} onChange={e => setFormData({ ...formData, billingCycle: e.target.value as any })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm">
                <option value="Monthly">Monthly Recurring</option>
                <option value="Quarterly">Quarterly</option>
                <option value="6 Months">6 Months</option>
                <option value="Yearly">Yearly</option>
                <option value="One Time">One-Time Project</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-700 mb-1 block">ClickUp Workspace ID (Optional)</label>
              <input value={formData.clickupListId} onChange={e => setFormData({ ...formData, clickupListId: e.target.value })} placeholder="e.g. 90020303039" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-mono text-blue-600 focus:ring-2 focus:ring-blue-500/20" />
              <p className="text-[10px] text-gray-500 mt-1">Linking a ClickUp ID will automatically pull tasks (Posts, Reels, Shoots) into this service.</p>
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-700 mb-1 block">Internal Notes</label>
              <textarea value={formData.notes || ''} onChange={e => setFormData({ ...formData, notes: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" rows={3}></textarea>
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-5 py-2 mr-3 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-100">Cancel</button>
            <button type="submit" disabled={isSaving} className="px-6 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700">{isSaving ? 'Saving...' : (initialData ? 'Update Service' : 'Create Service')}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

interface ClientModalProps {
  isOpen: boolean;
  initialData: ClientMaster;
  onClose: () => void;
  onSave: () => void;
}

const ClientModal = ({ isOpen, initialData, onClose, onSave }: ClientModalProps) => {
  const [formData, setFormData] = useState<Partial<ClientMaster>>(initialData);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setFormData(initialData);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateClientMaster(initialData.id, formData);
      onSave();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-bold text-gray-900 tracking-tight">Edit Client Profile</h2>
            <p className="text-xs text-gray-500 mt-1 font-medium">Update core brand information and integrations.</p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:bg-gray-50 rounded-full transition-colors"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-8 overflow-y-auto bg-gray-50/30">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-700 mb-1 block">Company / Brand Name *</label>
              <input required value={formData.company} onChange={e => setFormData({ ...formData, company: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">Primary Contact Name *</label>
              <input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">Status</label>
              <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as any })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-white">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">Email</label>
              <input type="email" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">Phone</label>
              <input value={formData.phone || ''} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-700 mb-1 block flex items-center">
                <MessageSquare className="w-3 h-3 mr-1 text-blue-600" /> Master ClickUp Workspace ID (Optional)
              </label>
              <input value={formData.clickupListId || ''} onChange={e => setFormData({ ...formData, clickupListId: e.target.value })} placeholder="e.g. 90020303039" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-mono text-blue-600 focus:ring-2 focus:ring-blue-500/20" />
              <p className="text-[10px] text-gray-500 mt-1">This will be used as the default ClickUp view for this client.</p>
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-5 py-2 mr-3 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-100">Cancel</button>
            <button type="submit" disabled={isSaving} className="px-6 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700">{isSaving ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export const ClientDetail = () => {
  const { id: rawId } = useParams<{ id: string }>();
  const id = rawId?.trim();
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<ClientMaster | null>(null);

  // Data States
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [contracts, setContracts] = useState<ContractDocument[]>([]);
  const [approvedTasks, setApprovedTasks] = useState<Task[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);

  const [activeTab, setActiveTab] = useState<'Profile' | 'Services' | 'ClickUp' | 'Payments' | 'Quotations' | 'Contracts'>('Profile');
  const [expandedServiceId, setExpandedServiceId] = useState<string | null>(null);
  const [serviceSubTab, setServiceSubTab] = useState<'Execution' | 'Financials' | 'Documents'>('Execution');

  const fetchApprovedTasks = async () => {
    const listId = client?.clickupListId || services.find(s => s.clickupListId)?.clickupListId;
    if (!listId) return;

    setIsLoadingTasks(true);
    try {
      const { formattedTasks } = await getClientTasks(listId);
      const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

      const approved = formattedTasks.filter(t => {
        const s = t.status.toLowerCase();
        const isApproved = ['approved', 'scheduled', 'published', 'posted', 'completed', 'closed'].some(stat => s.includes(stat));
        if (!isApproved) return false;

        if (!t.dueDate) return false;
        const due = new Date(t.dueDate);
        return due >= weekStart && due <= weekEnd;
      });
      console.log(`[Approved Data] Client: ${client?.company || 'Unknown'}, List: ${listId}, Found: ${approved.length}`, approved);
      setApprovedTasks(approved);
    } catch (err) {
      console.error("Error fetching approved tasks:", err);
    } finally {
      setIsLoadingTasks(false);
    }
  };

  useEffect(() => {
    if ((activeTab === 'ClickUp' || activeTab === 'Services') && client?.id) {
      fetchApprovedTasks();
    }
  }, [activeTab, client?.id]);
  const [preSelectedServiceId, setPreSelectedServiceId] = useState<string | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRecord | null>(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isQuotModalOpen, setIsQuotModalOpen] = useState(false);
  const [editingQuot, setEditingQuot] = useState<QuotationRecord | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<ContractDocument | null>(null);

  const fetchClientData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const c = await getClientMasterById(id);
      if (c) setClient(c);

      // Robust individual fetches to prevent one failure from blocking everything
      try {
        const svcs = await getServicesByClient(id);
        const sortedSvcs = svcs.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        setServices(sortedSvcs);
        console.log(`FETCH_SUCCESS: Services (${sortedSvcs.length})`);
      } catch (e) {
        console.error("FETCH_ERROR (Services):", e);
      }

      try {
        const pymts = await getPaymentsByClient(id);
        setPayments(pymts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()));
        console.log(`FETCH_SUCCESS: Payments`);
      } catch (e) {
        console.error("FETCH_ERROR (Payments):", e);
      }

      try {
        const quots = await getQuotationsByClient(id);
        setQuotations(quots.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()));
        console.log(`FETCH_SUCCESS: Quotations`);
      } catch (e) {
        console.error("FETCH_ERROR (Quotations):", e);
      }

      try {
        const cntrts = await getContractsByClient(id);
        setContracts(cntrts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()));
        console.log(`FETCH_SUCCESS: Contracts`);
      } catch (e) {
        console.error("FETCH_ERROR (Contracts):", e);
      }

    } catch (e) {
      console.error("CRITICAL_FETCH_ERROR:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteService = async (serviceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this service? This action cannot be undone.")) {
      try {
        await deleteService(serviceId);
        fetchClientData();
      } catch (err) {
        console.error("Error deleting service:", err);
        alert("Failed to delete service.");
      }
    }
  };

  useEffect(() => {
    fetchClientData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-900">Client Not Found</h2>
        <Link to="/clients" className="text-blue-600 mt-4 inline-block hover:underline">Return to Clients</Link>
      </div>
    );
  }

  const getQuotStatusBadge = (status: string) => {
    switch (status) {
      case 'Approved':
        return <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center"><CheckCircle size={10} className="mr-1" /> Approved</span>;
      case 'Sent':
        return <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center"><Clock size={10} className="mr-1" /> Sent</span>;
      case 'Rejected':
        return <span className="bg-red-100 text-red-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center"><XCircle size={10} className="mr-1" /> Rejected</span>;
      default:
        return <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider">Draft</span>;
    }
  };

  const tabs = [
    { id: 'Profile', label: 'Client Profile', icon: User },
    { id: 'Services', label: 'Services & Projects', icon: Briefcase },
    ...(client?.clickupListId ? [{ id: 'ClickUp', label: 'ClickUp Workspace', icon: Layout }] : []),
    { id: 'Payments', label: 'Financial History', icon: CreditCard },
    { id: 'Quotations', label: 'Quotations', icon: FileText }
  ];

  return (
    <motion.div initial="hidden" animate="visible" variants={containerVariants} className="space-y-8 max-w-[1200px] mx-auto pb-20">

      {/* Top Header */}
      <div className="flex items-start space-x-6">
        <Link to="/clients" className="mt-1 p-2 bg-white border border-gray-100 rounded-full text-gray-400 hover:text-blue-600 hover:border-blue-100 transition-all shadow-sm hover:shadow-md active:scale-95">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight flex items-center">
            {client.company}
            <span className={`ml-4 inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${client.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
              <div className={`w-1.5 h-1.5 rounded-full mr-2 ${client.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
              {client.status || 'Active'}
            </span>
          </h1>
          <p className="text-sm text-gray-500 font-medium flex items-center mt-1">
            {client.name} • Client Master Record
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto pb-2 border-b border-gray-100 space-x-8">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 pb-4 border-b-2 font-bold text-sm transition-all whitespace-nowrap ${isActive
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300'
                }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* Approved Deliverables Section (Visible in Services & ClickUp) */}
          <AnimatePresence>
            {(activeTab === 'Services' || activeTab === 'ClickUp') && approvedTasks.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mb-12 bg-white p-10 rounded-[3rem] border-2 border-indigo-50 shadow-2xl shadow-indigo-500/5 relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Zap size={140} className="text-indigo-600" />
                </div>

                <div className="flex items-center justify-between mb-10 relative z-10">
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center uppercase">
                      <CheckCircle className="mr-3 text-emerald-500" size={28} />
                      Approved Thursday Deliverables
                    </h2>
                    <p className="text-gray-500 font-medium mt-1">Real-time "Approved" status tasks from ClickUp Workspace for this week.</p>
                  </div>
                  <div className="bg-indigo-600 text-white px-6 py-3 rounded-2xl shadow-xl shadow-indigo-100 flex flex-col items-center justify-center min-w-[100px]">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-80">Total</span>
                    <span className="text-2xl font-black">{approvedTasks.length}</span>
                  </div>
                </div>

                {/* Simplified Titles List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 p-8 bg-gray-50/50 rounded-[2rem] border border-gray-100/50 relative z-10">
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black uppercase text-blue-500 tracking-[0.2em] flex items-center">
                      <MessageSquare size={14} className="mr-2" />
                      Approved Posts Titles
                    </h4>
                    <div className="space-y-2">
                      {approvedTasks.filter(t => !t.title.toLowerCase().includes('reel')).map(t => (
                        <div key={t.id} className="text-sm font-black text-gray-700 flex items-start group/title">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 mr-3 group-hover/title:scale-150 transition-transform" />
                          {t.title}
                        </div>
                      ))}
                      {approvedTasks.filter(t => !t.title.toLowerCase().includes('reel')).length === 0 && (
                        <p className="text-[10px] text-gray-400 italic font-medium">No approved posts found for this cycle.</p>
                      )}
                    </div>
                  </div>
                  <div className="space-y-4 border-l border-gray-100 pl-8">
                    <h4 className="text-[10px] font-black uppercase text-purple-500 tracking-[0.2em] flex items-center">
                      <Video size={14} className="mr-2" />
                      Approved Reels Titles
                    </h4>
                    <div className="space-y-2">
                      {approvedTasks.filter(t => t.title.toLowerCase().includes('reel')).map(t => (
                        <div key={t.id} className="text-sm font-black text-gray-700 flex items-start group/title">
                          <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 mr-3 group-hover/title:scale-150 transition-transform" />
                          {t.title}
                        </div>
                      ))}
                      {approvedTasks.filter(t => t.title.toLowerCase().includes('reel')).length === 0 && (
                        <p className="text-[10px] text-gray-400 italic font-medium">No approved reels found for this cycle.</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
                  {approvedTasks.map((task) => (
                    <DeliverableCard
                      key={task.id}
                      item={task}
                      type={task.title.toLowerCase().includes('reel') ? 'reel' : 'post'}
                      variant="card"
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PROFILE TAB */}
          {activeTab === 'Profile' && (
            <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-8 pb-8 border-b border-gray-50">
                <h2 className="text-xl font-bold text-gray-900">Core Information</h2>
                <button
                  onClick={() => setIsClientModalOpen(true)}
                  className="flex items-center px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-100 transition-colors"
                >
                  <Edit2 className="w-3 h-3 mr-2" /> Edit Details
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                <div className="space-y-6">
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-1">Company / Brand</p>
                    <p className="text-base font-bold text-gray-900 flex items-center"><Building2 className="w-4 h-4 mr-2 text-blue-500" /> {client.company}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-1">Key Contact</p>
                    <p className="text-base font-bold text-gray-900 flex items-center"><User className="w-4 h-4 mr-2 text-emerald-500" /> {client.name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-1">Email Data</p>
                    <p className="text-sm font-medium text-gray-600 flex items-center"><Mail className="w-4 h-4 mr-2 text-gray-400" /> {client.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-1">Phone Number</p>
                    <p className="text-sm font-medium text-gray-600 flex items-center"><Phone className="w-4 h-4 mr-2 text-gray-400" /> {client.phone || 'N/A'}</p>
                  </div>
                </div>

                <div className="bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Physical Address</p>
                  {client.address ? (
                    <div className="space-y-2 text-sm font-medium text-gray-600">
                      <p className="font-bold text-gray-900">{client.address.businessName || client.company}</p>
                      <p className="flex items-start mt-2">
                        <MapPin className="w-4 h-4 mr-2 mt-0.5 text-gray-400 shrink-0" />
                        <span>
                          {client.address.streetAddress}<br />
                          {client.address.city}, {client.address.state} {client.address.pincode}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">No address provided.</p>
                  )}
                </div>
              </div>

              <div className="mb-8">
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Digital Presence</p>
                <div className="flex flex-wrap gap-4">
                  {client.socialLinks?.website && (
                    <a href={client.socialLinks.website} target="_blank" rel="noreferrer" className="flex items-center px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all">
                      <Globe className="w-4 h-4 mr-2 text-blue-500" /> {client.socialLinks.website}
                    </a>
                  )}
                  {client.socialLinks?.instagram && (
                    <a href={`https://instagram.com/${client.socialLinks.instagram}`} target="_blank" rel="noreferrer" className="flex items-center px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-600 hover:text-pink-600 hover:border-pink-200 transition-all">
                      <Instagram className="w-4 h-4 mr-2 text-pink-500" /> {client.socialLinks.instagram}
                    </a>
                  )}
                  {client.socialLinks?.facebook && (
                    <div className="flex items-center px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-600">
                      <Facebook className="w-4 h-4 mr-2 text-blue-600" /> Linked
                    </div>
                  )}
                </div>
                {!client.socialLinks?.website && !client.socialLinks?.instagram && !client.socialLinks?.facebook && (
                  <p className="text-sm text-gray-500 italic">No social links configured.</p>
                )}
              </div>

              {client.notes && (
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-2">Internal Notes</p>
                  <p className="text-sm font-medium text-gray-600 whitespace-pre-wrap">{client.notes}</p>
                </div>
              )}

              {client.clickupListId && (
                <div className="mt-10 pt-10 border-t border-gray-50">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em]">Quick Access Workspace</h2>
                    <a href={`https://app.clickup.com/v/l/li/${client.clickupListId}`} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-blue-600 hover:underline flex items-center">
                      Open in ClickUp <ExternalLink size={10} className="ml-1" />
                    </a>
                  </div>
                  <div className="p-6 bg-blue-50/50 rounded-3xl border border-blue-100/50">
                    <p className="text-xs font-medium text-blue-600 mb-4">You have a master ClickUp project linked. View it in the dedicated <b>ClickUp Tab</b> for full details.</p>
                    <button onClick={() => setActiveTab('ClickUp')} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-md hover:bg-blue-700 transition-colors">Open ClickUp Tab</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CLICKUP TAB */}
          {activeTab === 'ClickUp' && client?.clickupListId && (
            <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex justify-between items-center mb-8 pb-8 border-b border-gray-50">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">ClickUp Workspace</h2>
                  <p className="text-xs text-gray-500 mt-1 font-medium italic">Real-time sync with ClickUp Folder/List: {client.clickupListId}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <button onClick={() => setIsClientModalOpen(true)} className="flex items-center px-4 py-2 bg-gray-50 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-100 transition-colors">
                    <Edit2 className="w-3 h-3 mr-2" /> Change ID
                  </button>
                  <a href={`https://app.clickup.com/v/l/li/${client.clickupListId}`} target="_blank" rel="noreferrer" className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                    View in ClickUp <ExternalLink size={12} className="ml-2" />
                  </a>
                </div>
              </div>
              <div className="border-t border-gray-50 bg-gray-50/30">
                <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-100/50 overflow-hidden">
                  <ClickUpWorkspaceView listId={client.clickupListId} />
                </div>
              </div>
            </div>
          )}

          {/* SERVICES & PROJECTS TAB - The Primary Operational Hub */}
          {activeTab === 'Services' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">Services & Projects</h2>
                  <p className="text-xs text-gray-500 mt-1 font-medium italic">Everything is linked to a Project/Retainer for traceability.</p>
                </div>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={fetchClientData}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all active:rotate-180 duration-500"
                    title="Refresh Data"
                  >
                    <Clock size={18} />
                  </button>
                  <button onClick={() => { setEditingService(null); setIsServiceModalOpen(true); }} className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">
                    <Plus className="w-3 h-3 mr-2" /> New Project / Service
                  </button>
                </div>
              </div>

              {services.length === 0 ? (
                <div className="text-center py-24 bg-white rounded-[2.5rem] border border-gray-100 shadow-sm">
                  <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-gray-900 mb-2">No projects started yet</h3>
                  <p className="text-sm text-gray-500 max-w-sm mx-auto tracking-tight">Create a service entry to link ClickUp tasks, billing, and contracts.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {services.map(service => {
                    const isExpanded = expandedServiceId === service.id;
                    const servicePayments = payments.filter(p => p.serviceId === service.id);
                    const totalPaid = servicePayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
                    const remainingBalance = service.amount - totalPaid;

                    return (
                      <div key={service.id} className={`bg-white rounded-[2.5rem] shadow-sm border transition-all overflow-hidden ${isExpanded ? 'border-blue-200 ring-4 ring-blue-50/50' : 'border-gray-100'}`}>
                        {/* SERVICE HEADER (Always Visible) */}
                        <div
                          onClick={() => setExpandedServiceId(isExpanded ? null : service.id)}
                          className={`px-8 py-6 flex items-center justify-between cursor-pointer group hover:bg-gray-50/50 transition-colors ${isExpanded ? 'bg-blue-50/30 border-b border-blue-50' : ''}`}
                        >
                          <div className="flex items-center space-x-6">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border transition-all ${isExpanded ? 'bg-blue-600 border-blue-600 text-white rotate-90' : 'bg-gray-100 border-gray-100 text-gray-400 group-hover:border-blue-200 group-hover:text-blue-600'}`}>
                              {isExpanded ? <ChevronRight size={24} /> : <Briefcase size={20} />}
                            </div>
                            <div>
                              <div className="flex items-center space-x-3 mb-1">
                                <h3 className="text-lg font-bold text-gray-900 tracking-tight">{service.serviceName}</h3>
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${service.status === 'Active' ? 'bg-emerald-100 text-emerald-700' :
                                  service.status === 'Completed' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                                  }`}>
                                  {service.status}
                                </span>
                              </div>
                              <p className="text-xs text-gray-500 font-medium tracking-wide">
                                {format(new Date(service.startDate), 'MMM dd')} — {format(new Date(service.endDate), 'MMM dd, yyyy')} • ₹{service.amount.toLocaleString()} ({service.billingCycle})
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-1">
                              <button
                                onClick={(e) => { e.stopPropagation(); setEditingService(service); setIsServiceModalOpen(true); }}
                                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-white rounded-xl transition-all active:scale-95"
                                title="Edit Service"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={(e) => handleDeleteService(service.id, e)}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-white rounded-xl transition-all active:scale-95"
                                title="Delete Service"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                            <div className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${isExpanded ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-blue-600 bg-blue-50 group-hover:bg-blue-600 group-hover:text-white'}`}>
                              {isExpanded ? 'Close Command' : 'Open Workspace'}
                            </div>
                          </div>
                        </div>

                        {/* EXPANDED PROJECT COMMAND CENTER */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="bg-white overflow-hidden"
                            >
                              <div className="p-1 border-b border-gray-100 bg-gray-50/50 flex items-center px-10 space-x-8">
                                <button
                                  onClick={() => setServiceSubTab('Execution')}
                                  className={`py-4 text-xs font-bold uppercase tracking-widest transition-all border-b-2 ${serviceSubTab === 'Execution' ? 'text-blue-600 border-blue-600' : 'text-gray-400 border-transparent hover:text-gray-600'}`}
                                >
                                  Content & execution (clickup)
                                </button>
                                <button
                                  onClick={() => setServiceSubTab('Financials')}
                                  className={`py-4 text-xs font-bold uppercase tracking-widest transition-all border-b-2 ${serviceSubTab === 'Financials' ? 'text-blue-600 border-blue-600' : 'text-gray-400 border-transparent hover:text-gray-600'}`}
                                >
                                  Financial Ledger
                                </button>
                                <button
                                  onClick={() => setServiceSubTab('Documents')}
                                  className={`py-4 text-xs font-bold uppercase tracking-widest transition-all border-b-2 ${serviceSubTab === 'Documents' ? 'text-blue-600 border-blue-600' : 'text-gray-400 border-transparent hover:text-gray-600'}`}
                                >
                                  Documents & Contracts
                                </button>
                              </div>

                              <div className="p-10">
                                {serviceSubTab === 'Execution' && (
                                  <>
                                    {service.clickupListId ? (
                                      <div className="-mx-10 -my-10">
                                        <ClickUpWorkspaceView listId={service.clickupListId} />
                                      </div>
                                    ) : (
                                      <div className="text-center py-16 bg-gray-50/50 rounded-[2rem] border border-gray-100 border-dashed">
                                        <Layout className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <h4 className="text-lg font-bold text-gray-900 mb-1">No ClickUp Project Linked</h4>
                                        <p className="text-sm text-gray-500 mb-6 max-w-xs mx-auto">Track real-time Posts, Reels, and Shoots for this specific project.</p>
                                        <button
                                          onClick={() => { setEditingService(service); setIsServiceModalOpen(true); }}
                                          className="text-xs font-bold text-blue-600 bg-white px-6 py-3 rounded-xl border border-gray-200 shadow-sm hover:border-blue-300 transition-all hover:scale-105 active:scale-95"
                                        >
                                          Connect Project Folder
                                        </button>
                                      </div>
                                    )}
                                  </>
                                )}

                                {serviceSubTab === 'Financials' && (
                                  <div className="space-y-6">
                                    <div className="flex items-center justify-between mb-6">
                                      <h4 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Project Financials</h4>
                                      <button
                                        onClick={() => {
                                          setEditingPayment(null);
                                          setPreSelectedServiceId(service.id);
                                          setIsPaymentModalOpen(true);
                                        }}
                                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-4 py-2 rounded-lg transition-colors"
                                      >
                                        + Record New Payment
                                      </button>
                                    </div>
                                    {servicePayments.length > 0 ? (
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {servicePayments.map(p => (
                                          <div key={p.id} className="p-6 rounded-2xl border border-gray-100 bg-gray-50/50 flex items-center justify-between group hover:bg-white hover:shadow-lg transition-all">
                                            <div>
                                              <div className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">{p.invoiceNumber}</div>
                                              <div className="text-sm font-bold text-gray-900">₹{(p.paidAmount || 0).toLocaleString()}</div>
                                              <div className="text-[8px] text-gray-400 mt-1 uppercase font-bold">{p.paymentDate ? format(new Date(p.paymentDate), 'MMM dd, yyyy') : 'No Date'}</div>
                                            </div>
                                            <div onClick={() => { setEditingPayment(p); setIsPaymentModalOpen(true); }} className="cursor-pointer">
                                              <div className="text-[10px] font-bold text-emerald-600 bg-emerald-100/50 px-2 py-1 rounded-md">PAID</div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                                        <CreditCard className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No payments recorded for this project</p>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {serviceSubTab === 'Documents' && (
                                  <div className="space-y-6">
                                    <div className="flex items-center justify-between mb-6">
                                      <h4 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Contracts & Legal</h4>
                                      <button
                                        onClick={() => {
                                          setEditingContract(null);
                                          setPreSelectedServiceId(service.id);
                                          setIsContractModalOpen(true);
                                        }}
                                        className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-4 py-2 rounded-lg transition-colors"
                                      >
                                        + Link New Contract
                                      </button>
                                    </div>
                                    {contracts.filter(c => c.serviceId === service.id).length > 0 ? (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {contracts.filter(c => c.serviceId === service.id).map(contract => (
                                          <div key={contract.id} className="p-6 bg-gray-50/50 rounded-2xl border border-gray-100 flex items-center justify-between group hover:bg-white hover:shadow-lg transition-all">
                                            <div className="flex items-center space-x-4">
                                              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                                                <FileSignature size={18} />
                                              </div>
                                              <div>
                                                <div className="font-bold text-gray-900 text-sm tracking-tight">Active Agreement</div>
                                                <div className="text-[10px] font-medium text-gray-500 mt-1 uppercase tracking-wide">
                                                  {contract.startDate ? format(new Date(contract.startDate), 'MMM dd, yy') : 'Start'} — {contract.endDate ? format(new Date(contract.endDate), 'MMM dd, yy') : 'End'}
                                                </div>
                                              </div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                              {contract.fileUrl && (
                                                <a href={contract.fileUrl} target="_blank" rel="noreferrer" className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-blue-600">
                                                  <Globe size={16} />
                                                </a>
                                              )}
                                              <button
                                                onClick={() => { setEditingContract(contract); setIsContractModalOpen(true); }}
                                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400"
                                              >
                                                <Edit2 size={16} />
                                              </button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                                        <FileSignature className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No contracts linked to this project</p>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS TAB - Grouped by Project/Service */}
          {activeTab === 'Payments' && (
            <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-8 pb-8 border-b border-gray-50">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">Financial History</h2>
                  <p className="text-xs text-gray-500 mt-1 font-medium tracking-wide italic">Grouped by Project / Retainer</p>
                </div>
                <button
                  onClick={() => { setEditingPayment(null); setIsPaymentModalOpen(true); }}
                  className="flex items-center px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200"
                >
                  <Plus className="w-4 h-4 mr-2" /> Log Payment
                </button>
              </div>

              {payments.length === 0 ? (
                <div className="text-center py-12">
                  <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No payments recorded</p>
                </div>
              ) : (
                <div className="space-y-12">
                  {/* Group payments by serviceId */}
                  {[...new Set(payments.map(p => p.serviceId))].map(serviceId => {
                    const serviceName = services.find(s => s.id === serviceId)?.serviceName || 'General / Unlinked';
                    const groupPayments = payments.filter(p => p.serviceId === serviceId);
                    const groupTotal = groupPayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);

                    return (
                      <div key={serviceId || 'general'} className="space-y-6">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                          <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em]">{serviceName}</h3>
                          <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest bg-gray-50 px-3 py-1 rounded-lg border border-gray-100">
                            Lifecycle Total: <span className="text-emerald-600 ml-1">₹{groupTotal.toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {groupPayments.map(payment => {
                            const isFullyPaid = payment.pendingAmount === 0;
                            return (
                              <div
                                key={payment.id}
                                onClick={() => { setEditingPayment(payment); setIsPaymentModalOpen(true); }}
                                className="p-6 bg-gray-50/50 hover:bg-gray-100/50 rounded-2xl border border-gray-100 cursor-pointer transition-all flex items-center justify-between group"
                              >
                                <div className="flex items-center space-x-4">
                                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${isFullyPaid ? 'bg-white text-emerald-600 border-emerald-100' : 'bg-white text-orange-600 border-orange-100'}`}>
                                    <CreditCard size={16} />
                                  </div>
                                  <div>
                                    <div className="font-bold text-gray-900 text-sm tracking-tight">{payment.invoiceNumber || 'No Invoice #'}</div>
                                    <div className="text-[10px] font-medium text-gray-500 mt-1 uppercase tracking-wide">
                                      {payment.paymentDate ? format(new Date(payment.paymentDate), 'MMM dd, yyyy') : 'No Date'} • {payment.paymentMode}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-black text-gray-900 text-sm">₹{(payment.paidAmount || 0).toLocaleString()}</div>
                                  <div className={`text-[8px] font-black uppercase tracking-widest mt-1 ${isFullyPaid ? 'text-emerald-600' : 'text-orange-600'}`}>
                                    {isFullyPaid ? 'Full Payment' : 'Partial'}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* QUOTATIONS TAB */}
          {activeTab === 'Quotations' && (
            <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-8 pb-8 border-b border-gray-50">
                <h2 className="text-xl font-bold text-gray-900">Quotations</h2>
                <button onClick={() => { setEditingQuot(null); setIsQuotModalOpen(true); }} className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">
                  <Plus className="w-3 h-3 mr-2" /> Generate Quotation
                </button>
              </div>

              {quotations.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No quotations generated</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {quotations.map(quote => (
                    <div key={quote.id} onClick={() => { setEditingQuot(quote); setIsQuotModalOpen(true); }} className="flex items-center justify-between p-6 bg-gray-50/50 hover:bg-gray-50 rounded-2xl border border-gray-100 cursor-pointer transition-colors group">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 shrink-0 border border-orange-100">
                          <FileText size={18} />
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 text-sm tracking-tight">{quote.quotationNumber}</div>
                          <div className="text-xs font-medium text-gray-500 mt-0.5">
                            {quote.services?.length || 0} items • Valid till: {format(new Date(quote.validTill), 'MMM dd, yyyy')}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-6">
                        <div className="text-right">
                          <div className="font-black text-gray-900 text-base">₹{quote.totalAmount?.toLocaleString()}</div>
                          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Total</div>
                        </div>
                        <div>
                          {getQuotStatusBadge(quote.status)}
                        </div>
                        <button className="text-blue-600 font-bold text-xs opacity-0 group-hover:opacity-100 transition-opacity">Edit</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </motion.div>
      </AnimatePresence>

      <ServiceModal
        isOpen={isServiceModalOpen}
        clientId={id!}
        onClose={() => { setIsServiceModalOpen(false); setEditingService(null); }}
        onSave={fetchClientData}
        initialData={editingService}
      />

      {client && (
        <ClientModal
          isOpen={isClientModalOpen}
          initialData={client}
          onClose={() => setIsClientModalOpen(false)}
          onSave={fetchClientData}
        />
      )}

      <QuotationModal
        isOpen={isQuotModalOpen}
        onClose={() => setIsQuotModalOpen(false)}
        onSave={fetchClientData}
        initialData={editingQuot}
        clients={client ? [client] : []}
        preSelectedClientId={client?.id}
      />

      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setPreSelectedServiceId(null);
        }}
        onSave={fetchClientData}
        initialData={editingPayment}
        clients={client ? [client] : []}
        preSelectedClientId={client?.id}
        preSelectedServiceId={preSelectedServiceId || undefined}
      />

      <ContractModal
        isOpen={isContractModalOpen}
        onClose={() => {
          setIsContractModalOpen(false);
          setPreSelectedServiceId(null);
        }}
        onSave={fetchClientData}
        initialData={editingContract}
        clients={client ? [client] : []}
        preSelectedClientId={client?.id}
        preSelectedServiceId={preSelectedServiceId || undefined}
      />
    </motion.div>
  );
};
