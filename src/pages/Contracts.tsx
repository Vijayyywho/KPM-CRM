import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, FileSignature, CheckCircle, Clock, XCircle, Trash2, Edit, ExternalLink, Calendar } from 'lucide-react';
import { getClientMasters, getAllContracts, deleteContract } from '../services/crmService';
import { ContractDocument, ClientMaster } from '../types';
import { ContractModal } from '../components/crm';
import { format } from 'date-fns';

export const Contracts = () => {
    const [contracts, setContracts] = useState<ContractDocument[]>([]);
    const [clients, setClients] = useState<ClientMaster[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingContract, setEditingContract] = useState<ContractDocument | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [clientsData, contractsData] = await Promise.all([
                getClientMasters(),
                getAllContracts()
            ]);
            setClients(clientsData);
            setContracts(contractsData);
        } catch (err: any) {
            console.error("Error fetching contracts:", err);
            alert("Error loading data: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!window.confirm(`Are you sure you want to delete this contract?`)) return;
        try {
            await deleteContract(id);
            fetchData();
        } catch (err: any) {
            alert("Failed to delete contract: " + err.message);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const getClientName = (id: string) => {
        const c = clients.find(c => c.id === id);
        return c ? c.company : 'Unknown Client';
    };

    const filteredContracts = contracts.filter(c =>
        getClientName(c.clientId).toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getStatusBadge = (status: ContractDocument['status']) => {
        switch (status) {
            case 'Active':
                return <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center w-fit"><CheckCircle size={10} className="mr-1" /> Active</span>;
            case 'Expiring Soon':
                return <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center w-fit"><Clock size={10} className="mr-1" /> Expiring Soon</span>;
            case 'Expired':
                return <span className="bg-red-100 text-red-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center w-fit"><XCircle size={10} className="mr-1" /> Expired</span>;
            case 'Terminated':
                return <span className="bg-gray-200 text-gray-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center w-fit">Terminated</span>;
            case 'Draft':
                return <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center w-fit">Draft</span>;
            default:
                return <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider w-fit">Unknown</span>;
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 max-w-[1200px] mx-auto pb-20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="text-center sm:text-left">
                    <h1 className="text-2xl sm:text-[32px] font-extrabold text-gray-900 tracking-tight leading-tight">Contracts</h1>
                    <p className="text-sm font-medium text-gray-500 mt-1">Manage and track client agreements and legal documents.</p>
                </div>
                <button
                    onClick={() => { setEditingContract(null); setIsModalOpen(true); }}
                    className="w-full sm:w-auto flex items-center justify-center px-6 py-3.5 bg-blue-600 text-white rounded-2xl text-sm font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 hover:shadow-blue-600/30 hover:-translate-y-0.5"
                >
                    <Plus className="h-5 w-5 mr-2" /> New Contract
                </button>
            </div>

            <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center mb-8 w-full max-w-md mx-auto sm:mx-0">
                <Search className="h-5 w-5 text-gray-400 ml-3" />
                <input
                    type="text"
                    placeholder="Search client contracts..."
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
                                    <th className="px-8 py-5">Client & Contract</th>
                                    <th className="px-6 py-5">Duration</th>
                                    <th className="px-6 py-5">Value</th>
                                    <th className="px-6 py-5">Status</th>
                                    <th className="px-8 py-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                <AnimatePresence>
                                    {filteredContracts.map(contract => (
                                        <motion.tr
                                            key={contract.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.2 }}
                                            className="border-b border-gray-50 hover:bg-gray-50/30 transition-colors group cursor-pointer"
                                            onClick={() => { setEditingContract(contract); setIsModalOpen(true); }}
                                        >
                                            <td className="px-8 py-5">
                                                <div className="flex items-center space-x-4">
                                                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 border border-blue-100">
                                                        <FileSignature size={18} />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-gray-900 text-sm tracking-tight">{getClientName(contract.clientId)}</div>
                                                        <div className="text-xs font-medium text-gray-500 mt-0.5">
                                                            {contract.fileUrl ? (
                                                                <a
                                                                    href={contract.fileUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-blue-500 hover:underline flex items-center"
                                                                    onClick={(e) => e.stopPropagation()}
                                                                >
                                                                    View Document <ExternalLink size={10} className="ml-1" />
                                                                </a>
                                                            ) : 'No document linked'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex items-center text-sm font-bold text-gray-900">
                                                    <Calendar size={14} className="mr-2 text-gray-400" />
                                                    {format(new Date(contract.startDate), 'MMM dd, yyyy')} - {format(new Date(contract.endDate), 'MMM dd, yyyy')}
                                                </div>
                                                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">
                                                    Term Duration
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="font-black text-gray-900 text-base">₹{contract.contractValue?.toLocaleString()}</div>
                                                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Total Value</div>
                                            </td>
                                            <td className="px-6 py-5">
                                                {getStatusBadge(contract.status)}
                                            </td>
                                            <td className="px-8 py-5 text-right whitespace-nowrap">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setEditingContract(contract);
                                                            setIsModalOpen(true);
                                                        }}
                                                        className="p-2 bg-white border border-gray-100 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all shadow-sm active:scale-95 inline-flex items-center"
                                                        title="Edit"
                                                    >
                                                        <Edit size={16} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleDelete(contract.id || '', e)}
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

                        {filteredContracts.length === 0 && !loading && (
                            <div className="py-24 text-center border-t border-gray-50">
                                <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                                    <FileSignature className="h-8 w-8 text-gray-300" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-2">No contracts found</h3>
                                <p className="text-sm text-gray-500 max-w-sm mx-auto">Track legal agreements, terms, and renewal dates for your clients.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <ContractModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={fetchData}
                clients={clients}
                initialData={editingContract}
            />
        </div>
    );
};
