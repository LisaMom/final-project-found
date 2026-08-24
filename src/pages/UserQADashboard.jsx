import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  MessageSquare, Heart, CheckCircle2, Edit, Trash2, HelpCircle, ArrowLeft, ShieldCheck
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { SkeletonText } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const UserQADashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('questions'); // 'questions' | 'answers' | 'comments'

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editPost, setEditPost] = useState(null); // { type, id, title, body }
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete Confirmation Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, id, title }
  const [deleting, setDeleting] = useState(false);

  const fetchUserActivity = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.get('/qa/user-activity');
      setActivity(res.data);
    } catch (err) {
      console.error('Error fetching user activity:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserActivity();
  }, [user]);

  const handleOpenEdit = (type, item) => {
    setEditPost({ type, id: item.id });
    setEditTitle(item.title || '');
    setEditBody(item.body || item.text || '');
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editPost) return;
    setSaving(true);
    try {
      if (editPost.type === 'question') {
        await api.put(`/qa/questions/${editPost.id}`, { title: editTitle, body: editBody });
      } else if (editPost.type === 'answer') {
        await api.put(`/qa/answers/${editPost.id}`, { body: editBody });
      }
      setEditModalOpen(false);
      fetchUserActivity();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpointType = deleteTarget.type === 'question' ? 'questions' : deleteTarget.type === 'answer' ? 'answers' : 'comments';
      await api.delete(`/qa/${endpointType}/${deleteTarget.id}`);
      setDeleteModalOpen(false);
      setDeleteTarget(null);
      fetchUserActivity();
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Sign in required</h2>
        <Button variant="primary" onClick={() => navigate('/auth/login')}>Sign In</Button>
      </div>
    );
  }

  if (loading || !activity) {
    return (
      <div className="max-w-4xl mx-auto py-8 space-y-4">
        <SkeletonText lines={4} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      
      {/* Header Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-1">
            <MessageSquare className="w-4 h-4" />
            <span>Personal Q&A Activity Center</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">My Q&A Dashboard</h1>
          <p className="text-xs text-slate-500">Manage your posted questions, answers, comments, and earned reputation.</p>
        </div>

        <Link to="/qa/ask">
          <Button variant="primary" icon={HelpCircle}>Ask New Question</Button>
        </Link>
      </div>

      {/* Activity Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Questions Asked</span>
          <p className="text-2xl font-black text-slate-900">{activity.stats.questionsAsked}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Answers Given</span>
          <p className="text-2xl font-black text-teal-600">{activity.stats.answersGiven}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Likes Received</span>
          <p className="text-2xl font-black text-rose-600">{activity.stats.likesReceived}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Reputation Score</span>
          <p className="text-2xl font-black text-emerald-600">{activity.stats.reputation} pts</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200">
        <button
          onClick={() => setActiveTab('questions')}
          className={`px-6 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeTab === 'questions' ? 'border-teal-600 text-teal-700 font-extrabold' : 'border-transparent text-slate-500'
          }`}
        >
          My Questions ({activity.questions.length})
        </button>

        <button
          onClick={() => setActiveTab('answers')}
          className={`px-6 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeTab === 'answers' ? 'border-teal-600 text-teal-700 font-extrabold' : 'border-transparent text-slate-500'
          }`}
        >
          My Answers ({activity.answers.length})
        </button>

        <button
          onClick={() => setActiveTab('comments')}
          className={`px-6 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeTab === 'comments' ? 'border-teal-600 text-teal-700 font-extrabold' : 'border-transparent text-slate-500'
          }`}
        >
          My Comments ({activity.comments.length})
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          {activity.questions.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              You haven't asked any questions yet.
            </div>
          ) : (
            <div className="space-y-3">
              {activity.questions.map((q) => (
                <div key={q.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{q.title}</span>
                      {q.acceptedAnswerId && <Badge variant="returned">ACCEPTED ANSWER</Badge>}
                    </div>
                    <p className="text-xs text-slate-500">
                      {q.votes} votes • {q.likesCount || 0} likes • {q.answersCount} answers • {new Date(q.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link to={`/qa/${q.id}`}>
                      <Button variant="outline" size="sm">View</Button>
                    </Link>
                    <Button variant="outline" size="sm" icon={Edit} onClick={() => handleOpenEdit('question', q)}>
                      Edit
                    </Button>
                    <Button variant="danger" size="sm" icon={Trash2} onClick={() => { setDeleteTarget({ type: 'question', id: q.id, title: q.title }); setDeleteModalOpen(true); }}>
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'answers' && (
        <div className="space-y-4">
          {activity.answers.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              You haven't posted any answers yet.
            </div>
          ) : (
            <div className="space-y-3">
              {activity.answers.map((ans) => (
                <div key={ans.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {ans.isAccepted && <Badge variant="returned">ACCEPTED ANSWER</Badge>}
                      <span className="text-xs font-semibold text-slate-500">Posted on {new Date(ans.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" icon={Edit} onClick={() => handleOpenEdit('answer', ans)}>
                        Edit
                      </Button>
                      <Button variant="danger" size="sm" icon={Trash2} onClick={() => { setDeleteTarget({ type: 'answer', id: ans.id, title: ans.body.substring(0, 30) }); setDeleteModalOpen(true); }}>
                        Delete
                      </Button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-800 leading-relaxed font-medium bg-slate-50 p-3 rounded-xl">
                    "{ans.body}"
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'comments' && (
        <div className="space-y-4">
          {activity.comments.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              You haven't posted any comments yet.
            </div>
          ) : (
            <div className="space-y-3">
              {activity.comments.map((c) => (
                <div key={c.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-4 text-xs">
                  <div className="space-y-0.5">
                    <p className="text-slate-800 font-medium">"{c.text}"</p>
                    <span className="text-[10px] text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <Button variant="danger" size="sm" icon={Trash2} onClick={() => { setDeleteTarget({ type: 'comment', id: c.id, title: c.text }); setDeleteModalOpen(true); }}>
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Post Modal */}
      <Modal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title="Edit Your Post">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editPost?.type === 'question' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase">Question Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm outline-none"
                required
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase">Content Body</label>
            <textarea
              rows={5}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm outline-none"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setEditModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" isLoading={saving}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirm Deletion">
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Are you sure you want to permanently delete this {deleteTarget?.type}? This action cannot be undone.
          </p>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold italic">
            "{deleteTarget?.title}"
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button variant="danger" isLoading={deleting} onClick={handleConfirmReturned ? handleConfirmDelete : handleConfirmDelete}>
              Confirm Permanent Delete
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
