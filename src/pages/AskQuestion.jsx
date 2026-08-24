import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { HelpCircle, AlertCircle, ArrowLeft, Send } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const AskQuestion = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

    if (!title || !body) {
      setError('Title and description body are required.');
      return;
    }

    if (containsPII(body)) {
      setError('Security Warning: Please do not include phone numbers or email addresses in your question.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.post('/qa/questions', {
        title,
        body,
        tags: tagsInput
      });

      navigate(`/qa/${res.data.question.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit question.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      <button
        onClick={() => navigate('/qa')}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Q&A Board</span>
      </button>

      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        <div className="space-y-2 border-b border-slate-100 pb-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Ask a Public Question</h1>
          <p className="text-xs text-slate-500">
            Be specific and imagine you are asking a question to another student or institute staff member.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label="Question Title"
            placeholder="e.g. Has anyone seen a lost Hydro Flask near Building A Lab 204?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            helperText="Summarize your question in one clear sentence."
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Detailed Problem / Description Body
            </label>
            <textarea
              rows={6}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Include all necessary details so people can give relevant answers. Do NOT include personal phone numbers or emails."
              className="w-full bg-white border border-slate-300 focus:ring-2 focus:ring-teal-500 rounded-xl p-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
            />
          </div>

          <Input
            label="Tags (Comma-separated)"
            placeholder="e.g. claim-process, building-a, lab-204"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            helperText="Add up to 5 tags to describe what your question is about."
          />

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => navigate('/qa')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" icon={Send} isLoading={loading}>
              Post Your Question
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
