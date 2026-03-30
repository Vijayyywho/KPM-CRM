import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, Plus, Trash2, Printer, ChevronDown, ChevronUp,
    Instagram, Facebook, Linkedin, Youtube, MoreHorizontal,
    Camera, Video, Wind, TrendingUp, Cpu, Layout, CheckCircle2,
    Package, Gem, Zap, Info, IndianRupee, Percent, FileText,
    Target, Globe, Palette, Search, Layers
} from 'lucide-react';
import { QuotationRecord, ClientMaster, QuotationLineItem } from '../../types';
import { createQuotation, updateQuotation, convertQuotationToService } from '../../services/crmService';
import { format, addDays } from 'date-fns';
import { generateQuotationPDF } from '../../utils/pdfGenerator';
import { QUOTATION_SERVICES as SHARED_SERVICES } from '../../utils/serviceConstants';
const ICON_MAP: Record<string, any> = {
    Target, Camera, Instagram, Globe, Cpu, Search, Layers
};

const QUOTATION_SERVICES = SHARED_SERVICES.map(s => ({
    ...s,
    icon: ICON_MAP[s.icon] || Info
}));

const mapTitleToType = (title: string): QuotationLineItem['type'] => {
    if (title.includes('Performance')) return 'PerformanceMarketing';
    if (title.includes('Photography') || title.includes('Drone') || title.includes('Video Shoot')) return 'Photography';
    if (title.includes('Social Media')) return 'SocialMedia';
    if (title.includes('Website')) return 'Website';
    if (title.includes('SEO')) return 'SEO';
    if (title.includes('AI')) return 'Videography';
    return 'Custom';
};

interface QuotationModalProps {

    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    initialData?: QuotationRecord | null;
    clients: ClientMaster[];
    preSelectedClientId?: string;
}

