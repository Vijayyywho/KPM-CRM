import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Building2, MapPin, Phone, Mail, Globe, Instagram, Facebook, Edit2, X, ChevronRight, Trash2, Upload, Download } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getClientMasters, createClientMaster, updateClientMaster, deleteClientMaster } from '../services/crmService';
import { ClientMaster } from '../types';
import { INDIAN_STATES, STATE_CITIES_MAP } from '../utils/indiaData';

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  initialData?: ClientMaster | null;
}

const ClientModal = ({ isOpen, onClose, onSave, initialData }: ClientModalProps) => {
  const [formData, setFormData] = useState<Partial<ClientMaster>>({
    name: '',
    company: '',
    phone: '',
    email: '',
    address: { businessName: '', streetAddress: '', city: '', state: '', pincode: '' },
    socialLinks: { website: '', instagram: '', facebook: '', googleBusiness: '' },
    notes: '',
    clickupListId: '',
    status: 'Active'
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        name: '',
        company: '',
        phone: '',
        email: '',
        address: { businessName: '', streetAddress: '', city: '', state: '', pincode: '' },
        socialLinks: { website: '', instagram: '', facebook: '', googleBusiness: '' },
        notes: '',
        clickupListId: '',
        status: 'Active'
      });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (initialData?.id) {
        await updateClientMaster(initialData.id, formData);
      } else {
        await createClientMaster(formData as any);
      }
      onSave();
      onClose();
    } catch (err: any) {
      console.error("Error saving client master:", err);
      const isPermissionError = err.message?.toLowerCase().includes('permission');
      if (isPermissionError) {
        alert("Firestore Permission Denied: Please ensure you have deployed the updated firestore.rules to the Firebase Console.");
      } else {
        alert(`Error saving client: ${err.message || "Unknown error"}`);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddressChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, address: { ...prev.address!, [field]: value } }));
  };

  const handleSocialChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, socialLinks: { ...prev.socialLinks!, [field]: value } }));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-10 py-8 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
              {initialData ? 'Edit Client Profile' : 'Add New Client'}
            </h2>
            <p className="text-sm text-gray-500 mt-1 font-medium">
              Client Master Database Record
            </p>
          </div>
          <button onClick={onClose} className="p-2.5 hover:bg-gray-50 rounded-full transition-colors text-gray-400">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-10 overflow-y-auto custom-scrollbar flex-1 bg-gray-50/30">
          {/* Core Info */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em]">Core Information</h3>
              <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-2xl border border-gray-100 shadow-sm">
                <span className={`text-[10px] font-black uppercase tracking-widest ${formData.status === 'Active' ? 'text-emerald-500' : 'text-red-500'}`}>
                  {formData.status}
                </span>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: formData.status === 'Active' ? 'Inactive' : 'Active' })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${formData.status === 'Active' ? 'bg-emerald-500' : 'bg-gray-200'}`}
                >
                  <span
                    className={`${formData.status === 'Active' ? 'translate-x-6' : 'translate-x-1'} inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                  />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Client Name *</label>
                <input required value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Company / Brand Name *</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5"><Building2 className="w-4 h-4 text-gray-400" /></span>
                  <input required value={formData.company || ''} onChange={e => setFormData({ ...formData, company: e.target.value })} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Mobile Number</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5"><Phone className="w-4 h-4 text-gray-400" /></span>
                  <input value={formData.phone || ''} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Email Address</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5"><Mail className="w-4 h-4 text-gray-400" /></span>
                  <input type="email" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium" />
                </div>
              </div>
            </div>
          </div>

          {/* Social Profiles */}
          <div className="mb-10">
            <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Digital Presence</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Website URL</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5"><Globe className="w-4 h-4 text-gray-400" /></span>
                  <input value={formData.socialLinks?.website || ''} onChange={e => handleSocialChange('website', e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 transition-all text-sm font-medium" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Instagram Handle</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5"><Instagram className="w-4 h-4 text-gray-400" /></span>
                  <input value={formData.socialLinks?.instagram || ''} onChange={e => handleSocialChange('instagram', e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 transition-all text-sm font-medium" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Facebook Link</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5"><Facebook className="w-4 h-4 text-gray-400" /></span>
                  <input value={formData.socialLinks?.facebook || ''} onChange={e => handleSocialChange('facebook', e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 transition-all text-sm font-medium" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Google Business Link</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5"><MapPin className="w-4 h-4 text-gray-400" /></span>
                  <input value={formData.socialLinks?.googleBusiness || ''} onChange={e => handleSocialChange('googleBusiness', e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 transition-all text-sm font-medium" />
                </div>
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="mb-10">
            <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Physical Address</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-700 mb-2 block">Billing/Business Name</label>
                <input value={formData.address?.businessName || ''} onChange={e => handleAddressChange('businessName', e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-700 mb-2 block">Street Address</label>
                <input value={formData.address?.streetAddress || ''} onChange={e => handleAddressChange('streetAddress', e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">City / Urban Area</label>
                <div className="space-y-3">
                  <select
                    value={STATE_CITIES_MAP[formData.address?.state || '']?.includes(formData.address?.city || '') ? formData.address?.city : (formData.address?.city ? 'Other' : '')}
                    onChange={e => {
                      if (e.target.value !== 'Other') {
                        handleAddressChange('city', e.target.value);
                      } else {
                        handleAddressChange('city', '');
                      }
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium bg-white outline-none"
                    disabled={!formData.address?.state}
                  >
                    <option value="">{formData.address?.state ? 'Select City' : 'Select State First'}</option>
                    {formData.address?.state && STATE_CITIES_MAP[formData.address.state]?.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                    {formData.address?.state && <option value="Other">Other (Manual Entry)</option>}
                  </select>

                  {formData.address?.state && (!STATE_CITIES_MAP[formData.address.state]?.includes(formData.address.city || '') || formData.address.city === '') && (
                    <input
                      placeholder="Enter city name manually..."
                      value={formData.address?.city || ''}
                      onChange={e => handleAddressChange('city', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium animate-in fade-in slide-in-from-top-2"
                    />
                  )}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">State / Region</label>
                <select
                  value={formData.address?.state || ''}
                  onChange={e => handleAddressChange('state', e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium bg-white outline-none"
                >
                  <option value="">Select State</option>
                  {INDIAN_STATES.map(state => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block">Postal / Zip Code</label>
                <input value={formData.address?.pincode || ''} onChange={e => handleAddressChange('pincode', e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium" />
              </div>
            </div>
          </div>

          {/* Internal Configuration */}
          <div className="mb-10">
            <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Internal Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-gray-50 rounded-2xl border border-gray-100">
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block tracking-tight italic text-blue-600">ClickUp List/Folder ID (Optional)</label>
                <input
                  type="text"
                  value={formData.clickupListId || ''}
                  onChange={e => setFormData({ ...formData, clickupListId: e.target.value })}
                  placeholder="e.g. 90020303039"
                  className="w-full px-5 py-3 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all font-mono text-xs text-blue-600 outline-none"
                />
                <p className="text-[10px] text-gray-400 mt-2 ml-1">Connects this client to ClickUp for real-time task tracking.</p>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-2 block tracking-tight">Client Status</label>
                <div className="flex bg-gray-200/50 p-1 rounded-xl">
                  {(['Active', 'Inactive'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setFormData({ ...formData, status: s })}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${formData.status === s
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="mb-4">
            <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Internal Notes</h3>
            <textarea
              value={formData.notes || ''}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full p-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 transition-all text-sm font-medium text-gray-700 h-32 resize-none leading-relaxed outline-none"
              placeholder="Any specific instructions, agency relationship details, or important notes about this client..."
            />
          </div>

          <div className="pt-8 border-t border-gray-100 flex justify-end space-x-3 sticky bottom-0 bg-white/80 backdrop-blur-md p-4 rounded-b-2xl -mx-4 -mb-4 mt-6 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
            <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="px-8 py-3 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">
              {isSaving ? 'Saving...' : (initialData ? 'Update Profile' : 'Create Client')}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export const Clients = () => {
  const [clients, setClients] = useState<ClientMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientMaster | null>(null);
  const navigate = useNavigate();

  const fetchClients = async () => {
    setLoading(true);
    try {
      const data = await getClientMasters();
      setClients(data);
    } catch (err: any) {
      console.error("Error fetching clients", err);
      if (err.message?.includes('index')) {
        alert("Firestore Index Required: Please check the console and click the link to create the index for 'clients_master' (createdAt desc).");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleEdit = (client: ClientMaster, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingClient(client);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) return;
    try {
      await deleteClientMaster(id);
      fetchClients();
    } catch (error: any) {
      console.error("Error deleting client =", error);
      alert("Failed to delete client: " + error.message);
    }
  };

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      const headers = lines[0].split(',').map(h => h.trim());

      const newClients = [];
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const values = line.split(',').map(v => v.trim());
        const row: any = {};
        headers.forEach((h, index) => {
          row[h] = values[index];
        });

        const clientData: Partial<ClientMaster> = {
          company: row['Company'] || '',
          name: row['Contact Name'] || '',
          email: row['Email'] || '',
          phone: row['Phone'] || '',
          status: (row['Status'] === 'Inactive') ? 'Inactive' : 'Active',
          address: {
            city: row['City'] || '',
            state: row['State'] || '',
            pincode: row['Pincode'] || '',
            streetAddress: '',
            businessName: row['Company'] || ''
          },
          clickupListId: row['ClickUp List ID'] || ''
        };
        if (clientData.company) newClients.push(clientData);
      }

      if (newClients.length === 0) return alert("No valid clients found in CSV.");

      if (confirm(`Import ${newClients.length} clients from CSV?`)) {
        setLoading(true);
        try {
          await Promise.all(newClients.map(c => createClientMaster(c)));
          setLoading(false);
          alert("Import successful!");
          fetchClients();
        } catch (error: any) {
          setLoading(false);
          alert("Import failed: " + error.message);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset for next upload
  };

  const handleExportCSV = () => {
    const headers = ['Company', 'Contact Name', 'Email', 'Phone', 'Status', 'City', 'State', 'Pincode', 'ClickUp List ID'];
    const rows = clients.map(c => [
      c.company || '',
      c.name || '',
      c.email || '',
      c.phone || '',
      c.status || 'Active',
      c.address?.city || '',
      c.address?.state || '',
      c.address?.pincode || '',
      c.clickupListId || ''
    ]);

    const csvContent = [headers, ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `KPM_Clients_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredClients = clients.filter(c => {
    const name = c.name || '';
    const company = c.company || '';
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase()) ||
      company.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || (c.status || 'Active') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-extrabold text-gray-900 tracking-tight leading-tight text-center sm:text-left">Client Master</h1>
          <p className="text-sm font-medium text-gray-500 mt-1 text-center sm:text-left">Manage {clients.length} global client profiles and metadata.</p>
        </div>
        <div className="flex flex-wrap justify-center sm:justify-end gap-3">
          <button
            onClick={handleExportCSV}
            className="flex-1 sm:flex-none flex items-center justify-center px-4 sm:px-6 py-3.5 bg-white border border-gray-200 text-gray-700 rounded-2xl text-xs sm:text-sm font-bold hover:bg-gray-50 transition-all shadow-sm active:scale-95"
          >
            <Download className="h-4 w-4 mr-2" /> Export
          </button>
          <label className="flex-1 sm:flex-none flex items-center justify-center px-4 sm:px-6 py-3.5 bg-white border border-gray-200 text-gray-700 rounded-2xl text-xs sm:text-sm font-bold hover:bg-gray-50 transition-all cursor-pointer shadow-sm active:scale-95">
            <Upload className="h-4 w-4 mr-2" /> Import
            <input type="file" accept=".csv" className="hidden" onChange={handleCSVUpload} />
          </label>
          <button
            onClick={() => { setEditingClient(null); setIsModalOpen(true); }}
            className="w-full sm:w-auto flex items-center justify-center px-6 py-3.5 bg-blue-600 text-white rounded-2xl text-sm font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 hover:shadow-blue-600/30 hover:-translate-y-0.5"
          >
            <Plus className="h-5 w-5 mr-2" /> Add Client
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 mb-8 items-stretch lg:items-center">
        <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center flex-1 lg:max-w-md">
          <Search className="h-5 w-5 text-gray-400 ml-3" />
          <input
            type="text"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-3 pr-4 py-3 border-none rounded-xl focus:ring-0 text-sm font-medium bg-transparent"
          />
        </div>

        <div className="flex bg-gray-100/50 p-1.5 rounded-2xl border border-gray-100 w-full lg:w-auto">
          {(['All', 'Active', 'Inactive'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`flex-1 lg:flex-none px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${statusFilter === status
                ? 'bg-white text-blue-600 shadow-sm ring-1 ring-gray-100'
                : 'text-gray-400 hover:text-gray-600'
                }`}
            >
              {status}
            </button>
          ))}
        </div>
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
                  <th className="px-8 py-4">Client</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Contact Info</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Digital</th>
                  <th className="px-8 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filteredClients.map(client => (
                    <motion.tr
                      key={client.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      onClick={() => navigate(`/clients/${client.id}`)}
                      className="border-b border-gray-50 hover:bg-gray-50/30 transition-colors group cursor-pointer"
                    >
                      <td className="px-8 py-5">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center text-blue-600 font-black text-lg shadow-inner border border-blue-100/50 shrink-0">
                            {(client.company || client.name || 'C').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-extrabold text-gray-900 text-sm tracking-tight">{client.company || 'Unnamed Company'}</div>
                            <div className="text-xs font-medium text-gray-500 flex items-center mt-0.5">
                              {client.name || 'No Contact Name'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${client.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                          <div className={`w-1.5 h-1.5 rounded-full mr-2 ${client.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          {client.status || 'Active'}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="space-y-1.5">
                          {client.email && (
                            <div className="flex items-center text-xs text-gray-600 font-medium">
                              <Mail className="w-3.5 h-3.5 mr-2 text-gray-400 shrink-0" />
                              <span className="truncate max-w-[180px]">{client.email}</span>
                            </div>
                          )}
                          {client.phone && (
                            <div className="flex items-center text-xs text-gray-600 font-medium">
                              <Phone className="w-3.5 h-3.5 mr-2 text-gray-400 shrink-0" />
                              <span className="truncate max-w-[180px]">{client.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        {client.address?.city ? (
                          <div className="flex items-center text-xs text-gray-600 font-medium">
                            <MapPin className="w-3.5 h-3.5 mr-2 text-gray-400 shrink-0" />
                            <span className="truncate max-w-[180px]">{client.address.city}{client.address.state ? `, ${client.address.state}` : ''}</span>
                          </div>
                        ) : <span className="text-xs text-gray-400 italic">N/A</span>}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex space-x-2">
                          {client.socialLinks?.instagram && <Instagram className="w-4 h-4 text-pink-500 hover:scale-110 transition-transform" />}
                          {client.socialLinks?.facebook && <Facebook className="w-4 h-4 text-blue-600 hover:scale-110 transition-transform" />}
                          {client.socialLinks?.website && <Globe className="w-4 h-4 text-gray-400 hover:scale-110 transition-transform" />}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => handleEdit(client, e)}
                            className="p-2.5 bg-white border border-gray-100 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all shadow-sm active:scale-95 inline-flex items-center justify-center"
                            title="Edit Client"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={(e) => handleDelete(client.id, client.company || 'this client', e)}
                            className="p-2.5 bg-white border border-gray-100 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all shadow-sm active:scale-95 inline-flex items-center justify-center"
                            title="Delete Client"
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

            {filteredClients.length === 0 && !loading && (
              <div className="py-24 text-center border-t border-gray-50">
                <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Search className="h-8 w-8 text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">No clients found</h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">Get started by adding your first client to the master database.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <ClientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={fetchClients}
        initialData={editingClient}
      />
    </div>
  );
};
