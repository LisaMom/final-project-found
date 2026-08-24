import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  Search, PlusCircle, ShieldCheck, CheckCircle2, PackageCheck,
  TrendingUp, MapPin, Calendar, ArrowRight, Laptop, IdCard, Key, 
  ShoppingBag, BookOpen, Shirt, HelpCircle
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { SkeletonCard } from '../components/ui/Skeleton';
import api from '../services/api';

const CATEGORY_ICONS = {
  cat_1: Laptop,
  cat_2: IdCard,
  cat_3: Key,
  cat_4: ShoppingBag,
  cat_5: BookOpen,
  cat_6: Shirt,
  cat_7: HelpCircle,
};

export const Home = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalPosts: 45,
    returnedCount: 32,
    activeCount: 13,
    returnRate: 71
  });

  useEffect(() => {
    const fetchRecentItems = async () => {
      try {
        const res = await api.get('/items?limit=6');
        setItems(res.data.items || []);
      } catch (err) {
        console.error('Error fetching recent items:', err);
      } finally {
        setLoading(false);
      }
    };

    const fetchStats = async () => {
      try {
        const res = await api.get('/admin/stats');
        setStats(res.data);
      } catch (err) {
        console.error('Error fetching stats:', err);
      }
    };

    fetchRecentItems();
    fetchStats();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/search');
    }
  };

  return (
    <div className="space-y-16 pb-12">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-teal-950 text-white rounded-3xl p-8 sm:p-12 lg:p-16 shadow-2xl border border-slate-800">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-semibold tracking-wide">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>{t('hero.badge')}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {t('hero.title')}
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed font-normal">
            {t('hero.subtitle')}
          </p>

          {/* Quick Search Form */}
          <form onSubmit={handleSearchSubmit} className="pt-2">
            <div className="flex flex-col sm:flex-row items-stretch gap-2 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/20 shadow-lg">
              <div className="relative flex-1 flex items-center">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full pl-12 pr-4 py-3 bg-transparent text-white placeholder:text-slate-400 text-sm font-medium focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto">
                {t('nav.browse')}
              </Button>
            </div>
          </form>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap gap-4 pt-2">
            <Link to="/report?type=lost">
              <Button variant="amber" icon={PlusCircle}>
                {t('hero.reportLost')}
              </Button>
            </Link>
            <Link to="/report?type=found">
              <Button variant="primary" icon={PlusCircle}>
                {t('hero.reportFound')}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics Banner */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <PackageCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900">{stats.totalPosts}</p>
            <p className="text-xs font-semibold text-slate-500">{t('stats.totalReported')}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-emerald-700">{stats.returnedCount}</p>
            <p className="text-xs font-semibold text-slate-500">{t('stats.returnedCount')}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-amber-700">{stats.activeCount}</p>
            <p className="text-xs font-semibold text-slate-500">{t('stats.activeListings')}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-blue-700">{stats.returnRate}%</p>
            <p className="text-xs font-semibold text-slate-500">{t('stats.returnRate')}</p>
          </div>
        </div>
      </section>

      {/* Category Grid */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Explore by Category</h2>
            <p className="text-xs text-slate-500">Filter reported items by category types</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { id: 'cat_1', name: 'Electronics', count: 18 },
            { id: 'cat_2', name: 'ID Cards', count: 12 },
            { id: 'cat_3', name: 'Keys & Wallets', count: 9 },
            { id: 'cat_4', name: 'Bags & Backpacks', count: 7 },
            { id: 'cat_5', name: 'Books & Stationary', count: 5 },
            { id: 'cat_6', name: 'Clothing', count: 4 },
            { id: 'cat_7', name: 'Others', count: 3 },
          ].map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || HelpCircle;
            return (
              <Link
                key={cat.id}
                to={`/search?category=${cat.id}`}
                className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-teal-500 hover:shadow-md transition-all flex flex-col items-center text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-teal-50 text-slate-600 group-hover:text-teal-600 flex items-center justify-center mb-2 transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  {cat.name}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">{cat.count} items</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Items Grid */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Recent Reported Items</h2>
            <p className="text-xs text-slate-500">Latest lost and found listings across campus and public scope</p>
          </div>
          <Link to="/search" className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1">
            <span>View All Items</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col group"
              >
                {/* Photo & Badges */}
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

                {/* Body Content */}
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
                          ? `${item.location?.building || 'ISTAD'} (${item.location?.floor || ''})` 
                          : item.location?.address || 'Off-Campus Location'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Reported on {item.date}</span>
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
      </section>

      {/* ISTAD Office Custody Banner */}
      <section className="bg-gradient-to-r from-teal-700 to-emerald-800 text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-teal-200">
            <ShieldCheck className="w-4 h-4" />
            <span>Official Institute Security Protocol</span>
          </div>
          <h3 className="text-2xl font-black">Found an item on campus?</h3>
          <p className="text-sm text-teal-100 max-w-xl">
            You can drop off found high-value items (laptops, phones, wallets) directly at the Campus Security Office in Building A (Floor 1). ISTAD staff will log custody and manage official handover.
          </p>
        </div>
        <Link to="/staff/custody" className="shrink-0">
          <Button variant="secondary" size="lg">
            View Office Custody Log
          </Button>
        </Link>
      </section>

    </div>
  );
};
