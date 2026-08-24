import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Flag } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const ModerationQueue = () => {
  const { user } = useAuth();
  const [pendingItems, setPendingItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPending = async () => {
    setLoading(true);
    try {
      const res = await api.get('/moderation/pending');
      setPendingItems(res.data.pendingItems || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (itemId) => {
    try {
      await api.put(`/moderation/${itemId}/approve`);
      fetchPending();
    } catch (err) {
      console.error(err);
    }
  };

  if (!user || !['ADMIN', 'MODERATOR'].includes(user.role)) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Moderator Access Required</h2>
        <p className="text-xs text-slate-500">Only authorized moderators can review public scope posts.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Content Safety Queue</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900">Public Item Moderation Queue</h1>
        <p className="text-xs text-slate-500">Review pending public-scope listings and flagged user submissions before rendering publicly.</p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 font-bold text-sm text-slate-900">
          Pending & Flagged Items ({pendingItems.length})
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading moderation queue...</div>
        ) : pendingItems.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">Moderation queue clean! No pending items to review.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingItems.map((item) => (
              <div key={item.id} className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant={item.type}>{item.type.toUpperCase()}</Badge>
                    <Badge variant="pending">{item.status.toUpperCase()}</Badge>
                    {item.flags > 0 && (
                      <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                        {item.flags} Flags
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">Date: {item.date}</span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-base">{item.title}</h4>
                  <p className="text-xs text-slate-600 mt-1">{item.description}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700">
                  <b>Secret Hidden Detail:</b> "{item.hiddenDetail}"
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <Button variant="primary" size="sm" icon={CheckCircle2} onClick={() => handleApprove(item.id)}>
                    Approve Post
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
