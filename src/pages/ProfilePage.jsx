import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, UserCheck, Package, Inbox, Award, CheckCircle2, XCircle, Phone, Mail, MessageSquare, ThumbsUp } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const ProfilePage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('posts'); // 'posts' | 'claims' | 'inbox' | 'qa'
  const [myPosts, setMyPosts] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [finderInbox, setFinderInbox] = useState([]);
  const [myQuestions, setMyQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProfileData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch user posts
      const postsRes = await api.get('/items?limit=50');
      const filtered = postsRes.data.items.filter(i => i.ownerId === user.id);
      setMyPosts(filtered);

      // 2. Fetch my submitted claims
      const claimsRes = await api.get('/claims/my-claims');
      setMyClaims(claimsRes.data.claims || []);

      // 3. Fetch finder claims inbox
      const inboxRes = await api.get('/claims/finder-inbox');
      setFinderInbox(inboxRes.data.claims || []);

      // 4. Fetch Q&A activity
      const qaRes = await api.get(`/qa/questions?limit=50`);
      const userQs = (qaRes.data.questions || []).filter(q => q.authorId === user.id);
      setMyQuestions(userQs);
    } catch (err) {
      console.error('Error fetching profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [user]);

  const handleVerifyClaimStatus = async (claimId, status) => {
    try {
      await api.put(`/claims/${claimId}/status`, { status });
      fetchProfileData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirmReturned = async (claimId) => {
    try {
      await api.post(`/claims/${claimId}/confirm-returned`);
      fetchProfileData();
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Sign in required</h2>
        <p className="text-xs text-slate-500">Please sign in to view your profile and claim inbox.</p>
        <Link to="/auth/login">
          <Button variant="primary">Sign In</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      
      {/* Profile Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="w-16 h-16 rounded-2xl bg-teal-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-teal-600/20">
            {user.name ? user.name[0].toUpperCase() : 'U'}
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-slate-900">{user.name}</h1>
            <p className="text-xs text-slate-500">{user.email}</p>
            <div className="pt-1 flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <Badge variant={user.isVerified ? 'istad_verified' : 'public'}>
                {user.badge || (user.isVerified ? 'ISTAD Verified Member' : 'Public User')}
              </Badge>
              {user.returnsCount >= 5 && (
                <Badge variant="good_samaritan">
                  Good Samaritan ({user.returnsCount} returned)
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-center border-t sm:border-t-0 sm:border-l border-slate-100 pt-4 sm:pt-0 sm:pl-8">
          <div>
            <span className="text-2xl font-black text-slate-900 block">{myPosts.length}</span>
            <span className="text-[11px] font-semibold text-slate-400 uppercase">My Posts</span>
          </div>
          <div>
            <span className="text-2xl font-black text-teal-600 block">{myClaims.length}</span>
            <span className="text-[11px] font-semibold text-slate-400 uppercase">My Claims</span>
          </div>
          <div>
            <span className="text-2xl font-black text-emerald-600 block">{user.reputation || 10}</span>
            <span className="text-[11px] font-semibold text-slate-400 uppercase">Reputation</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('posts')}
          className={`px-6 py-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'posts'
              ? 'border-teal-600 text-teal-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          My Reported Posts ({myPosts.length})
        </button>

        <button
          onClick={() => setActiveTab('claims')}
          className={`px-6 py-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'claims'
              ? 'border-teal-600 text-teal-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          My Submitted Claims ({myClaims.length})
        </button>

        <button
          onClick={() => setActiveTab('inbox')}
          className={`px-6 py-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'inbox'
              ? 'border-teal-600 text-teal-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Finder Claims Inbox ({finderInbox.length})
        </button>

        <button
          onClick={() => setActiveTab('qa')}
          className={`px-6 py-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'qa'
              ? 'border-teal-600 text-teal-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Q&A Activity ({myQuestions.length})
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'posts' && (
        <div className="space-y-4">
          {myPosts.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              You haven't reported any lost or found items yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myPosts.map((item) => (
                <div key={item.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={item.type}>{item.type.toUpperCase()}</Badge>
                      <Badge variant={item.status}>{item.status.toUpperCase()}</Badge>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm mt-1">{item.title}</h4>
                    <p className="text-xs text-slate-500">{item.date} • {item.scope}</p>
                  </div>
                  <Link to={`/items/${item.id}`}>
                    <Button variant="outline" size="sm">View Detail</Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'claims' && (
        <div className="space-y-4">
          {myClaims.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              No active claims submitted.
            </div>
          ) : (
            <div className="space-y-3">
              {myClaims.map((claim) => (
                <div key={claim.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{claim.itemTitle}</h4>
                      <p className="text-xs text-slate-500">Submitted on {new Date(claim.createdAt).toLocaleDateString()}</p>
                    </div>
                    <Badge variant={claim.status === 'approved' ? 'returned' : claim.status === 'rejected' ? 'public' : 'pending'}>
                      CLAIM {claim.status.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700">
                    <b>Your Secret Proof Description:</b> "{claim.proofDescription}"
                  </div>

                  {claim.status === 'approved' && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-2">
                      <p className="font-bold">Claim Approved! Finder Contact Unhidden:</p>
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> +855 12 345 678</span>
                        <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> office@istad.co</span>
                      </div>
                      <Button variant="primary" size="sm" onClick={() => handleConfirmReturned(claim.id)}>
                        Confirm Item Handover Returned
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'inbox' && (
        <div className="space-y-4">
          {finderInbox.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              No claim verification requests received yet.
            </div>
          ) : (
            <div className="space-y-3">
              {finderInbox.map((claim) => (
                <div key={claim.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{claim.itemTitle}</h4>
                      <p className="text-xs text-slate-500">Claimant: {claim.claimantName} ({claim.claimantEmail})</p>
                    </div>
                    <Badge variant={claim.status === 'approved' ? 'returned' : claim.status === 'rejected' ? 'public' : 'pending'}>
                      {claim.status.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl text-xs text-amber-900 space-y-1">
                    <span className="font-bold">Claimant's Secret Detail Description:</span>
                    <p className="italic">"{claim.proofDescription}"</p>
                  </div>

                  {claim.status === 'pending' && (
                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        variant="primary"
                        size="sm"
                        icon={CheckCircle2}
                        onClick={() => handleVerifyClaimStatus(claim.id, 'approved')}
                      >
                        Approve & Reveal Contact
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={XCircle}
                        onClick={() => handleVerifyClaimStatus(claim.id, 'rejected')}
                      >
                        Reject Claim
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'qa' && (
        <div className="space-y-4">
          {myQuestions.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              You haven't asked any questions on the Q&A board yet.
            </div>
          ) : (
            <div className="space-y-3">
              {myQuestions.map((q) => (
                <div key={q.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-900 text-sm">{q.title}</h4>
                    <p className="text-xs text-slate-500">{q.votes} votes • {q.answersCount} answers</p>
                  </div>
                  <Link to={`/qa/${q.id}`}>
                    <Button variant="outline" size="sm">View Question</Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
