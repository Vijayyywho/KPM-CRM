import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, FileSignature, Save, Calendar, Link as LinkIcon } from 'lucide-react';
import { ContractDocument, ClientMaster } from '../../types';
import { createContract, updateContract } from '../../services/crmService';
import { format } from 'date-fns';

interface ContractModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    initialData?: ContractDocument | null;
    clients: ClientMaster[];
    preSelectedClientId?: string;
    preSelectedServiceId?: string;
}

export const ContractModal = ({ isOpen, onClose, onSave, initialData, clients, preSelectedClientId, preSelectedServiceId }: ContractModalProps) => {
    const [formData, setFormData] = useState<Partial<ContractDocument>>({
        clientId: preSelectedClientId || '',
        serviceId: preSelectedServiceId || '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
        contractValue: 0,
        fileUrl: '',
        renewalReminderDate: '',
        status: 'Active'
    });

    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (initialData) {
            setFormData({
                ...initialData,
                startDate: initialData.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
                endDate: initialData.endDate ? new Date(initialData.endDate).toISOString().split('T')[0] : new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
                renewalReminderDate: initialData.renewalReminderDate ? new Date(initialData.renewalReminderDate).toISOString().split('T')[0] : ''
            });
        } else {
            setFormData({
                clientId: preSelectedClientId || (clients.length > 0 ? clients[0].id : ''),
                serviceId: preSelectedServiceId || '',
                startDate: new Date().toISOString().split('T')[0],
                endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
                contractValue: 0,
                fileUrl: '',
                renewalReminderDate: '',
                status: 'Active'
            });
        }
    }, [initialData, isOpen, preSelectedClientId, preSelectedServiceId, clients]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.clientId) return alert("Please select a client.");

        setIsSaving(true);
        try {
            if (initialData?.id) {
                await updateContract(initialData.id, formData);
            } else {
                await createContract(formData);
            }
            onSave();
            onClose();
        } catch (err: any) {
            alert(`Error saving contract: ${err.message}`);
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
                        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
                            <FileSignature size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-gray-900 tracking-tight">
                                {initialData ? 'Edit Contract' : 'Link New Contract'}
                            </h2>
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Legal & Agreements</p>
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
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                                disabled={!!preSelectedClientId}
                            >
                                <option value="">Select a Client...</option>
                                {clients.map(c => (
                                    <option key={c.id} value={c.id}>{c.company} ({c.name})</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Contract Value (₹)</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-900 font-bold text-sm">₹</span>
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    value={formData.contractValue}
                                    onChange={e => setFormData({ ...formData, contractValue: Number(e.target.value) })}
                                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-xl text-sm font-black transition-all outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Start Date</label>
                            <div className="relative">
                                <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="date"
                                    required
                                    value={formData.startDate}
                                    onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">End Date / Expiry</label>
                            <div className="relative">
                                <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="date"
                                    required
                                    value={formData.endDate}
                                    onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Contract Document PDF / Link</label>
                        <div className="relative">
                            <LinkIcon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="url"
                                placeholder="Paste Google Drive / Dropbox link here..."
                                value={formData.fileUrl || ''}
                                onChange={e => setFormData({ ...formData, fileUrl: e.target.value })}
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-xl text-sm font-medium transition-all outline-none"
                            />
                        </div>
                        <p className="text-[10px] text-gray-500 mt-2 font-medium">Link a shared PDF document for easy access from the dashboard.</p>
                    </div>

                    <div>
                        <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Renewal Reminder Date (Optional)</label>
                        <input
                            type="date"
                            value={formData.renewalReminderDate || ''}
                            onChange={e => setFormData({ ...formData, renewalReminderDate: e.target.value })}
                            className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                        />
                    </div>

                    <div>
                        <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Status</label>
                        <select
                            required
                            value={formData.status}
                            onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                            className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-xl text-sm font-bold transition-all outline-none"
                        >
                            <option value="Active">Active</option>
                            <option value="Expiring Soon">Expiring Soon</option>
                            <option value="Expired">Expired</option>
                            <option value="Terminated">Terminated</option>
                            <option value="Draft">Draft</option>
                        </select>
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
                            className="px-8 py-3 bg-blue-600 text-white rounded-xl text-sm font-black uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-blue-500/30 flex items-center"
                        >
                            {isSaving ? 'Saving...' : <><Save size={18} className="mr-2" /> Save Contract</>}
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};
