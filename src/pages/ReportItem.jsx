import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  PlusCircle, ShieldCheck, EyeOff, MapPin, AlertCircle, Check, ArrowRight, ArrowLeft, Upload
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { LocationPicker } from '../components/ui/LocationPicker';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const ReportItem = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [type, setType] = useState(searchParams.get('type') || 'lost');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('cat_1');
  const [description, setDescription] = useState('');
  const [hiddenDetail, setHiddenDetail] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [scope, setScope] = useState('ISTAD');
  const [location, setLocation] = useState({ building: 'Building A (Main Academic)', floor: 'Floor 2 (Computer Lab 201-205)', room: '' });
  const [imageUrl, setImageUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // PII Check
  const containsPII = (text) => {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
    const phoneRegex = /(\+?\d{1,4}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/;
    return emailRegex.test(text) || phoneRegex.test(text);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth/login');
      return;
    }

    if (!title || !description || !hiddenDetail || !date) {
      setError('Please complete all required fields.');
      return;
    }

    if (containsPII(description)) {
      setError('Security Warning: Please remove phone numbers or email addresses from the description field.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.post('/items', {
        title,
        type,
        categoryId,
        description,
        hiddenDetail,
        date,
        scope,
        location,
        imageUrl: imageUrl || (type === 'lost' 
          ? 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop'
          : 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop')
      });

      setSuccess('Item report published successfully!');
      setTimeout(() => {
        navigate(`/items/${res.data.item.id}`);
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      
      {/* Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 mx-auto flex items-center justify-center">
          <PlusCircle className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-black text-slate-900">Report an Item</h1>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Help reconnect lost items with their rightful owners using secret verification details.
        </p>
      </div>

      {/* Multi-step Navigation Progress */}
      <div className="flex items-center justify-between px-4 sm:px-8">
        {[
          { num: 1, label: 'Type & Info' },
          { num: 2, label: 'Scope & Location' },
          { num: 3, label: 'Secret Verification' },
        ].map((s) => (
          <div key={s.num} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
              step >= s.num ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-500'
            }`}>
              {s.num}
            </div>
            <span className={`text-xs font-semibold hidden sm:inline ${
              step >= s.num ? 'text-slate-900' : 'text-slate-400'
            }`}>
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {/* Form Container */}
      <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        
        {/* STEP 1: Type & Info */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider block mb-2">
                Item Type
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setType('lost')}
                  className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                    type === 'lost'
                      ? 'border-amber-500 bg-amber-50/60 text-amber-900 font-bold shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-sm block">LOST ITEM</span>
                  <span className="text-[11px] text-slate-500 font-normal">I lost an item / ខ្ញុំបាត់សម្ភារៈ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setType('found')}
                  className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                    type === 'found'
                      ? 'border-emerald-500 bg-emerald-50/60 text-emerald-900 font-bold shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-sm block">FOUND ITEM</span>
                  <span className="text-[11px] text-slate-500 font-normal">I found an item / ខ្ញុំរើសបានសម្ភារៈ</span>
                </button>
              </div>
            </div>

            <Input
              label="Item Title"
              placeholder="e.g. MacBook Pro M2 14-inch Space Gray, Blue Backpack..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={[
                  { label: 'Electronics & Gadgets', value: 'cat_1' },
                  { label: 'ID & Documents', value: 'cat_2' },
                  { label: 'Keys & Wallets', value: 'cat_3' },
                  { label: 'Bags & Backpacks', value: 'cat_4' },
                  { label: 'Books & Stationary', value: 'cat_5' },
                  { label: 'Clothing & Accessories', value: 'cat_6' },
                  { label: 'Others', value: 'cat_7' },
                ]}
              />

              <Input
                label="Date Lost or Found"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Public Description
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe color, general condition, where it was lost/found. Do NOT type phone numbers or emails here."
                className="w-full bg-white border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 rounded-xl p-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none"
              />
            </div>

            <div className="flex justify-end">
              <Button type="button" variant="primary" onClick={() => setStep(2)}>
                Next: Location & Scope
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: Scope & Location */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider block mb-2">
                Location Scope
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setScope('ISTAD');
                    setLocation({ building: 'Building A (Main Academic)', floor: 'Floor 2 (Computer Lab 201-205)', room: '' });
                  }}
                  className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                    scope === 'ISTAD'
                      ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-sm block">ISTAD Campus Scope</span>
                  <span className="text-[11px] text-slate-500 font-normal">Cascading Buildings & Rooms</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setScope('Public');
                    setLocation({ address: '', lat: 11.5685, lng: 104.8922 });
                  }}
                  className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                    scope === 'Public'
                      ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-sm block">Public Scope</span>
                  <span className="text-[11px] text-slate-500 font-normal">Off-Campus Leaflet Map Pin</span>
                </button>
              </div>
            </div>

            <LocationPicker
              scope={scope}
              value={location}
              onChange={(newLoc) => setLocation(newLoc)}
            />

            <div className="flex justify-between items-center">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button type="button" variant="primary" onClick={() => setStep(3)}>
                Next: Secret Verification
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Secret Identifying Detail & Submission */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <EyeOff className="w-5 h-5 text-amber-700" />
                <span>Hidden Identifying Detail (Crucial!)</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">
                This field will NEVER be displayed publicly. It is stored securely to verify rightful owners during the claim process.
              </p>
            </div>

            <Input
              label="Hidden Detail / Secret Feature"
              placeholder="e.g. Small scratch on bottom right corner, specific wallpaper image, serial number ending in 99..."
              value={hiddenDetail}
              onChange={(e) => setHiddenDetail(e.target.value)}
              required
            />

            <Input
              label="Photo URL (Optional)"
              placeholder="https://images.unsplash.com/..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              icon={Upload}
            />

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-semibold text-emerald-700 flex items-center gap-2">
                <Check className="w-5 h-5 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button type="submit" variant="primary" size="lg" isLoading={loading}>
                Submit Item Report
              </Button>
            </div>

          </div>
        )}

      </form>
    </div>
  );
};
