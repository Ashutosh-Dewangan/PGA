import { useState, useMemo } from 'react';
import {
  GraduationCap,
  Search,
  Bookmark,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Tag,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppContexts';
import { LEARNING_ARTICLES, LEARNING_CATEGORIES } from '../data/seedData';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

function LearnGrow() {
  const {
    learningState,
    learningLoading,
    learningError,
    refreshLearning,
    toggleBookmark,
    toggleArticleCompleted,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filterMode, setFilterMode] = useState('all'); // all | bookmarked | completed
  const [activeArticleId, setActiveArticleId] = useState(null);
  const [busyArticleId, setBusyArticleId] = useState(null);

  const handleToggleBookmark = async (articleId) => {
    if (busyArticleId === articleId) return;
    setBusyArticleId(articleId);
    try {
      await toggleBookmark(articleId);
    } finally {
      setBusyArticleId(null);
    }
  };

  const handleToggleCompleted = async (articleId) => {
    if (busyArticleId === articleId) return;
    setBusyArticleId(articleId);
    try {
      await toggleArticleCompleted(articleId);
    } finally {
      setBusyArticleId(null);
    }
  };

  const activeArticle = useMemo(
    () => LEARNING_ARTICLES.find((a) => a.id === activeArticleId) || null,
    [activeArticleId]
  );

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LEARNING_ARTICLES.filter((article) => {
      const matchesCat =
        selectedCategory === 'All' || article.category === selectedCategory;
      const isBookmarked = learningState.bookmarks.includes(article.id);
      const isCompleted = learningState.completed.includes(article.id);
      const matchesMode =
        filterMode === 'all' ||
        (filterMode === 'bookmarked' && isBookmarked) ||
        (filterMode === 'completed' && isCompleted);
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesMode && matchesQuery;
    });
  }, [search, selectedCategory, filterMode, learningState]);

  if (activeArticle) {
    const isBookmarked = learningState.bookmarks.includes(activeArticle.id);
    const isCompleted = learningState.completed.includes(activeArticle.id);

    return (
      <div className="space-y-4 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="secondary" onClick={() => setActiveArticleId(null)}>
            <ArrowLeft size={16} /> Back to Guides
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant={isBookmarked ? 'coral' : 'secondary'}
              size="sm"
              disabled={busyArticleId === activeArticle.id}
              onClick={() => handleToggleBookmark(activeArticle.id)}
            >
              <Bookmark size={14} />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </Button>
            <Button
              variant={isCompleted ? 'primary' : 'secondary'}
              size="sm"
              disabled={busyArticleId === activeArticle.id}
              onClick={() => handleToggleCompleted(activeArticle.id)}
            >
              <CheckCircle2 size={14} />
              {isCompleted ? 'Completed' : 'Mark as Read'}
            </Button>
          </div>
        </div>

        <Card padding="p-6 sm:p-8" className="space-y-5">
          <div className="space-y-2 pb-4 border-b border-[#C8A8E9]/25">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[#F4E7F8] dark:bg-[#3A2F4B] font-extrabold text-[#6B4894] dark:text-[#E3AADD]">
                {activeArticle.category}
              </span>
              <span className="inline-flex items-center gap-1 text-[#8E7E98] dark:text-[#C3B3CD] font-semibold">
                <Clock size={13} /> {activeArticle.readingTime}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold m-0">
              {activeArticle.title}
            </h2>
            <p className="text-sm text-[#6E5C7E] dark:text-[#C3B3CD] m-0">
              {activeArticle.summary}
            </p>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-[#483957] dark:text-[#EAE0F3]">
            {activeArticle.content.map((para, idx) => (
              <p key={idx} className="m-0">
                {para}
              </p>
            ))}
          </div>

          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#F4E7F8] to-[#F2DDDC]/75 dark:from-[#3A2F4B] dark:to-[#453143] border border-[#C8A8E9]/25">
            <h3 className="text-sm font-extrabold mb-2">Key Practical Takeaways</h3>
            <ul className="space-y-1.5 pl-4 m-0 text-xs sm:text-sm">
              {activeArticle.takeaways.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {activeArticle.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C3C7F4]/35 dark:bg-[#201B2B] text-[11px] font-bold"
              >
                <Tag size={11} /> {tag}
              </span>
            ))}
          </div>

          <p className="text-[11px] text-[#8E7E98] dark:text-[#C3B3CD] pt-2 border-t border-[#C8A8E9]/20 m-0">
            Educational overview for personal reflection and productivity — not clinical or medical advice.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {learningError && (
        <div
          role="alert"
          className="rounded-2xl px-4 py-3 bg-[#F6BCBA]/35 border border-[#F6BCBA] flex items-center justify-between gap-3 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {learningError}
          </span>
          <Button size="sm" variant="secondary" onClick={refreshLearning}>
            <RefreshCw size={13} /> Retry
          </Button>
        </div>
      )}

      {/* Header stats + filters */}
      <Card padding="p-4" className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guides, topics, or tags..."
              aria-label="Search learning resources"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs sm:text-sm outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {learningLoading && (
              <Loader2 size={15} className="animate-spin text-[#76569A] dark:text-[#E3AADD]" />
            )}
            {[
              { id: 'all', label: `All (${LEARNING_ARTICLES.length})` },
              {
                id: 'bookmarked',
                label: `Bookmarked (${learningState.bookmarks.length})`,
              },
              {
                id: 'completed',
                label: `Completed (${learningState.completed.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  filterMode === tab.id
                    ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B]'
                    : 'bg-[#F4E7F8]/70 dark:bg-[#201B2B] text-[#69577E] dark:text-[#C3B3CD]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {['All', ...LEARNING_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                selectedCategory === cat
                  ? 'bg-[#C3C7F4]/70 dark:bg-[#493A5E] border-[#C8A8E9] text-[#3A274B] dark:text-[#F4E7F8]'
                  : 'bg-white/60 dark:bg-[#201B2B]/60 border-[#C8A8E9]/25 text-[#69577E] dark:text-[#C3B3CD]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {/* Resource Cards */}
      {filteredArticles.length === 0 ? (
        <Card className="text-center py-12">
          <div className="w-12 h-12 rounded-2xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#76569A] dark:text-[#E3AADD] flex items-center justify-center mx-auto mb-3">
            <GraduationCap size={22} />
          </div>
          <h3 className="text-base font-extrabold mb-1">No matching guides found</h3>
          <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] mb-4">
            Try clearing your search or switching category filters.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setSearch('');
              setSelectedCategory('All');
              setFilterMode('all');
            }}
          >
            Reset Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredArticles.map((article) => {
            const isBookmarked = learningState.bookmarks.includes(article.id);
            const isCompleted = learningState.completed.includes(article.id);

            return (
              <Card
                key={article.id}
                className="flex flex-col justify-between gap-3 hover:translate-y-[-2px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#6B4894] dark:text-[#E3AADD]">
                      {article.category}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyArticleId === article.id}
                        onClick={() => handleToggleBookmark(article.id)}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
                        className={`p-1.5 rounded-lg transition disabled:opacity-50 ${
                          isBookmarked
                            ? 'bg-[#F6BCBA]/50 text-[#6B3740] dark:text-[#FFD6D5]'
                            : 'text-[#8E7E98] hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B]'
                        }`}
                      >
                        <Bookmark size={14} />
                      </button>

                      <button
                        type="button"
                        disabled={busyArticleId === article.id}
                        onClick={() => handleToggleCompleted(article.id)}
                        aria-label={isCompleted ? 'Mark unread' : 'Mark completed'}
                        className={`p-1.5 rounded-lg transition disabled:opacity-50 ${
                          isCompleted
                            ? 'bg-[#C3C7F4]/60 text-[#3B4275] dark:text-[#E6E8FF]'
                            : 'text-[#8E7E98] hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B]'
                        }`}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-extrabold mb-1.5 leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] leading-relaxed m-0">
                    {article.summary}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-[#C8A8E9]/20">
                  <div className="flex flex-wrap gap-1.5">
                    {article.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-[#F2DDDC]/70 dark:bg-[#201B2B] text-[10px] font-semibold"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#8E7E98] dark:text-[#C3B3CD] font-semibold">
                      <Clock size={12} /> {article.readingTime}
                    </span>

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setActiveArticleId(article.id)}
                    >
                      Read Guide
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default LearnGrow;
