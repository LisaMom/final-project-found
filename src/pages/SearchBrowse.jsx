import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  Search, Filter, SlidersHorizontal, MapPin, Calendar, ArrowUpDown, X, RefreshCw
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { SkeletonCard } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import api from '../services/api';

export const SearchBrowse = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [scope, setScope] = useState(searchParams.get('scope') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Debounced fetch
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchFilteredItems();
    }, 300);
    return () => clearTimeout(handler);
  }, [query, category, type, scope, status, page]);

  const fetchFilteredItems = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set('search', query);
      if (category !== 'all') params.set('category', category);
      if (type !== 'all') params.set('type', type);
      if (scope !== 'all') params.set('scope', scope);
      if (status !== 'all') params.set('status', status);
      params.set('page', page);
      params.set('limit', 9);

      const res = await api.get(`/items?${params.toString()}`);
      setItems(res.data.items || []);
      setTotalPages(res.data.totalPages || 1);
      setTotalItems(res.data.total || 0);
    } catch (err) {
      console.error('Error searching items:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setQuery('');
    setCategory('all');
    setType('all');
    setScope('all');
    setStatus('all');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Search Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Browse & Search Items</h1>
          <p className="text-xs text-slate-500">Filter lost and found items across ISTAD campus and public scope</p>
        </div>

        {/* Main Search Input */}
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Type item name, color, model, building or description..."
            className="w-full pl-11 pr-10 py-3.5 bg-slate-50 border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 rounded-2xl text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Grid Layout: Filter Sidebar & Results */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Sidebar Filters */}
        <div className="space-y-6 bg-white p-6 rounded-3xl border border-slate-200/80 h-fit shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <SlidersHorizontal className="w-4 h-4 text-teal-600" />
              <span>{t('filter.title')}</span>
            </div>
            <button
              onClick={handleClearFilters}
              className="text-xs text-teal-600 hover:text-teal-700 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{t('filter.clearFilters')}</span>
            </button>
          </div>

          <div className="space-y-4">
            {/* Type */}
            <Select
              label="Item Type"
              value={type}
              onChange={(e) => { setType(e.target.value); setPage(1); }}
              options={[
                { label: 'All Item Types', value: 'all' },
                { label: 'LOST / បាត់បង់', value: 'lost' },
                { label: 'FOUND / រើសបាន', value: 'found' },
              ]}
            />

            {/* Scope */}
            <Select
              label="Scope"
              value={scope}
              onChange={(e) => { setScope(e.target.value); setPage(1); }}
              options={[
                { label: 'All Scopes', value: 'all' },
                { label: 'ISTAD Campus Only', value: 'ISTAD' },
                { label: 'Public / Off-Campus', value: 'Public' },
              ]}
            />

            {/* Category */}
            <Select
              label="Category"
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              options={[
                { label: 'All Categories', value: 'all' },
                { label: 'Electronics & Gadgets', value: 'cat_1' },
                { label: 'ID & Documents', value: 'cat_2' },
                { label: 'Keys & Wallets', value: 'cat_3' },
                { label: 'Bags & Backpacks', value: 'cat_4' },
                { label: 'Books & Stationary', value: 'cat_5' },
                { label: 'Clothing & Accessories', value: 'cat_6' },
                { label: 'Others', value: 'cat_7' },
              ]}
            />

            {/* Status */}
            <Select
              label="Listing Status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              options={[
                { label: 'Active & Unclaimed', value: 'active' },
                { label: 'Claimed / Verification in Progress', value: 'claimed' },
                { label: 'Successfully Returned', value: 'returned' },
                { label: 'All Statuses', value: 'all' },
              ]}
            />
          </div>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-3 space-y-6">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-slate-500">
              Showing <span className="text-slate-900 font-bold">{totalItems}</span> matching items
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title={t('common.noResults')}
              description="Try broadening your search term or clearing active category filters."
              actionLabel="Reset Search & Filters"
              onAction={handleClearFilters}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col group"
                >
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <Badge variant={item.type}>
                        {item.type === 'lost' ? 'LOST' : 'FOUND'}
                      </Badge>
                    </div>
                    <div className="absolute top-3 right-3">
                      <Badge variant={item.scope === 'ISTAD' ? 'istad_verified' : 'public'}>
                        {item.scope}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        {item.categoryName}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="truncate">
                          {item.scope === 'ISTAD' 
                            ? `${item.location?.building || 'ISTAD Campus'}`
                            : item.location?.address || 'Off-Campus'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Date: {item.date}</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <Link to={`/items/${item.id}`}>
                        <Button variant="outline" size="sm" className="w-full">
                          {t('items.viewDetails')}
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 pt-8">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span className="text-xs font-semibold text-slate-600 px-3 py-1 bg-white border border-slate-200 rounded-lg">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
