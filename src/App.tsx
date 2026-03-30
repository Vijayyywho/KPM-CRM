import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Clients } from './pages/Clients';
import { ClientDetail } from './pages/ClientDetail';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Services } from './pages/Services';
import { Payments } from './pages/Payments';
import { Invoices } from './pages/Invoices';
import { Quotations } from './pages/Quotations';



import { Contracts } from './pages/Contracts';
export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="clients" element={<Clients />} />
          <Route path="clients/:id" element={<ClientDetail />} />
          <Route path="services" element={<Services />} />
          <Route path="invoices" element={<Invoices />} />



          <Route path="payments" element={<Payments />} />
          <Route path="quotations" element={<Quotations />} />
          <Route path="contracts" element={<Contracts />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="tasks" element={<Dashboard />} />
        </Route>
      </Routes>
    </Router>
  );
}
