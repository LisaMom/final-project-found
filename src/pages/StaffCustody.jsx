import React, { useState, useEffect } from 'react';
import { ShieldCheck, Building2, PackageCheck, UserCheck, Plus, Check } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const StaffCustody = () => {
  const { user } = useAuth();
  const [custodyList, setCustodyList] = useState([]);
  const [itemsList, setItemsList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [collectorName, setCollectorName] = useState('');
  const [collectorIdCard, setCollectorIdCard] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCustody = async () => {
    setLoading(true);
    try {
      const res = await api.get('/staff/custody');
      setCustodyList(res.data.custody || []);

      const itemsRes = await api.get('/items?limit=50');
      setItemsList(itemsRes.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustody();
  }, []);

  const handleMarkCollected = async (e) => {
    e.preventDefault();
    if (!selectedItemId || !collectorName || !collectorIdCard) return;

    setSubmitting(true);
    try {
      await api.post('/staff/custody', {
        itemId: selectedItemId,
        action: 'MARK_COLLECTED',
        collectorName,
        collectorIdCard
      });
      setModalOpen(false);
      setCollectorName('');
      setCollectorIdCard('');
      fetchCustody();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkHeld = async (itemId) => {
    try {
      await api.post('/staff/custody', {
        itemId,
        action: 'MARK_HELD'
      });
      fetchCustody();
    } catch (err) {
      console.error(err);
    }
  };

  if (!user || !['ADMIN', 'MODERATOR', 'ISTAD_MEMBER'].includes(user.role)) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">ISTAD Staff Access Required</h2>
        <p className="text-xs text-slate-500">Only ISTAD institute staff and security officers can manage office custody logs.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2">
            <Building2 className="w-4 h-4" />
            <span>Campus Office Custody Registry</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">Institute Office Handover Log</h1>
          <p className="text-xs text-slate-500">Log high-value items deposited at Building A security office and record student collection signatures.</p>
        </div>

        <Button variant="primary" icon={Plus} onClick={() => setModalOpen(true)}>
          Log Item Collection
        </Button>
      </div>

      {/* Held at Office Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 font-bold text-sm text-slate-900">
          Items Currently Held at Office
        </div>

        {custodyList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No items currently logged in custody.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {custodyList.map((entry) => (
              <div key={entry.id} className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={entry.status === 'collected' ? 'returned' : 'pending'}>
                      {entry.status.toUpperCase().replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{entry.itemTitle}</h4>
                  <p className="text-xs text-slate-500">Held by: {entry.heldByStaff}</p>
                  {entry.collectorName && (
                    <p className="text-xs text-emerald-700 font-semibold">
                      Collected by: {entry.collectorName} (ID: {entry.collectorIdCard})
                    </p>
                  )}
                </div>

                {entry.status === 'held_at_office' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedItemId(entry.itemId);
                      setModalOpen(true);
                    }}
                  >
                    Mark as Collected
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Log Collection Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Item Handover & Collection"
      >
        <form onSubmit={handleMarkCollected} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase">Select Held Item</label>
            <select
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 outline-none"
              required
            >
              <option value="">-- Choose Item --</option>
              {itemsList.map((i) => (
                <option key={i.id} value={i.id}>{i.title} ({i.type})</option>
              ))}
            </select>
          </div>

          <Input
            label="Collector's Full Name"
            placeholder="e.g. Sokha Chan"
            value={collectorName}
            onChange={(e) => setCollectorName(e.target.value)}
            required
          />

          <Input
            label="Collector's Student / National ID Number"
            placeholder="e.g. ISTAD-2026-8849"
            value={collectorIdCard}
            onChange={(e) => setCollectorIdCard(e.target.value)}
            required
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={submitting}>
              Save Collection Signature Log
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
