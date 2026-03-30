import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import {
  Settings as SettingsIcon, Building2, Mail, Phone, MapPin,
  Globe, Key, Layout, Save, CheckCircle2, AlertCircle,
  CreditCard, ShieldCheck, Zap
} from 'lucide-react';
import { AgencySettings } from '../types';
import { getAgencySettings, updateAgencySettings } from '../services/crmService';

export const Settings = () => {
  const [settings, setSettings] = useState<AgencySettings>({
    agencyName: '',
    email: '',
    phone: '',
    address: '',
    taxId: '',
    invoicePrefix: 'INV-',
    clickupApiKey: '',
    clickupWorkspaceId: ''
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const data = await getAgencySettings();
      if (data) {
        setSettings(data);
        // Sync to local
        localStorage.setItem('kpm_agency_settings', JSON.stringify(data));
      } else {
        // Fallback to local
        const localData = localStorage.getItem('kpm_agency_settings');
        if (localData) {
          setSettings(JSON.parse(localData));
        }
      }
    } catch (error) {
      console.error("Error fetching settings", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);
    try {
      await updateAgencySettings(settings);

      // Update ClickUp keys in localStorage for fallback/primary use
      localStorage.setItem('kpm_clickup_api_key', settings.clickupApiKey || '');
      localStorage.setItem('kpm_clickup_workspace_id', settings.clickupWorkspaceId || '');
      localStorage.setItem('kpm_agency_settings', JSON.stringify(settings));

      setMessage({ type: 'success', text: 'Settings updated successfully!' });
    } catch (error: any) {
      console.warn("Firestore Save Failed, using Local Fallback:", error);

      // Fallback: Always save to localStorage even if Firestore fails
      localStorage.setItem('kpm_clickup_api_key', settings.clickupApiKey || '');
      localStorage.setItem('kpm_clickup_workspace_id', settings.clickupWorkspaceId || '');
      localStorage.setItem('kpm_agency_settings', JSON.stringify(settings));

      if (error.message?.includes('permission') || error.code === 'permission-denied') {
        setMessage({
          type: 'success',
          text: 'Configuration Saved Locally! (Cloud sync failed due to Firebase permissions)'
        });
      } else {
        setMessage({ type: 'error', text: `Error saving: ${error.message || 'Check your connection.'}` });
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center">
            <SettingsIcon className="mr-3 text-blue-600" size={32} />
            Agency Settings
          </h1>
          <p className="text-gray-500 font-medium mt-2">
            Configure your agency profile, invoice defaults, and third-party integrations.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-8 pb-20">
        {/* Agency Profile */}
        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
              <Building2 size={20} />
            </div>
            <h2 className="text-sm font-black uppercase tracking-widest text-gray-900">Agency Identity</h2>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Official Agency Name</label>
              <input
                required
                value={settings.agencyName}
                onChange={e => setSettings({ ...settings, agencyName: e.target.value })}
                className="w-full px-5 py-3 rounded-2xl border-2 border-gray-50 focus:border-blue-500 outline-none font-bold transition-all"
                placeholder="e.g. KPM Meta"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Support Email</label>
              <input
                type="email"
                value={settings.email || ''}
                onChange={e => setSettings({ ...settings, email: e.target.value })}
                className="w-full px-5 py-3 rounded-2xl border-2 border-gray-50 focus:border-blue-500 outline-none font-bold transition-all"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Contact Phone</label>
              <input
                value={settings.phone || ''}
                onChange={e => setSettings({ ...settings, phone: e.target.value })}
                className="w-full px-5 py-3 rounded-2xl border-2 border-gray-50 focus:border-blue-500 outline-none font-bold transition-all"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Business Address</label>
              <textarea
                value={settings.address || ''}
                onChange={e => setSettings({ ...settings, address: e.target.value })}
                className="w-full px-5 py-3 rounded-2xl border-2 border-gray-50 focus:border-blue-500 outline-none font-bold transition-all"
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Billing & Invoices */}
        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex items-center space-x-3">
            <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
              <CreditCard size={20} />
            </div>
            <h2 className="text-sm font-black uppercase tracking-widest text-gray-900">Billing Configuration</h2>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Tax / GST Number</label>
              <input
                value={settings.taxId || ''}
                onChange={e => setSettings({ ...settings, taxId: e.target.value })}
                className="w-full px-5 py-3 rounded-2xl border-2 border-gray-50 focus:border-blue-500 outline-none font-bold transition-all"
                placeholder="e.g. GSTINXXXXXXXX"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block">Invoice Prefix</label>
              <input
                value={settings.invoicePrefix || ''}
                onChange={e => setSettings({ ...settings, invoicePrefix: e.target.value })}
                className="w-full px-5 py-3 rounded-2xl border-2 border-gray-50 focus:border-blue-500 outline-none font-bold transition-all"
                placeholder="INV-"
              />
            </div>
          </div>
        </div>

        {/* Integrations */}
        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
              <Zap size={20} />
            </div>
            <h2 className="text-sm font-black uppercase tracking-widest text-gray-900">Third-Party Integrations</h2>
          </div>
          <div className="p-8 space-y-6">
            <div className="bg-blue-50/50 p-6 rounded-3xl border border-blue-100 flex items-start space-x-4">
              <div className="p-3 bg-white rounded-2xl shadow-sm">
                <Layout className="text-blue-600" size={24} />
              </div>
              <div>
                <h3 className="text-sm font-black text-blue-900 uppercase tracking-tight">ClickUp API Integration</h3>
                <p className="text-xs text-blue-700 mt-1 font-medium">Linking ClickUp allows the OS to pull real-time task data from your agency workspaces.</p>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 block flex items-center justify-between">
                ClickUp API Key
                {import.meta.env.VITE_CLICKUP_API_KEY && (
                  <span className="text-[9px] bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-black">System Detected</span>
                )}
              </label>
              <input
                type="password"
                value={settings.clickupApiKey || ''}
                onChange={e => setSettings({ ...settings, clickupApiKey: e.target.value })}
                className="w-full px-5 py-3 rounded-2xl border-2 border-gray-50 focus:border-blue-500 outline-none font-bold transition-all font-mono"
                placeholder={import.meta.env.VITE_CLICKUP_API_KEY ? "Using System Default (.env)" : "pk_..."}
              />
              {import.meta.env.VITE_CLICKUP_API_KEY && !settings.clickupApiKey && (
                <p className="text-[10px] text-blue-500 mt-1 font-bold italic">Using API key from environment configuration.</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-8">
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className={`flex items-center px-6 py-3 rounded-2xl text-sm font-bold ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'
                  }`}
              >
                {message.type === 'success' ? <CheckCircle2 size={18} className="mr-2" /> : <AlertCircle size={18} className="mr-2" />}
                {message.text}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={isSaving}
            className="ml-auto flex items-center px-10 py-4 bg-gray-900 text-white rounded-[1.5rem] font-black uppercase tracking-widest shadow-xl shadow-gray-200 hover:bg-black transition-all active:scale-95 disabled:opacity-50"
          >
            {isSaving ? 'Synchronizing...' : (
              <><Save size={18} className="mr-2" /> Save Configuration</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
