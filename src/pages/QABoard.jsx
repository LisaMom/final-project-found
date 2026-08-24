import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  MessageSquare, PlusCircle, Search, ThumbsUp, CheckCircle2, Tag, ArrowUpDown, X, HelpCircle
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { SkeletonCard, SkeletonText } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import api from '../services/api';

const FEATURED_TAGS = [
  { name: '#claim-process', count: 14 },
  { name: '#building-a', count: 9 },
  { name: '#lab-204', count: 7 },
  { name: '#security-office', count: 11 },
  { name: '#lost-id', count: 8 },
  { name: '#general', count: 5 }
];

export const QABoard = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [activeTag, setActiveTag] = useState(searchParams.get('tag') || 'all');
  const [sort, setSort] = useState('newest'); // 'newest' | 'votes' | 'unanswered'

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(0);

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchQuestions();
    }, 300);
    return () => clearTimeout(handler);
  }, [query, activeTag, sort, page]);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set('search', query);
      if (activeTag !== 'all') params.set('tag', activeTag);
      params.set('sort', sort);
      params.set('page', page);
      params.set('limit', 10);

      const res = await api.get(`/qa/questions?${params.toString()}`);
      setQuestions(res.data.questions || []);
      setTotalPages(res.data.totalPages || 1);
      setTotalQuestions(res.data.total || 0);
    } catch (err) {
      console.error('Error fetching Q&A questions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setQuery('');
    setActiveTag('all');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-teal-950 text-white rounded-3xl p-8 sm:p-10 shadow-xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold">
            <MessageSquare className="w-4 h-4 text-teal-400" />
            <span>ISTAD Student & Staff Help Desk</span>
          </div>
          <h1 className="text-3xl font-black">{t('qa.boardTitle')}</h1>
          <p className="text-sm text-slate-300 max-w-xl">
            {t('qa.boardSubtitle')}
          </p>
        </div>

        <Link to="/qa/ask" className="shrink-0">
          <Button variant="primary" size="lg" icon={PlusCircle}>
            {t('qa.askQuestion')}
          </Button>
        </Link>
      </div>

      {/* Main Grid: Search & Sort Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left 1 Col: Tags & Filters Sidebar */}
        <div className="space-y-6 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs h-fit">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Tag className="w-4 h-4 text-teal-600" />
              <span>Campus Tags</span>
            </div>
            {activeTag !== 'all' && (
              <button
                onClick={() => setActiveTag('all')}
                className="text-xs text-teal-600 hover:text-teal-700 font-semibold"
              >
                Clear Tag
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {FEATURED_TAGS.map((tag) => {
              const isActive = activeTag === tag.name;
              return (
                <button
                  key={tag.name}
                  onClick={() => {
                    setActiveTag(isActive ? 'all' : tag.name);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {tag.name} <span className="opacity-60 text-[10px]">({tag.count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 3 Cols: Search Input, Tabs & Questions List */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Search Input & Sort Tabs */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="relative flex items-center">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t('qa.searchPlaceholder')}
                className="w-full pl-11 pr-10 py-3 bg-slate-50 border border-slate-300 focus:ring-2 focus:ring-teal-500 rounded-2xl text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-4 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-500">
                Found <span className="font-bold text-slate-900">{totalQuestions}</span> questions
              </span>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {[
                  { id: 'newest', label: t('qa.newest') },
                  { id: 'votes', label: t('qa.topVoted') },
                  { id: 'unanswered', label: t('qa.unanswered') },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSort(tab.id);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      sort === tab.id
                        ? 'bg-white text-teal-700 shadow-2xs font-extrabold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Question List */}
          {loading ? (
            <div className="space-y-4">
              <SkeletonText lines={3} />
              <SkeletonText lines={3} />
            </div>
          ) : questions.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="No Questions Found"
              description="No Q&A discussion matches your filter parameters. Be the first to ask a question!"
              actionLabel="Ask a Question"
              onAction={() => setQuery('')}
            />
          ) : (
            <div className="space-y-4">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start gap-5 group"
                >
                  {/* Left Column: Vote & Answer Stats */}
                  <div className="flex sm:flex-col items-center gap-4 sm:gap-2 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-100 pb-3 sm:pb-0 sm:pr-5 w-full sm:w-auto text-center">
                    <div className="flex flex-col items-center">
                      <span className="text-base font-black text-slate-900">{q.votes}</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{t('qa.votes')}</span>
                    </div>

                    <div className={`px-3 py-1.5 rounded-xl border flex flex-col items-center min-w-[70px] ${
                      q.acceptedAnswerId
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : q.answersCount > 0
                        ? 'bg-teal-50 border-teal-200 text-teal-800'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}>
                      <div className="flex items-center gap-1">
                        {q.acceptedAnswerId && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        <span className="text-sm font-bold">{q.answersCount}</span>
                      </div>
                      <span className="text-[10px] font-semibold uppercase">{t('qa.answers')}</span>
                    </div>
                  </div>

                  {/* Right Column: Title, Snippet, Author & Tags */}
                  <div className="flex-1 space-y-3">
                    <div>
                      <Link to={`/qa/${q.id}`}>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-700 transition-colors leading-snug">
                          {q.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed">
                        {q.body}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {q.tags.map((t, idx) => (
                          <span
                            key={idx}
                            onClick={() => setActiveTag(t)}
                            className="px-2.5 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            #{t.replace(/^#/, '')}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <div className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 font-bold text-[10px] flex items-center justify-center">
                          {q.authorName ? q.authorName[0].toUpperCase() : 'U'}
                        </div>
                        <span className="font-semibold text-slate-800">{q.authorName}</span>
                        <span>•</span>
                        <span>{new Date(q.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 pt-6">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-xs font-semibold text-slate-600 px-3 py-1 bg-white border border-slate-200 rounded-lg">
                Page {page} of {totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
