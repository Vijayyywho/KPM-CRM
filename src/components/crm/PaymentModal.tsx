import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, CreditCard, Save } from 'lucide-react';
import { PaymentRecord, ClientMaster } from '../../types';
import { createPayment, updatePayment } from '../../services/crmService';
import { format } from 'date-fns';

interface PaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    initialData?: PaymentRecord | null;
    clients: ClientMaster[];
    preSelectedClientId?: string;
    preSelectedServiceId?: string;
}

export const PaymentModal = ({ isOpen, onClose, onSave, initialData, clients, preSelectedClientId, preSelectedServiceId }: PaymentModalProps) => {
    const [formData, setFormData] = useState<Partial<PaymentRecord>>({
        clientId: preSelectedClientId || '',
        serviceId: preSelectedServiceId || '',
        invoiceNumber: `INV-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
        amount: 0,
        paidAmount: 0,
        pendingAmount: 0,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMode: 'Bank Transfer',
        gstIncluded: true,
        notes: ''
    });

    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (initialData) {
            setFormData({
                ...initialData,
                paymentDate: initialData.paymentDate ? new Date(initialData.paymentDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
            });
        } else {
            setFormData({
                clientId: preSelectedClientId || (clients.length > 0 ? clients[0].id : ''),
                serviceId: preSelectedServiceId || '',
                invoiceNumber: `INV-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
                amount: 0,
                paidAmount: 0,
                pendingAmount: 0,
                paymentDate: new Date().toISOString().split('T')[0],
                paymentMode: 'Bank Transfer',
                gstIncluded: true,
                notes: ''
            });
        }
    }, [initialData, isOpen, preSelectedClientId, preSelectedServiceId, clients]);

    // Auto-calculate pending amount
    useEffect(() => {
        const amount = Number(formData.amount) || 0;
        const paid = Number(formData.paidAmount) || 0;
        setFormData(prev => ({
            ...prev,
            amount,
            paidAmount: paid,
            pendingAmount: Math.max(0, amount - paid)
        }));
    }, [formData.amount, formData.paidAmount]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.clientId) return alert("Please select a client.");

        setIsSaving(true);
        try {
            if (initialData?.id) {
                await updatePayment(initialData.id, formData);
            } else {
                await createPayment(formData);
            }
            onSave();
            onClose();
        } catch (err: any) {
            alert(`Error saving payment: ${err.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xl">
            <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
                <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                    <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shadow-inner">
                            <CreditCard size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-gray-900 tracking-tight">
                                {initialData ? 'Edit Payment' : 'Record Payment'}
                            </h2>
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Accounts Receivable</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="p-2.5 text-gray-400 hover:bg-gray-200 rounded-xl transition-all active:scale-95">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 overflow-y-auto space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Client</label>
                            <select
                                required
                                value={formData.clientId}
                                onChange={e => setFormData({ ...formData, clientId: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                                disabled={!!preSelectedClientId}
                            >
                                <option value="">Select a Client...</option>
                                {clients.map(c => (
                                    <option key={c.id} value={c.id}>{c.company} ({c.name})</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Invoice / Receipt #</label>
                            <input
                                type="text"
                                required
                                value={formData.invoiceNumber}
                                onChange={e => setFormData({ ...formData, invoiceNumber: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none uppercase"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Total Amount (₹)</label>
                            <input
                                type="number"
                                required
                                min="0"
                                value={formData.amount}
                                onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl text-sm font-black transition-all outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase text-emerald-500 tracking-widest mb-2 block">Amount Paid (₹)</label>
                            <input
                                type="number"
                                required
                                min="0"
                                value={formData.paidAmount}
                                onChange={e => setFormData({ ...formData, paidAmount: Number(e.target.value) })}
                                className="w-full px-4 py-3 bg-emerald-50/50 border-2 border-emerald-100 focus:border-emerald-500 focus:bg-white rounded-xl text-sm font-black text-emerald-700 transition-all outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase text-orange-500 tracking-widest mb-2 block">Pending (₹)</label>
                            <div className="w-full px-4 py-3 bg-orange-50 border-2 border-orange-100 rounded-xl text-sm font-black text-orange-600">
                                ₹{formData.pendingAmount?.toLocaleString()}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Payment Date</label>
                            <input
                                type="date"
                                required
                                value={formData.paymentDate}
                                onChange={e => setFormData({ ...formData, paymentDate: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Payment Mode</label>
                            <select
                                value={formData.paymentMode}
                                onChange={e => setFormData({ ...formData, paymentMode: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                            >
                                <option value="Bank Transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                                <option value="UPI">UPI (GPay, PhonePe, Paytm)</option>
                                <option value="Cash">Cash</option>
                                <option value="Cheque">Cheque</option>
                                <option value="Credit Card">Credit Card</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center p-4 bg-gray-50 rounded-xl border-2 border-transparent">
                        <input
                            type="checkbox"
                            id="gst"
                            checked={formData.gstIncluded}
                            onChange={e => setFormData({ ...formData, gstIncluded: e.target.checked })}
                            className="w-5 h-5 accent-emerald-500 rounded-md cursor-pointer"
                        />
                        <label htmlFor="gst" className="ml-3 text-sm font-bold text-gray-700 cursor-pointer">
                            Amount includes GST (18%)
                        </label>
                    </div>

                    <div>
                        <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Notes / Reference Details</label>
                        <textarea
                            value={formData.notes || ''}
                            onChange={e => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="E.g., UTR Number, specific deliverables covered, or reasons for partial payment..."
                            className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-xl text-sm font-medium transition-all outline-none h-24 resize-none"
                        />
                    </div>

                    <div className="pt-6 border-t border-gray-100 flex justify-end space-x-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-all"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-8 py-3 bg-emerald-500 text-white rounded-xl text-sm font-black uppercase tracking-widest hover:bg-emerald-600 transition-all active:scale-95 shadow-lg shadow-emerald-500/30 flex items-center"
                        >
                            {isSaving ? 'Saving...' : <><Save size={18} className="mr-2" /> Save Payment</>}
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};
