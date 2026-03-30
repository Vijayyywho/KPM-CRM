import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FileText, Plus, Search, TrendingUp,
    Download, Filter, AlertCircle, CheckCircle2, MoreHorizontal, Edit2,
    Calendar, User, ArrowUpRight, Clock, FileCheck, FileX
} from 'lucide-react';
import { InvoiceRecord, ClientMaster, ServiceRecord } from '../types';
import { getInvoices, getClientMasters, updateInvoice, createInvoice, getServicesByClient, getAgencySettings } from '../services/crmService';
import { format, parseISO, isAfter, addDays } from 'date-fns';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { AgencySettings } from '../types';

const InvoiceModal = ({ isOpen, onClose, onSave, onDownload, initialData, clients }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    onDownload?: (invoice: InvoiceRecord) => void;
    initialData: InvoiceRecord | null;
    clients: ClientMaster[];
}) => {
    const [formData, setFormData] = useState<Partial<InvoiceRecord>>({
        clientId: '',
        serviceId: '',
        serviceName: '',
        invoiceNumber: '',
        issueDate: format(new Date(), 'yyyy-MM-dd'),
        dueDate: format(addDays(new Date(), 7), 'yyyy-MM-dd'),
        totalAmount: 0,
        status: 'Due'
    });
    const [clientServices, setClientServices] = useState<ServiceRecord[]>([]);

    useEffect(() => {
        if (initialData) {
            setFormData(initialData);
        } else {
            const num = `KPM-${Math.floor(1000 + Math.random() * 9000)}`;
            setFormData(prev => ({ ...prev, invoiceNumber: num }));
        }
    }, [initialData]);

    useEffect(() => {
        if (formData.clientId) {
            getServicesByClient(formData.clientId).then(setClientServices);
        } else {
            setClientServices([]);
        }
    }, [formData.clientId]);

    const handleServiceChange = (serviceId: string) => {
        const service = clientServices.find(s => s.id === serviceId);
        if (service) {
            setFormData(prev => ({
                ...prev,
                serviceId,
                serviceName: service.serviceName,
                totalAmount: service.amount
            }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (initialData?.id) {
                await updateInvoice(initialData.id, formData);
            } else {
                await createInvoice(formData);
            }
            onSave();
            onClose();
        } catch (error: any) {
            console.error("Error saving invoice =", error);
            alert(`Error saving invoice: ${error.message || 'Unknown error'}`);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl">
                <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h2 className="text-xl font-black text-gray-900 tracking-tight">{initialData ? 'Edit Invoice' : 'Generate New Invoice'}</h2>
                    <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-colors text-gray-400"><FileX size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Select Client</label>
                            <select
                                required
                                value={formData.clientId}
                                onChange={e => setFormData({ ...formData, clientId: e.target.value, serviceId: '', serviceName: '', totalAmount: 0 })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none appearance-none"
                            >
                                <option value="">Choose a client...</option>
                                {clients.map(c => (
                                    <option key={c.id} value={c.id}>{c.company}</option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Select Service / Project</label>
                            <select
                                required
                                disabled={!formData.clientId}
                                value={formData.serviceId}
                                onChange={e => handleServiceChange(e.target.value)}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none appearance-none disabled:opacity-50"
                            >
                                <option value="">{formData.clientId ? 'Select a project...' : 'Select a client first'}</option>
                                {clientServices.map(s => (
                                    <option key={s.id} value={s.id}>{s.serviceName} (₹{s.amount})</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Invoice #</label>
                            <input
                                required
                                value={formData.invoiceNumber}
                                onChange={e => setFormData({ ...formData, invoiceNumber: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none"
                            />
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Amount (₹)</label>
                            <input
                                type="number"
                                required
                                value={formData.totalAmount}
                                onChange={e => setFormData({ ...formData, totalAmount: parseInt(e.target.value) || 0 })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none"
                            />
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Issue Date</label>
                            <input
                                type="date"
                                required
                                value={formData.issueDate}
                                onChange={e => setFormData({ ...formData, issueDate: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none"
                            />
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Due Date</label>
                            <input
                                type="date"
                                required
                                value={formData.dueDate}
                                onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Status</label>
                            <select
                                required
                                value={formData.status}
                                onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none appearance-none"
                            >
                                <option value="Due">Due</option>
                                <option value="Paid">Paid</option>
                            </select>
                        </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                        {initialData && onDownload && (
                            <button
                                type="button"
                                onClick={() => onDownload(initialData)}
                                className="flex-1 py-4 bg-blue-50 text-blue-600 rounded-2xl font-bold hover:bg-blue-100 transition-all flex items-center justify-center border-2 border-transparent hover:border-blue-200"
                            >
                                <Download size={20} className="mr-2" /> PDF
                            </button>
                        )}
                        <button type="button" onClick={onClose} className="flex-1 py-4 bg-gray-50 text-gray-500 rounded-2xl font-bold hover:bg-gray-100 transition-all">Cancel</button>
                        <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95">Save Invoice</button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};

export const Invoices = () => {
    const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
    const [clients, setClients] = useState<Record<string, ClientMaster>>({});
    const [allClientsRows, setAllClientsRows] = useState<ClientMaster[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<InvoiceRecord | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('All');
    const [agencySettings, setAgencySettings] = useState<AgencySettings | null>(null);

    useEffect(() => {
        fetchData();
        getAgencySettings().then(setAgencySettings);
    }, []);

    const fetchData = async () => {
        setIsLoading(true);

        try {
            const clientsData = await getClientMasters(false);
            setAllClientsRows(clientsData);
            const clientMap: Record<string, ClientMaster> = {};
            clientsData.forEach(c => clientMap[c.id] = c);
            setClients(clientMap);
        } catch (error) {
            console.error("Error fetching clients", error);
        }

        try {
            const invoicesData = await getInvoices(false);
            setInvoices(invoicesData);
        } catch (error) {
            console.error("Error fetching invoices", error);
        }

        setIsLoading(false);
    };

    const handleDownload = (invoice: InvoiceRecord) => {
        try {
            console.log("DOWNLOAD_CLICKED:", invoice.invoiceNumber);
            const client = clients[invoice.clientId];
            if (!client) {
                alert("Client data not found for ID: " + invoice.clientId);
                return;
            }
            generateInvoicePDF(invoice, client, agencySettings);
        } catch (error: any) {
            console.error("DOWNLOAD_ERROR:", error);
            alert("Download Logic Error: " + error.message);
        }
    };

    const stats = {
        total: invoices.reduce((acc, inv) => acc + (inv.totalAmount || 0), 0),
        paid: invoices.filter(inv => inv.status === 'Paid').reduce((acc, inv) => acc + (inv.totalAmount || 0), 0),
        pending: invoices.filter(inv => inv.status === 'Due').reduce((acc, inv) => acc + (inv.totalAmount || 0), 0),
        overdue: invoices.filter(inv => inv.status === 'Overdue' || (inv.status === 'Due' && isAfter(new Date(), parseISO(inv.dueDate)))).reduce((acc, inv) => acc + (inv.totalAmount || 0), 0)
    };

    const filteredInvoices = invoices.filter(inv => {
        const clientName = clients[inv.clientId]?.company || 'Unknown Client';
        const matchesSearch = clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = filterStatus === 'All' || inv.status === filterStatus;
        return matchesSearch && matchesStatus;
    });

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Paid': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
            case 'Due': return 'bg-amber-50 text-amber-600 border-amber-100';
            case 'Overdue': return 'bg-rose-50 text-rose-600 border-rose-100';
            default: return 'bg-gray-50 text-gray-600 border-gray-100';
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center">
                        <FileText className="mr-3 text-blue-600" size={32} />
                        Invoice Management
                    </h1>
                    <p className="text-sm sm:text-gray-500 font-medium mt-2 max-w-2xl">
                        Generate and track professional invoices, monitor payment cycles, and manage agency receivables.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <button className="flex-1 sm:flex-none px-5 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all flex items-center justify-center">
                        <Download size={18} className="mr-2" /> Export
                    </button>
                    <button onClick={() => { setEditingInvoice(null); setIsModalOpen(true); }} className="flex-1 sm:flex-none px-5 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all flex items-center justify-center active:scale-95">
                        <Plus size={18} className="mr-2" /> New Invoice
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {[
                    { label: 'Lifetime Invoiced', value: stats.total, icon: TrendingUp, color: 'indigo' },
                    { label: 'Total Paid', value: stats.paid, icon: CheckCircle2, color: 'emerald' },
                    { label: 'Pending Payment', value: stats.pending, icon: Clock, color: 'amber' },
                    { label: 'Overdue Amount', value: stats.overdue, icon: AlertCircle, color: 'rose' }
                ].map((stat, i) => {
                    const Icon = stat.icon;
                    return (
                        <motion.div key={i} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.1 }} className={`bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group`}>
                            <div className="relative">
                                <div className={`w-10 h-10 bg-gray-50 text-gray-600 rounded-xl flex items-center justify-center mb-4`}>
                                    <Icon size={20} />
                                </div>
                                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{stat.label}</h3>
                                <p className="text-2xl font-black text-gray-900 tracking-tight">₹{stat.value.toLocaleString()}</p>
                            </div>
                        </motion.div>
                    )
                })}
            </div>

            <div className="bg-white border border-gray-100 rounded-[2.5rem] shadow-xl shadow-gray-200/40 overflow-hidden">
                <div className="p-6 md:p-8 border-b border-gray-50 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gray-50/50">
                    <div className="relative w-full lg:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search client or invoice #..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-100 focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none"
                        />
                    </div>
                    <div className="flex bg-white p-1 rounded-xl border border-gray-100 w-full lg:w-auto">
                        {['All', 'Paid', 'Due'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setFilterStatus(tab)}
                                className={`flex-1 lg:flex-none px-6 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${filterStatus === tab ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-600'}`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white border-b-2 border-gray-50">
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest whitespace-nowrap">Invoice Details</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest">Client & Cycle</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest text-right">Amount</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest text-center">Status</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                                        <p className="text-gray-400 font-bold uppercase text-[10px] tracking-widest">Syncing Ledgers...</p>
                                    </td>
                                </tr>
                            ) : filteredInvoices.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <FileText size={48} className="mx-auto text-gray-100 mb-4" />
                                        <p className="text-gray-400 font-bold">No matching invoices found</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredInvoices.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-gray-50/50 transition-colors group cursor-pointer" onClick={() => { setEditingInvoice(inv); setIsModalOpen(true); }}>
                                        <td className="px-8 py-5">
                                            <div className="flex items-center">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mr-4 bg-gray-50 text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors`}>
                                                    <FileText size={18} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black text-gray-900 group-hover:text-blue-600 transition-colors">{inv.invoiceNumber}</p>
                                                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tight mt-0.5">
                                                        Due: {format(parseISO(inv.dueDate), 'MMM dd, yyyy')}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <p className="text-sm font-bold text-gray-900">{clients[inv.clientId]?.company || 'Client'}</p>
                                            <p className="text-xs text-gray-500 font-medium">Issue Date: {format(parseISO(inv.issueDate), 'MMM dd, yyyy')}</p>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <p className="text-sm font-black text-gray-900">₹{inv.totalAmount.toLocaleString()}</p>
                                            <p className="text-[10px] text-gray-400 font-bold mt-0.5 uppercase tracking-widest">Incl. Taxes</p>
                                        </td>
                                        <td className="px-8 py-5 text-center">
                                            <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getStatusStyles(inv.status)}`}>
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td className="px-8 py-5 text-right space-x-2 whitespace-nowrap">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDownload(inv); }}
                                                className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                                                title="Download PDF"
                                            >
                                                <Download size={16} />
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setEditingInvoice(inv); setIsModalOpen(true); }}
                                                className="p-2 hover:bg-gray-100 text-gray-500 rounded-lg transition-colors"
                                                title="Edit Invoice"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <InvoiceModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={fetchData}
                onDownload={handleDownload}
                initialData={editingInvoice}
                clients={allClientsRows}
            />
        </div>
    );
};
