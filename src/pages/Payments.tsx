import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    CreditCard, Plus, IndianRupee, FileText, Search, TrendingUp,
    Download, Filter, AlertCircle, CheckCircle2, MoreHorizontal, Edit2, Trash2
} from 'lucide-react';
import { PaymentRecord, ClientMaster } from '../types';
import { getAllPayments, getClientMasters, updatePayment, createPayment, getInvoices, deletePayment, deleteInvoice } from '../services/crmService';
import { PaymentModal } from '../components/crm';
import { format, parseISO } from 'date-fns';

export const Payments = () => {
    const [payments, setPayments] = useState<PaymentRecord[]>([]);
    const [clients, setClients] = useState<Record<string, ClientMaster>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);

    const handleDelete = async (id: string, recordType: 'invoice' | 'payment') => {
        if (!window.confirm(`Are you sure you want to delete this ${recordType}?`)) return;
        try {
            if (recordType === 'invoice') {
                await deleteInvoice(id);
            } else {
                await deletePayment(id);
            }
            fetchData();
        } catch (error: any) {
            console.error("Error deleting record", error);
            alert("Failed to delete record: " + error.message);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [paymentsData, invoicesData, clientsData] = await Promise.all([
                getAllPayments(),
                getInvoices(),
                getClientMasters()
            ]);

            // Unified financial entries
            console.log("PAYMENTS_FETCH: Payments =", paymentsData?.length, "Invoices =", invoicesData?.length);

            const allEntries = [
                ...(paymentsData || []).map(p => ({ ...p, recordType: 'payment' as const })),
                ...(invoicesData || []).map(inv => ({ ...inv, recordType: 'invoice' as const }))
            ]
                .filter(e => e.clientId && (e.invoiceNumber || (e as any).amount || (e as any).totalAmount))
                .sort((a, b) => {
                    const dateToStr = (item: any) => {
                        const d = item.recordType === 'payment' ? item.paymentDate : item.issueDate;
                        if (!d) return item.createdAt || '0';
                        return d;
                    };

                    const timeA = new Date(dateToStr(a)).getTime() || 0;
                    const timeB = new Date(dateToStr(b)).getTime() || 0;
                    return timeB - timeA;
                });

            setPayments(allEntries as any);
            const clientMap: Record<string, ClientMaster> = {};
            clientsData.forEach(c => clientMap[c.id] = c);
            setClients(clientMap);
        } catch (error) {
            console.error("Error fetching financial data", error);
        } finally {
            setIsLoading(false);
        }
    };

    const totalCollected = payments.reduce((acc, p: any) => {
        if (p.recordType === 'invoice') {
            return acc + (p.status === 'Paid' ? (p.totalAmount || 0) : 0);
        }
        return acc + (p.paidAmount || 0);
    }, 0);

    const totalPending = payments.reduce((acc, p: any) => {
        if (p.recordType === 'invoice') {
            return acc + (p.status === 'Due' ? (p.totalAmount || 0) : 0);
        }
        return acc + (p.pendingAmount || 0);
    }, 0);

    const filteredPayments = payments.filter(p => {
        const clientName = clients[p.clientId]?.company || 'Unknown Client';
        return (
            clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    });

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header & Stats */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center">
                        <CreditCard className="mr-3 text-blue-600" size={32} />
                        Payments & Finance
                    </h1>
                    <p className="text-gray-500 font-medium mt-2 max-w-2xl">
                        Track agency revenue, monitor pending invoices, and log incoming payments across all client accounts.
                    </p>
                </div>
                <div className="flex gap-3">
                    <button className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all flex items-center">
                        <Download size={18} className="mr-2" /> Export CSV
                    </button>
                    <button
                        onClick={() => { setEditingPayment(null); setIsModalOpen(true); }}
                        className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/30 hover:bg-blue-700 hover:shadow-blue-500/40 transition-all flex items-center active:scale-95"
                    >
                        <Plus size={18} className="mr-2" /> Record Payment
                    </button>
                </div>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-gray-900 p-6 rounded-[2rem] text-white relative overflow-hidden shadow-2xl shadow-gray-200/50 group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-110" />
                    <div className="relative">
                        <div className="w-12 h-12 bg-white/10 backdrop-blur rounded-2xl flex items-center justify-center mb-4">
                            <TrendingUp size={24} className="text-blue-400" />
                        </div>
                        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-1">Financial Overview</h3>
                        <p className="text-3xl font-black tracking-tighter">Unified Ledger</p>
                    </div>
                </motion.div>

                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-110" />
                    <div className="relative">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-4">
                            <CheckCircle2 size={24} />
                        </div>
                        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-1">Collected</h3>
                        <p className="text-3xl font-black text-emerald-600 tracking-tighter">₹{totalCollected.toLocaleString()}</p>
                    </div>
                </motion.div>

                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-110" />
                    <div className="relative">
                        <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mb-4">
                            <AlertCircle size={24} />
                        </div>
                        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-1">Pending Receivables</h3>
                        <p className="text-3xl font-black text-orange-500 tracking-tighter">₹{totalPending.toLocaleString()}</p>
                    </div>
                </motion.div>
            </div>

            {/* Ledger Tracker */}
            <div className="bg-white border border-gray-100 rounded-[2.5rem] shadow-xl shadow-gray-200/40 overflow-hidden">
                <div className="p-6 md:p-8 border-b border-gray-50 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gray-50/50">
                    <div className="relative w-full lg:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search by client or invoice..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-100 focus:border-blue-500 rounded-2xl text-sm font-bold transition-all outline-none"
                        />
                    </div>
                    <div className="flex gap-2 w-full lg:w-auto">
                        <button className="flex-1 lg:flex-none flex items-center justify-center px-4 py-3 bg-white text-gray-600 rounded-xl font-bold text-sm border-2 border-gray-100 hover:border-gray-200 transition-all">
                            <Filter size={16} className="mr-2" /> Filter Status
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white border-b-2 border-gray-50">
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest whitespace-nowrap">Transaction details</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest">Client & Entity</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest text-right">Amount</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest text-center">Type & Status</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center text-gray-400 font-medium">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                                        Loading financial records...
                                    </td>
                                </tr>
                            ) : filteredPayments.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-3xl flex items-center justify-center mx-auto mb-4">
                                            <IndianRupee size={24} />
                                        </div>
                                        <p className="text-gray-500 font-bold">No payment records found.</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredPayments.map((entry: any) => {
                                    const client = clients[entry.clientId];
                                    const isInvoice = entry.recordType === 'invoice';
                                    const amount = isInvoice ? entry.totalAmount : entry.amount;
                                    const date = isInvoice ? entry.issueDate : entry.paymentDate;
                                    const isFullyPaid = isInvoice ? entry.status === 'Paid' : entry.pendingAmount === 0;

                                    return (
                                        <tr key={entry.id} className="hover:bg-gray-50/50 transition-colors group">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center">
                                                    <div className={`w-10 h-10 ${isInvoice ? 'bg-blue-50 text-blue-600' : 'bg-indigo-50 text-indigo-600'} rounded-xl flex items-center justify-center mr-4`}>
                                                        {isInvoice ? <FileText size={18} /> : <CreditCard size={18} />}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-gray-900 group-hover:text-blue-600 transition-colors">
                                                            {entry.invoiceNumber || 'No Ref #'}
                                                        </p>
                                                        <p className="text-xs text-gray-500 font-bold mt-0.5">
                                                            {date ? format(new Date(date), 'MMM dd, yyyy') : 'No Date'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div>
                                                    <p className="text-sm font-bold text-gray-900">{client ? client.company || client.name : 'Unknown'}</p>
                                                    <p className="text-xs text-gray-500 font-medium line-clamp-1">{isInvoice ? entry.serviceName : (entry.notes || 'Service Payment')}</p>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <p className="text-sm font-black text-gray-900">₹{(amount || 0).toLocaleString()}</p>
                                                {!isInvoice && (
                                                    <p className={`text-[10px] font-bold mt-1 ${isFullyPaid ? 'text-emerald-500' : 'text-orange-500'}`}>
                                                        {isFullyPaid ? 'Fully Paid' : `₹${entry.pendingAmount?.toLocaleString()} pending`}
                                                    </p>
                                                )}
                                                {isInvoice && (
                                                    <p className={`text-[10px] font-bold mt-1 ${entry.status === 'Paid' ? 'text-emerald-500' : 'text-orange-500'}`}>
                                                        {entry.status}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-8 py-5 text-center">
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className={`inline-flex px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${isInvoice ? 'bg-blue-100 text-blue-700' : 'bg-indigo-100 text-indigo-700'}`}>
                                                        {isInvoice ? 'Invoice' : 'Payment'}
                                                    </span>
                                                    <span className={`inline-flex px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${isFullyPaid ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-orange-50 text-orange-600 border border-orange-100'}`}>
                                                        {isFullyPaid ? 'Cleared' : 'Pending'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right whitespace-nowrap">
                                                <div className="flex justify-end gap-2">
                                                    {!isInvoice && (
                                                        <button
                                                            type="button"
                                                            onClick={() => { setEditingPayment(entry); setIsModalOpen(true); }}
                                                            className="p-2 bg-gray-50 hover:bg-emerald-50 text-gray-400 hover:text-emerald-600 rounded-xl transition-all active:scale-90"
                                                            title="Edit Payment"
                                                        >
                                                            <Edit2 size={18} />
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(entry.id, isInvoice ? 'invoice' : 'payment')}
                                                        className="p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-xl transition-all active:scale-90"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <PaymentModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={fetchData}
                initialData={editingPayment}
                clients={Object.values(clients)}
            />
        </div>
    );
};
