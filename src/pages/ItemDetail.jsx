import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  MapPin, Calendar, ShieldCheck, AlertCircle, EyeOff, CheckCircle2,
  Lock, Phone, Mail, Sparkles, Flag, ArrowLeft, Send, Check
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { SkeletonCard, SkeletonText } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const ItemDetail = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [hasApprovedClaim, setHasApprovedClaim] = useState(false);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Claim modal state
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [proofText, setProofText] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [claimSuccessMsg, setClaimSuccessMsg] = useState('');
  const [isLockedOut, setIsLockedOut] = useState(false);

  // Flag modal state
  const [flagSubmitted, setFlagSubmitted] = useState(false);

  const fetchItemDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/items/${id}`);
      setItem(res.data.item);
      setHasApprovedClaim(res.data.hasApprovedClaim || false);

      // Fetch matching algorithm candidates
      const matchRes = await api.get(`/items/${id}/matches`);
      setMatches(matchRes.data.matches || []);
    } catch (err) {
      console.error('Error fetching item details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItemDetail();
  }, [id]);

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (!proofText.trim()) return;

    setClaimSubmitting(true);
    setClaimError('');

    try {
      const res = await api.post('/claims', {
        itemId: item.id,
        proofDescription: proofText
      });

      setClaimSuccessMsg('Claim request submitted successfully! Finder will verify your hidden detail.');
      setProofText('');
      setTimeout(() => {
        setClaimModalOpen(false);
        setClaimSuccessMsg('');
      }, 2000);
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Claim submission failed.';
      setClaimError(errorMsg);
      if (errorMsg.includes('Maximum claim attempts')) {
        setIsLockedOut(true);
      }
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleFlagItem = async () => {
    try {
      await api.post(`/items/${id}/flag`);
      setFlagSubmitted(true);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <SkeletonText lines={2} />
        <SkeletonCard />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Item Not Found</h2>
        <p className="text-sm text-slate-500">The requested lost or found item listing does not exist or has been removed.</p>
        <Button variant="outline" onClick={() => navigate('/search')}>
          Back to Browse
        </Button>
      </div>
    );
  }

  const isOwner = user && user.id === item.ownerId;
  const canSeeContact = isOwner || hasApprovedClaim || (user && user.role === 'ADMIN');

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to search results</span>
      </button>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Image & Description */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card Header & Photo */}
          <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs space-y-6 p-6">
            <div className="relative h-80 rounded-2xl bg-slate-100 overflow-hidden">
              <img
                src={item.imageUrl}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <Badge variant={item.type}>
                  {item.type === 'lost' ? 'LOST' : 'FOUND'}
                </Badge>
                <Badge variant={item.status}>
                  Status: {item.status.toUpperCase()}
                </Badge>
              </div>
              <div className="absolute top-4 right-4">
                <Badge variant={item.scope === 'ISTAD' ? 'istad_verified' : 'public'}>
                  {item.scope}
                </Badge>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">
                  {item.categoryName}
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
                  {item.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 py-3 border-y border-slate-100">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>Date: {item.date}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-teal-600" />
                  <span>
                    {item.scope === 'ISTAD'
                      ? `${item.location?.building || 'ISTAD Campus'} (${item.location?.floor || ''} ${item.location?.room ? '- ' + item.location.room : ''})`
                      : item.location?.address || 'Off-Campus'}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Description</h4>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {item.description}
                </p>
              </div>

              {/* Secret Hidden Detail Section Notice */}
              <div className="p-4 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-3">
                <EyeOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <span className="font-bold text-amber-900">{t('items.hiddenDetail')}</span>
                  <p className="text-amber-800 leading-relaxed">
                    {isOwner
                      ? `[Owner View Secret Detail]: "${item.hiddenDetail}"`
                      : t('items.hiddenDetailNotice')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Automatic Matching Engine Drawer / Section */}
          {matches.length > 0 && (
            <div className="bg-gradient-to-r from-slate-900 to-teal-950 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 text-teal-400 font-bold text-sm">
                <Sparkles className="w-5 h-5" />
                <span>{t('items.possibleMatches')} ({matches.length} Candidates)</span>
              </div>
              <p className="text-xs text-slate-300">
                Our matching engine automatically computed candidate items based on category, date, location proximity, and keyword similarity score.
              </p>

              <div className="space-y-3 pt-2">
                {matches.map((m) => (
                  <div
                    key={m.item.id}
                    className="bg-white/10 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex items-center justify-between gap-4 hover:bg-white/15 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={m.item.imageUrl}
                        alt={m.item.title}
                        className="w-12 h-12 rounded-xl object-cover"
                      />
                      <div>
                        <h4 className="text-sm font-bold text-white leading-tight">{m.item.title}</h4>
                        <p className="text-[11px] text-slate-300 mt-0.5">{m.item.date} • {m.item.categoryName}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs font-black text-emerald-400 block">{m.confidence}%</span>
                        <span className="text-[9px] text-slate-400 font-semibold uppercase">{t('items.confidence')}</span>
                      </div>
                      <Link to={`/items/${m.item.id}`}>
                        <Button variant="outline" size="sm" className="bg-white/20 border-white/30 text-white hover:bg-white/30">
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right 1 Col: Claim & Finder Contact Details */}
        <div className="space-y-6">
          
          {/* Claim Action Box */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Verification & Contact</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Contact information is masked until secret ownership verification passes.
              </p>
            </div>

            {/* Contact Info Unhide Box */}
            <div className={`p-4 rounded-2xl border text-xs space-y-2.5 ${
              canSeeContact
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}>
              <div className="flex items-center justify-between font-bold border-b pb-2 border-current/10">
                <span>Reporter Contact Info</span>
                {canSeeContact ? (
                  <Badge variant="returned">UNHIDDEN</Badge>
                ) : (
                  <Badge variant="public">LOCKED</Badge>
                )}
              </div>

              {canSeeContact ? (
                <div className="space-y-2 font-medium">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-emerald-600" />
                    <span>{item.ownerPhone || '+855 12 345 678'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-emerald-600" />
                    <span>{item.ownerEmail || 'contact@istad.co'}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 text-center py-2">
                  <Lock className="w-6 h-6 mx-auto text-slate-400" />
                  <p className="text-[11px] text-slate-500">
                    Phone number and email will be revealed after the finder approves your secret detail claim.
                  </p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {!isOwner && (
              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={isLockedOut || item.status === 'returned'}
                  onClick={() => {
                    if (!user) {
                      navigate('/auth/login');
                    } else {
                      setClaimModalOpen(true);
                    }
                  }}
                >
                  {isLockedOut ? 'Claim Disabled (3 Failed Attempts)' : t('items.claimItem')}
                </Button>

                <button
                  onClick={handleFlagItem}
                  disabled={flagSubmitted}
                  className="w-full text-center text-xs font-semibold text-slate-400 hover:text-rose-600 flex items-center justify-center gap-1.5 py-1 transition-colors cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{flagSubmitted ? 'Item Flagged for Review' : 'Report / Flag Inappropriate Post'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Reporter Profile Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Reported By</h4>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 font-bold text-base flex items-center justify-center">
                {item.ownerName ? item.ownerName[0].toUpperCase() : 'U'}
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{item.ownerName}</h4>
                <div className="mt-1">
                  <Badge variant={item.ownerEmail?.endsWith('@istad.co') ? 'istad_verified' : 'public'}>
                    {item.ownerEmail?.endsWith('@istad.co') ? 'ISTAD Verified Member' : 'Public User'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Claim Verification Modal */}
      <Modal
        isOpen={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        title={t('claim.modalTitle')}
      >
        <form onSubmit={handleClaimSubmit} className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('claim.promptText')}
          </p>

          <textarea
            required
            rows={4}
            value={proofText}
            onChange={(e) => setProofText(e.target.value)}
            placeholder={t('claim.placeholder')}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-teal-500 outline-none"
          />

          {claimError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{claimError}</span>
            </div>
          )}

          {claimSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-700 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{claimSuccessMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setClaimModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" type="submit" isLoading={claimSubmitting}>
              {t('claim.submit')}
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
