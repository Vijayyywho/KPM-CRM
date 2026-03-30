import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, FileText, CheckCircle, Clock, XCircle, Printer, Download, Trash2, FileSignature } from 'lucide-react';
import { getClientMasters, deleteQuotation, convertQuotationToContract } from '../services/crmService';
import { generateQuotationPDF } from '../utils/pdfGenerator';
import { getDocs, collection, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { QuotationRecord, ClientMaster } from '../types';
import { QuotationModal } from '../components/crm';
import { format } from 'date-fns';

export const Quotations = () => {
    const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
    const [clients, setClients] = useState<ClientMaster[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingQuotation, setEditingQuotation] = useState<QuotationRecord | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const clientsData = await getClientMasters();
            setClients(clientsData);

            // Fetch all quotations globally
            const qSnap = await getDocs(query(collection(db, 'quotations'), orderBy('createdAt', 'desc')));
            const quots = qSnap.docs.map(d => d.data() as QuotationRecord);
            setQuotations(quots);
        } catch (err: any) {
            console.error("Error fetching quotations:", err);
            // Fallback if index is missing gracefully
            if (err.message && err.message.includes('index')) {
                alert("Firestore Index Required: Please check the console and click the link to create the index for 'quotations' (createdAt desc).");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string, num: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!window.confirm(`Are you sure you want to delete quotation ${num}?`)) return;
        try {
            await deleteQuotation(id);
            fetchData();
        } catch (err: any) {
            alert("Failed to delete quotation: " + err.message);
        }
    };

    const handleDownload = (quote: QuotationRecord, e: React.MouseEvent) => {
        e.stopPropagation();
        const client = clients.find(c => c.id === quote.clientId);
        if (!client) return alert("Client not found for this quotation.");
        generateQuotationPDF(quote, client, null);
    };

    const handleConvertToContract = async (quote: QuotationRecord, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!window.confirm(`Convert quotation ${quote.quotationNumber} to a contract?`)) return;
        try {
            await convertQuotationToContract(quote);
            alert("Quotation successfully converted to contract!");
        } catch (err: any) {
            alert("Failed to convert quotation: " + err.message);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const getClientName = (id: string) => {
        const c = clients.find(c => c.id === id);
        return c ? `${c.company}` : 'Unknown Client';
    };

    const filteredQuotations = quotations.filter(q =>
        q.quotationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getClientName(q.clientId).toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getStatusBadge = (status: QuotationRecord['status']) => {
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

    return (
        <div className="space-y-8 animate-in fade-in duration-500 max-w-[1200px] mx-auto pb-20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="text-center sm:text-left">
                    <h1 className="text-2xl sm:text-[32px] font-extrabold text-gray-900 tracking-tight leading-tight">Quotations</h1>
                    <p className="text-sm font-medium text-gray-500 mt-1">Manage, generate, and track client proposals.</p>
                </div>
                <button
                    onClick={() => { setEditingQuotation(null); setIsModalOpen(true); }}
                    className="w-full sm:w-auto flex items-center justify-center px-6 py-3.5 bg-blue-600 text-white rounded-2xl text-sm font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 hover:shadow-blue-600/30 hover:-translate-y-0.5"
                >
                    <Plus className="h-5 w-5 mr-2" /> New Quotation
                </button>
            </div>

            <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center mb-8 w-full max-w-md mx-auto sm:mx-0">
                <Search className="h-5 w-5 text-gray-400 ml-3" />
                <input
                    type="text"
                    placeholder="Search quotations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-3 pr-4 py-3 border-none rounded-xl focus:ring-0 text-sm font-medium bg-transparent"
                />
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
            ) : (
                <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[900px]">
                            <thead>
                                <tr className="bg-gray-50/50 border-b border-gray-100 text-[10px] uppercase tracking-widest text-gray-500 font-bold">
                                    <th className="px-8 py-5">Quote Number</th>
                                    <th className="px-6 py-5">Client</th>
                                    <th className="px-6 py-5">Amount</th>
                                    <th className="px-6 py-5">Status</th>
                                    <th className="px-8 py-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                <AnimatePresence>
                                    {filteredQuotations.map(quote => (
                                        <motion.tr
                                            key={quote.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.2 }}
                                            className="border-b border-gray-50 hover:bg-gray-50/30 transition-colors group cursor-pointer"
                                            onClick={() => { setEditingQuotation(quote); setIsModalOpen(true); }}
                                        >
                                            <td className="px-8 py-5">
                                                <div className="flex items-center space-x-4">
                                                    <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 shrink-0 border border-orange-100">
                                                        <FileText size={18} />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-gray-900 text-sm tracking-tight">{quote.quotationNumber}</div>
                                                        <div className="text-xs font-medium text-gray-500 mt-0.5">
                                                            Valid till: {format(new Date(quote.validTill), 'MMM dd')}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="font-bold text-gray-900 text-sm">{getClientName(quote.clientId)}</div>
                                                <div className="text-xs font-medium text-gray-400 mt-0.5">{quote.services?.length || 0} line items</div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="font-black text-gray-900 text-base">₹{quote.totalAmount?.toLocaleString()}</div>
                                                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">GST Included</div>
                                            </td>
                                            <td className="px-6 py-5">
                                                {getStatusBadge(quote.status)}
                                            </td>
                                            <td className="px-8 py-5 text-right whitespace-nowrap">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={(e) => handleDownload(quote, e)}
                                                        className="p-2 bg-white border border-gray-100 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all shadow-sm active:scale-95 inline-flex items-center"
                                                        title="Download PDF"
                                                    >
                                                        <Download size={16} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setEditingQuotation(quote);
                                                            setIsModalOpen(true);
                                                        }}
                                                        className="p-2 bg-white border border-gray-100 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all shadow-sm active:scale-95 inline-flex items-center"
                                                        title="View / Edit"
                                                    >
                                                        <Printer size={16} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleConvertToContract(quote, e)}
                                                        className="p-2 bg-white border border-gray-100 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all shadow-sm active:scale-95 inline-flex items-center"
                                                        title="Convert to Contract"
                                                    >
                                                        <FileSignature size={16} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleDelete(quote.id || '', quote.quotationNumber, e)}
                                                        className="p-2 bg-white border border-gray-100 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all shadow-sm active:scale-95 inline-flex items-center"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </tbody>
                        </table>

                        {filteredQuotations.length === 0 && !loading && (
                            <div className="py-24 text-center border-t border-gray-50">
                                <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                                    <FileText className="h-8 w-8 text-gray-300" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-2">No quotations found</h3>
                                <p className="text-sm text-gray-500 max-w-sm mx-auto">Create beautiful proposals and quotes for your clients to review.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Render the global Quotation Modal */}
            <QuotationModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={fetchData}
                clients={clients}
                initialData={editingQuotation}
            />
        </div>
    );
};