export const QuotationModal = ({ isOpen, onClose, onSave, initialData, clients, preSelectedClientId }: QuotationModalProps) => {
    const [formData, setFormData] = useState<Partial<QuotationRecord>>({
        quotationNumber: `KPM-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
        subject: '',
        clientId: preSelectedClientId || '',
        services: [],
        subtotal: 0,
        discount: 0,
        discountType: 'Percentage',
        taxPercentage: 18,
        taxAmount: 0,
        totalAmount: 0,
        validTill: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
        status: 'Draft',
        notes: '',
        terms: `1. Payment Schedule: 50% advance, 50% on delivery.
2. Deliverables timeline is based on timely approval of content.
3. Up to 2 rounds of revisions per post/deliverable.
4. Ad budgets are paid directly to platforms; mentioned fees are agency management charges.
5. Jurisdiction: Palghar, Maharashtra.`
    });

    const [isSaving, setIsSaving] = useState(false);
    const [activePanels, setActivePanels] = useState<Set<string>>(new Set(['perf']));

    useEffect(() => {
        if (initialData) {
            setFormData(initialData);
        } else {
            setFormData(prev => ({
                ...prev,
                quotationNumber: `KPM-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
                clientId: preSelectedClientId || (clients.length > 0 ? clients[0].id : ''),
            }));
        }
    }, [initialData, isOpen, preSelectedClientId, clients]);

    // Totals Calculation Engine
    useEffect(() => {
        const subtotal = formData.services?.reduce((acc, curr) => acc + (curr.price || 0), 0) || 0;
        let discountAmount = 0;
        if (formData.discountType === 'Percentage') {
            discountAmount = (subtotal * (formData.discount || 0)) / 100;
        } else {
            discountAmount = formData.discount || 0;
        }

        const amountAfterDiscount = subtotal - discountAmount;
        const taxAmount = Math.round((amountAfterDiscount * (formData.taxPercentage || 18)) / 100);

        setFormData(prev => ({
            ...prev,
            subtotal,
            taxAmount,
            totalAmount: amountAfterDiscount + taxAmount
        }));
    }, [formData.services, formData.discount, formData.discountType, formData.taxPercentage]);

    const togglePanel = (panelId: string) => {
        const newPanels = new Set(activePanels);
        if (newPanels.has(panelId)) newPanels.delete(panelId);
        else newPanels.add(panelId);
        setActivePanels(newPanels);
    };

    const addLineItem = (item: Omit<QuotationLineItem, 'id'>) => {
        const newItem = { ...item, id: Math.random().toString(36).substr(2, 9) };
        setFormData(prev => ({
            ...prev,
            services: [...(prev.services || []), newItem as QuotationLineItem]
        }));
    };

    const removeLineItem = (id: string) => {
        setFormData(prev => ({
            ...prev,
            services: prev.services?.filter(s => s.id !== id)
        }));
    };

    const updateLineItemPrice = (id: string, price: number) => {
        setFormData(prev => ({
            ...prev,
            services: prev.services?.map(s => s.id === id ? { ...s, price } : s)
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.clientId) return alert("Please select a client.");
        if (!formData.services?.length) return alert("Please add at least one line item.");

        setIsSaving(true);
        try {
            if (initialData?.id) {
                await updateQuotation(initialData.id, formData);
            } else {
                await createQuotation(formData as any);
            }
            onSave();
            onClose();
        } catch (err: any) {
            alert(`Error saving: ${err.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleConvertToService = async () => {
        if (!formData.clientId) return alert("Please select a client.");
        if (!formData.services?.length) return alert("Please add at least one line item.");
        if (formData.status !== 'Approved') return alert("Quotation must be marked 'Approved' first.");

        setIsSaving(true);
        try {
            let quoteData = { ...formData };
            if (initialData?.id) {
                await updateQuotation(initialData.id, formData);
                quoteData = { ...initialData, ...formData };
            } else {
                const newId = await createQuotation(formData as any);
                quoteData = { ...formData, id: newId };
            }
            await convertQuotationToService(quoteData as QuotationRecord);
            alert("Successfully converted to an Active Service!");
            onSave();
            onClose();
        } catch (err: any) {
            alert(`Error converting to service: ${err.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handlePrint = () => {
        if (!currentClient) return alert("Please select a client first.");
        generateQuotationPDF(formData as QuotationRecord, currentClient, null);
    };

    const currentClient = clients.find(c => c.id === formData.clientId);

    if (!isOpen) return null;

    return (
        <>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xl print:hidden">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-7xl overflow-hidden flex flex-col max-h-[95vh] print:hidden border border-white/20"
                >
                    {/* Header */}
                    <div className="px-10 py-8 border-b border-gray-100 flex items-center justify-between bg-white relative z-10">
                        <div className="flex items-center space-x-5">
                            <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-500/20">
                                <Plus size={28} />
                            </div>
                            <div>
                                <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                                    {initialData ? 'Edit Quotation' : 'New Quotation'}
                                </h2>
                                <div className="flex items-center mt-1 space-x-3 text-xs font-bold uppercase tracking-widest text-gray-400">
                                    <span className="bg-gray-100 px-2 py-0.5 rounded-md text-gray-600 font-mono">{formData.quotationNumber}</span>
                                    <span>•</span>
                                    <span>Creation Mode</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center space-x-3">
                            <button type="button" onClick={onClose} className="p-3 text-gray-400 hover:bg-gray-50 rounded-2xl transition-all active:scale-90"><X size={24} /></button>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="overflow-y-auto bg-[#fafafa] flex-1">
                        <div className="p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">

                            {/* Left Column: Form Controls */}
                            <div className="lg:col-span-8 space-y-8">

                                {/* Client & Metadata */}
                                <section className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Client Selection</label>
                                            <select
                                                required
                                                value={formData.clientId}
                                                onChange={e => setFormData({ ...formData, clientId: e.target.value })}
                                                className="w-full px-5 py-3.5 rounded-2xl border-2 border-gray-100 focus:border-blue-500 transition-all text-sm font-bold bg-gray-50/50"
                                                disabled={!!preSelectedClientId}
                                            >
                                                <option value="">Select a Client...</option>
                                                {clients.map(c => (
                                                    <option key={c.id} value={c.id}>{c.company} ({c.name})</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Expiry Date</label>
                                            <input
                                                type="date"
                                                required
                                                value={formData.validTill}
                                                onChange={e => setFormData({ ...formData, validTill: e.target.value })}
                                                className="w-full px-5 py-3.5 rounded-2xl border-2 border-gray-100 focus:border-blue-500 transition-all text-sm font-bold bg-gray-50/50"
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Quotation Subject / Project Name</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. Social Media Management & Performance Marketing for Q2"
                                                value={formData.subject || ''}
                                                onChange={e => setFormData({ ...formData, subject: e.target.value })}
                                                className="w-full px-5 py-3.5 rounded-2xl border-2 border-gray-100 focus:border-blue-500 transition-all text-sm font-bold bg-gray-50/50"
                                            />
                                        </div>
                                    </div>
                                </section>

                                {/* Dynamic Service Panels */}
                                <div className="space-y-4">
                                    {QUOTATION_SERVICES.map((category) => {
                                        const Icon = category.icon;
                                        return (
                                            <div key={category.id} className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden transition-all">
                                                <button
                                                    type="button"
                                                    onClick={() => togglePanel(category.id)}
                                                    className="w-full px-8 py-6 flex items-center justify-between hover:bg-gray-50/50 transition-colors"
                                                >
                                                    <div className="flex items-center space-x-4">
                                                        <div className={`w-10 h-10 ${category.bg} ${category.color} rounded-xl flex items-center justify-center`}>
                                                            <Icon size={20} />
                                                        </div>
                                                        <div className="text-left">
                                                            <h4 className="font-bold text-gray-900 truncate">{category.title}</h4>
                                                            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">{category.subtitle}</p>
                                                        </div>
                                                    </div>
                                                    {activePanels.has(category.id) ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                                                </button>

                                                <AnimatePresence>
                                                    {activePanels.has(category.id) && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            className="px-8 pb-8 border-t border-gray-50 pt-8 space-y-6"
                                                        >
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                                {category.items.map((itemLabel, idx) => {
                                                                    const itemId = `${category.id}-${idx}`;
                                                                    return (
                                                                        <div key={itemId} className="flex items-center space-x-3 p-4 bg-gray-50/50 rounded-2xl border border-gray-100 hover:border-blue-200 transition-all group">
                                                                            <input
                                                                                type="checkbox"
                                                                                id={itemId}
                                                                                className="w-5 h-5 accent-blue-600 rounded-lg cursor-pointer"
                                                                            />
                                                                            <label htmlFor={itemId} className="text-[13px] font-bold text-gray-700 cursor-pointer group-hover:text-gray-900 transition-colors">
                                                                                {itemLabel}
                                                                            </label>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    category.items.forEach((itemLabel, idx) => {
                                                                        const cb = document.getElementById(`${category.id}-${idx}`) as HTMLInputElement;
                                                                        if (cb && cb.checked) {
                                                                            addLineItem({
                                                                                type: mapTitleToType(category.title),
                                                                                title: itemLabel,
                                                                                description: `Service delivery for ${itemLabel}`,
                                                                                price: 0
                                                                            });
                                                                            cb.checked = false;
                                                                        }
                                                                    });
                                                                }}
                                                                className="w-full py-4 bg-gray-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-lg active:scale-[0.99]"
                                                            >
                                                                Add Selected to Proposal (Manual Pricing)
                                                            </button>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })}

                                    {/* 7. Custom Line Item */}
                                    <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-8">
                                        <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-4">Manual Custom Line Item</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                            <input type="text" id="cust-title" placeholder="Title" className="px-4 py-3 rounded-xl border border-gray-100 text-xs font-bold focus:ring-2 focus:ring-blue-600/20 outline-none" />
                                            <input type="text" id="cust-desc" placeholder="Description" className="px-4 py-3 rounded-xl border border-gray-100 text-xs font-bold focus:ring-2 focus:ring-blue-600/20 outline-none" />
                                            <div className="flex space-x-2">
                                                <input type="number" id="cust-price" placeholder="Price" className="w-full px-4 py-3 rounded-xl border border-gray-100 text-xs font-black focus:ring-2 focus:ring-blue-600/20 outline-none" />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const t = (document.getElementById('cust-title') as HTMLInputElement).value;
                                                        const d = (document.getElementById('cust-desc') as HTMLInputElement).value;
                                                        const p = parseInt((document.getElementById('cust-price') as HTMLInputElement).value) || 0;
                                                        if (t && p >= 0) {
                                                            addLineItem({ type: 'Custom', title: t, description: d, price: p });
                                                            (document.getElementById('cust-title') as HTMLInputElement).value = '';
                                                            (document.getElementById('cust-desc') as HTMLInputElement).value = '';
                                                            (document.getElementById('cust-price') as HTMLInputElement).value = '';
                                                        }
                                                    }}
                                                    className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                                                >
                                                    <Plus size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: Proposals Preview & Totals */}
                            <div className="lg:col-span-4 space-y-8">

                                {/* Proposal Sidebar */}
                                <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden flex flex-col ring-4 ring-gray-50/50">
                                    <div className="p-8 bg-gray-50 border-b border-gray-100">
                                        <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-1">Proposal Structure</h3>
                                        <p className="text-sm font-bold text-gray-900">Summary of selected deliverables</p>
                                    </div>

                                    <div className="p-8 space-y-6 overflow-y-auto max-h-[400px]">
                                        <AnimatePresence>
                                            {formData.services?.length === 0 ? (
                                                <div className="text-center py-10 opacity-30 select-none">
                                                    <Package size={40} className="mx-auto mb-4 text-gray-400" />
                                                    <p className="text-[10px] font-black uppercase tracking-widest">No items added yet</p>
                                                </div>
                                            ) : (
                                                formData.services?.map(item => (
                                                    <motion.div
                                                        key={item.id}
                                                        initial={{ x: 20, opacity: 0 }}
                                                        animate={{ x: 0, opacity: 1 }}
                                                        exit={{ x: -20, opacity: 0 }}
                                                        className="group bg-white p-5 rounded-3xl border-2 border-gray-50 hover:border-blue-100 shadow-sm transition-all"
                                                    >
                                                        <div className="flex justify-between items-start mb-2">
                                                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                                                                <FileText size={16} />
                                                            </div>
                                                            <button type="button" onClick={() => removeLineItem(item.id)} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                        <h5 className="text-sm font-extrabold text-gray-900 mb-1">{item.title}</h5>
                                                        <p className="text-[10px] text-gray-500 font-medium leading-relaxed mb-4">Service: {item.description}</p>
                                                        <div className="flex justify-between items-center">
                                                            <div className="relative flex items-center">
                                                                <IndianRupee className="absolute left-3 text-blue-500 w-3 h-3" />
                                                                <input
                                                                    type="number"
                                                                    value={item.price || ''}
                                                                    onChange={(e) => updateLineItemPrice(item.id, parseInt(e.target.value) || 0)}
                                                                    className="w-28 pl-7 pr-3 py-1.5 bg-blue-50 border-none rounded-xl text-xs font-black text-blue-700 focus:ring-2 focus:ring-blue-600/20 outline-none transition-all"
                                                                    placeholder="0"
                                                                />
                                                            </div>
                                                            <span className="text-[9px] font-black uppercase bg-gray-50 px-2 py-1 rounded-lg text-gray-400 tracking-wider ring-1 ring-gray-100">{item.type}</span>
                                                        </div>
                                                    </motion.div>
                                                ))
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    {/* Financial Controls */}
                                    <div className="p-8 bg-white border-t border-gray-100 space-y-6 shadow-[0_-10px_30px_-15px_rgba(0,0,0,0.05)]">
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center">
                                                <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Subtotal</span>
                                                <span className="text-sm font-bold text-gray-900">₹{formData.subtotal?.toLocaleString()}</span>
                                            </div>

                                            {/* Discount Block */}
                                            <div className="bg-gray-50 p-4 rounded-2xl space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Discount</span>
                                                    <div className="flex bg-white rounded-lg p-0.5 border border-gray-100">
                                                        <button
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, discountType: 'Percentage' })}
                                                            className={`p-1.5 rounded-md transition-all ${formData.discountType === 'Percentage' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-600'}`}
                                                        >
                                                            <Percent size={12} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, discountType: 'Fixed' })}
                                                            className={`p-1.5 rounded-md transition-all ${formData.discountType === 'Fixed' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-600'}`}
                                                        >
                                                            <IndianRupee size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        value={formData.discount || ''}
                                                        onChange={e => setFormData({ ...formData, discount: parseInt(e.target.value) || 0 })}
                                                        placeholder="0"
                                                        className="w-full bg-white border-2 border-transparent focus:border-blue-500 rounded-xl px-4 py-2 text-sm font-black"
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Tax (GST {formData.taxPercentage}%)</span>
                                                <span className="text-sm font-bold text-gray-900">+ ₹{formData.taxAmount?.toLocaleString()}</span>
                                            </div>
                                        </div>

                                        <div className="pt-6 border-t-2 border-dashed border-gray-100 flex justify-between items-end">
                                            <div>
                                                <div className="text-[10px] font-black uppercase text-blue-600 tracking-[0.2em] mb-1">Grand Total</div>
                                                <div className="text-3xl font-black text-gray-900 tracking-tighter">₹{formData.totalAmount?.toLocaleString()}</div>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className="text-[8px] font-bold text-gray-400 uppercase mb-2">Quotation Status</span>
                                                <select
                                                    value={formData.status}
                                                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                                                    className={`text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border-2 ${formData.status === 'Approved' ? 'bg-emerald-50 border-emerald-500 text-emerald-600' :
                                                        formData.status === 'Draft' ? 'bg-gray-50 border-gray-200 text-gray-600' :
                                                            'bg-blue-50 border-blue-500 text-blue-600'
                                                        }`}
                                                >
                                                    <option value="Draft">Draft</option>
                                                    <option value="Sent">Sent</option>
                                                    <option value="Approved">Approved</option>
                                                    <option value="Rejected">Rejected</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 pt-4">
                                            <button type="button" onClick={handlePrint} className="flex items-center justify-center space-x-2 py-3.5 bg-gray-50 text-gray-700 rounded-2xl text-xs font-bold hover:bg-gray-100 transition-all active:scale-95 shadow-sm">
                                                <Printer size={16} /> <span>Print PDF</span>
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={isSaving}
                                                className="flex items-center justify-center py-3.5 bg-blue-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-xl shadow-blue-500/30"
                                            >
                                                {isSaving ? 'Saving...' : 'Publish Quote'}
                                            </button>
                                        </div>

                                        {formData.status === 'Approved' && (
                                            <button
                                                type="button"
                                                onClick={handleConvertToService}
                                                disabled={isSaving}
                                                className="w-full mt-3 flex items-center justify-center py-4 bg-emerald-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-600 transition-all active:scale-95 shadow-xl shadow-emerald-500/30"
                                            >
                                                <Zap size={16} className="mr-2" /> Convert to Active Service
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Terms Snippets */}
                                <div className="bg-orange-50/50 p-6 rounded-[2rem] border border-orange-100/50 space-y-4">
                                    <div className="flex items-center space-x-2 text-orange-600">
                                        <Info size={16} />
                                        <span className="text-[10px] font-black uppercase tracking-widest">Terms & Conditions</span>
                                    </div>
                                    <textarea
                                        value={formData.terms || ''}
                                        onChange={e => setFormData({ ...formData, terms: e.target.value })}
                                        className="w-full bg-white/80 border-none rounded-2xl p-4 text-[11px] font-medium leading-relaxed text-gray-600 h-32 resize-none shadow-inner"
                                    />
                                </div>

                            </div>
                        </div>
                    </form>
                </motion.div>
            </div>

            {/* --- PRINT ONLY A4 TEMPLATE --- */}
            <div className="hidden print:block fixed inset-0 min-h-screen bg-white text-black p-12 z-[99999] overflow-visible print-container">
                <style>{`
                    @media print {
                        @page { size: A4; margin: 0; }
                        body { 
                            visibility: hidden; 
                            background: white !important;
                            margin: 0; padding: 0;
                        }
                        #root, .pl-64, main, .max-w-6xl { 
                            display: block !important; 
                            margin: 0 !important; 
                            padding: 0 !important; 
                            width: 100% !important; 
                        }
                        .print-container { 
                            visibility: visible !important;
                            display: block !important;
                            position: absolute !important;
                            left: 0 !important;
                            top: 0 !important;
                            width: 100% !important;
                            padding: 40px !important;
                            margin: 0 !important;
                            z-index: 10000 !important;
                        }
                        .print-container * {
                            visibility: visible !important;
                        }
                        /* Force hide everything else */
                        nav, aside, header, .no-print, .modal-backdrop, [role="dialog"] > div:first-child { 
                            display: none !important; 
                        }
                    }
                `}</style>
                <div className="max-w-4xl mx-auto font-sans">
                    {/* Header */}
                    <div className="flex justify-between items-start border-b-4 border-gray-900 pb-8 mb-8">
                        <div className="flex items-start">
                            <img src="/kpmlogoo.png" alt="KPM Logo" className="h-16 w-auto mr-6" />
                            <div>
                                <h1 className="text-xl font-black tracking-widest text-gray-900 uppercase">KPM Digital Solutions</h1>
                                <p className="text-[10px] font-black text-blue-600 tracking-[0.3em] mt-0.5 uppercase">Create . Analyse . Grow</p>
                                <p className="text-[10px] text-gray-500 mt-4 leading-relaxed max-w-[280px]">
                                    A 309, Solitarie Business Park, Near Jivan Vikas High School, Boisar Road, Palghar - 401404<br />
                                    Email: info@kpmdigitalsolutions.in<br />
                                    Phone: +91 9326505645
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            <h2 className="text-3xl font-black text-gray-300 uppercase tracking-widest mb-4">Quotation</h2>
                            <div className="text-sm space-y-1">
                                <p><span className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mr-2">Quote #</span> <span className="font-black text-gray-900">{formData.quotationNumber}</span></p>
                                <p><span className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mr-2">Date</span> <span className="font-bold text-gray-900">{format(new Date(), 'dd MMM yyyy')}</span></p>
                                <p><span className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mr-2">Valid Till</span> <span className="font-bold text-gray-900">{format(new Date(formData.validTill || new Date()), 'dd MMM yyyy')}</span></p>
                            </div>
                        </div>
                    </div>

                    {/* Client Bill To */}
                    <div className="mb-12">
                        <h3 className="font-black text-gray-400 uppercase tracking-[0.2em] text-[10px] mb-3">Prepared For</h3>
                        <div className="p-6 bg-gray-50 border border-gray-100 rounded-2xl">
                            <p className="text-base font-black text-gray-900 mb-1">{currentClient?.company || 'Client Company'}</p>
                            <p className="text-sm font-bold text-gray-700">{currentClient?.name || 'Contact Name'}</p>
                            <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
                                {currentClient?.address ? `${currentClient.address.streetAddress}, ${currentClient.address.city}, ${currentClient.address.pincode}` : 'Client Address'}<br />
                                {currentClient?.email} {currentClient?.phone && `| ${currentClient.phone}`}
                            </p>
                        </div>
                    </div>

                    {formData.subject && (
                        <div className="mb-10 p-5 bg-blue-50/30 border-l-4 border-blue-600 rounded-r-2xl">
                            <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 block mb-1">Subject / Project</span>
                            <p className="text-sm font-bold text-gray-900 italic">" {formData.subject} "</p>
                        </div>
                    )}

                    {/* Deliverables Table */}
                    <div className="min-h-[300px]">
                        <table className="w-full text-left border-collapse mb-12">
                            <thead>
                                <tr className="border-b-2 border-gray-900">
                                    <th className="py-4 font-black text-gray-900 uppercase tracking-widest text-[10px]">Description & Deliverables</th>
                                    <th className="py-4 font-black text-gray-900 uppercase tracking-widest text-[10px] text-right w-32">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {formData.services?.map((item) => (
                                    <tr key={item.id}>
                                        <td className="py-6">
                                            <p className="font-bold text-gray-900 text-sm mb-1">{item.title}</p>
                                            <p className="text-xs text-gray-500 leading-relaxed pr-8">{item.description}</p>
                                        </td>
                                        <td className="py-6 text-right font-black text-gray-900 text-sm align-top">₹{item.price?.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="flex justify-end mb-16">
                        <div className="w-full sm:w-80 space-y-4">
                            <div className="flex justify-between items-center text-sm font-bold text-gray-600">
                                <span className="uppercase tracking-widest text-[10px]">Subtotal</span>
                                <span>₹{formData.subtotal?.toLocaleString()}</span>
                            </div>

                            {!!formData.discount && (
                                <div className="flex justify-between items-center text-sm font-bold text-gray-600">
                                    <span className="uppercase tracking-widest text-[10px]">Discount</span>
                                    <span className="text-red-500">- ₹{(formData.discountType === 'Percentage' ? ((formData.subtotal || 0) * (formData.discount || 0) / 100) : (formData.discount)).toLocaleString()}</span>
                                </div>
                            )}

                            <div className="flex justify-between items-center text-sm font-bold text-gray-600">
                                <span className="uppercase tracking-widest text-[10px]">Tax (GST {formData.taxPercentage}%)</span>
                                <span>+ ₹{formData.taxAmount?.toLocaleString()}</span>
                            </div>

                            <div className="flex justify-between items-end pt-4 border-t-4 border-gray-900">
                                <span className="font-black text-gray-900 uppercase tracking-widest text-xs">Grand Total</span>
                                <span className="text-xl sm:text-2xl font-black text-gray-900 tracking-tighter">₹{formData.totalAmount?.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    {/* Terms and Signatures */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mt-16 pt-12 border-t border-gray-100">
                        <div>
                            <h3 className="font-black text-gray-400 uppercase tracking-[0.2em] text-[10px] mb-4">Terms & Conditions</h3>
                            <p className="text-[10px] text-gray-500 whitespace-pre-line leading-relaxed pb-8 border-b border-gray-100 mb-6">
                                {formData.terms}
                            </p>

                            {/* Bank Details */}
                            <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100">
                                <h3 className="font-black text-gray-400 uppercase tracking-[0.2em] text-[10px] mb-3">Bank Details for Payment</h3>
                                <div className="grid grid-cols-1 gap-2 text-[10px]">
                                    <p><span className="font-bold text-gray-400 uppercase mr-2 w-20 inline-block">Bank:</span> <span className="font-black text-gray-900">HDFC Bank</span></p>
                                    <p><span className="font-bold text-gray-400 uppercase mr-2 w-20 inline-block">A/c Name:</span> <span className="font-black text-gray-900">KPM Digital Solutions</span></p>
                                    <p><span className="font-bold text-gray-400 uppercase mr-2 w-20 inline-block">A/c No:</span> <span className="font-black text-gray-900">50200087456321</span></p>
                                    <p><span className="font-bold text-gray-400 uppercase mr-2 w-20 inline-block">IFSC:</span> <span className="font-black text-gray-900">HDFC0001234</span></p>
                                    <p><span className="font-bold text-gray-400 uppercase mr-2 w-20 inline-block">Branch:</span> <span className="font-black text-gray-900">Palghar</span></p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col justify-end space-y-12">
                            <div className="text-center md:ml-auto w-48 mx-auto md:mx-0">
                                <div className="border-b-2 border-dashed border-gray-300 mb-3"></div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Client Acceptance</p>
                            </div>
                            <div className="text-center md:ml-auto w-48 mx-auto md:mx-0">
                                <div className="border-b-2 border-gray-900 mb-3 pt-8"></div>
                                <p className="text-[10px] font-black text-gray-900 uppercase tracking-widest">For KPM Agency</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};
