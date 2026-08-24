import React, { useState, useEffect } from 'react';
import { ShieldCheck, Trash2, Ban, CheckCircle2, Flag, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const AdminQAManagement = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'flagged' | 'users'

  // Admin Delete Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, id, title }
  const [deleting, setDeleting] = useState(false);

  const fetchAdminQA = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/qa/posts');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminQA();
  }, []);

  const handleAdminDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpointType = deleteTarget.type === 'question' ? 'questions' : 'answers';
      await api.delete(`/qa/${endpointType}/${deleteTarget.id}`);
      setDeleteModalOpen(false);
      setDeleteTarget(null);
      fetchAdminQA();
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleUserSuspend = async (userId, currentStatus) => {
    try {
      const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
      await api.put(`/admin/users/${userId}/suspend`, { status: nextStatus });
      fetchAdminQA();
    } catch (err) {
      console.error(err);
    }
  };

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Admin Privileges Required</h2>
        <p className="text-xs text-slate-500">Only administrators can access the Q&A moderation & user management control panel.</p>
      </div>
    );
  }

  if (loading || !data) {
    return <div className="text-center py-16 text-xs text-slate-500">Loading admin Q&A control panel...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16">
      
      {/* Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Governance & Safety</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">Q&A Moderation & User Management</h1>
          <p className="text-xs text-slate-500">Oversight panel to review all questions/answers, handle flagged posts, and suspend abusive users.</p>
        </div>

        <Button variant="outline" icon={RefreshCw} onClick={fetchAdminQA}>
          Refresh Queue
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-6 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeTab === 'all' ? 'border-teal-600 text-teal-700 font-extrabold' : 'border-transparent text-slate-500'
          }`}
        >
          All Q&A Posts ({data.posts.length})
        </button>

        <button
          onClick={() => setActiveTab('flagged')}
          className={`px-6 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeTab === 'flagged' ? 'border-teal-600 text-teal-700 font-extrabold' : 'border-transparent text-slate-500'
          }`}
        >
          Flagged Content Queue ({data.flaggedQueue.length})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-6 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeTab === 'users' ? 'border-teal-600 text-teal-700 font-extrabold' : 'border-transparent text-slate-500'
          }`}
        >
          User Ban & Suspension ({data.users.length})
        </button>
      </div>

      {/* TAB 1: ALL POSTS TABLE */}
      {activeTab === 'all' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-4">Type</th>
                  <th className="p-4">Title / Snippet</th>
                  <th className="p-4">Author</th>
                  <th className="p-4">Votes / Likes</th>
                  <th className="p-4">Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {data.posts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <Badge variant={post.itemType === 'question' ? 'istad_verified' : 'public'}>
                        {post.itemType.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="p-4 max-w-xs truncate font-semibold text-slate-900">
                      {post.title || post.body}
                    </td>
                    <td className="p-4">
                      {post.authorName} <span className="text-[10px] text-slate-400 block">{post.authorEmail}</span>
                    </td>
                    <td className="p-4">
                      {post.votes} votes • {post.likesCount || 0} likes
                    </td>
                    <td className="p-4 text-slate-400">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <Button
                        variant="danger"
                        size="sm"
                        icon={Trash2}
                        onClick={() => {
                          setDeleteTarget({ type: post.itemType, id: post.id, title: post.title || post.body });
                          setDeleteModalOpen(true);
                        }}
                      >
                        Admin Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: FLAGGED CONTENT QUEUE */}
      {activeTab === 'flagged' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Flagged Posts Requiring Review</h3>

          {data.flaggedQueue.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">Flagged content queue clean! No reported posts.</p>
          ) : (
            <div className="space-y-3">
              {data.flaggedQueue.map((item) => (
                <div key={item.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="pending">{item.flags} FLAGS</Badge>
                      <span className="text-xs font-bold text-slate-900">{item.title || item.body}</span>
                    </div>
                    <p className="text-xs text-slate-500">Author: {item.authorName} ({item.authorEmail})</p>
                  </div>

                  <Button
                    variant="danger"
                    size="sm"
                    icon={Trash2}
                    onClick={() => {
                      setDeleteTarget({ type: item.itemType || 'question', id: item.id, title: item.title || item.body });
                      setDeleteModalOpen(true);
                    }}
                  >
                    Remove Post
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: USER SUSPENSION */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Reputation</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <span className="font-bold text-slate-900 block">{u.name}</span>
                      <span className="text-[10px] text-slate-400">{u.email}</span>
                    </td>
                    <td className="p-4">
                      <Badge variant={u.isVerified ? 'istad_verified' : 'public'}>{u.role}</Badge>
                    </td>
                    <td className="p-4 font-bold text-teal-700">
                      {u.reputation || 10} pts
                    </td>
                    <td className="p-4">
                      <Badge variant={u.status === 'suspended' ? 'public' : 'returned'}>
                        {(u.status || 'active').toUpperCase()}
                      </Badge>
                    </td>
                    <td className="p-4 text-right">
                      <Button
                        variant={u.status === 'suspended' ? 'primary' : 'danger'}
                        size="sm"
                        icon={Ban}
                        onClick={() => handleToggleUserSuspend(u.id, u.status || 'active')}
                      >
                        {u.status === 'suspended' ? 'Unsuspend User' : 'Suspend / Ban User'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Delete Confirmation Modal */}
      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Admin Content Removal">
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Admin Warning: You are removing content as a platform administrator.</span>
          </div>

          <p className="text-xs text-slate-600">
            This will permanently remove the post from public view and delete associated database entries.
          </p>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold italic">
            "{deleteTarget?.title}"
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button variant="danger" isLoading={deleting} onClick={handleAdminDelete}>
              Confirm Admin Delete
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
