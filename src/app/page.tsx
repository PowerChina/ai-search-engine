'use client';

import { useState, useRef, useEffect } from 'react';

interface SearchResult {
  id: number;
  title: string;
  url: string;
  snippet: string;
  source: string;
}

// 模拟流式打字效果
function useTypewriter(text: string, speed = 20) {
  const [displayed, setDisplayed] = useState('');
  const indexRef = useRef(0);

  useEffect(() => {
    if (!text) { setDisplayed(''); indexRef.current = 0; return; }
    indexRef.current = 0;
    setDisplayed('');
    const timer = setInterval(() => {
      indexRef.current += 1;
      setDisplayed(text.slice(0, indexRef.current));
      if (indexRef.current >= text.length) clearInterval(timer);
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return displayed;
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayedAnswer = useTypewriter(answer);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || loading) return;
    setLoading(true);
    setSearched(true);
    setResults([]);
    setAnswer('');
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
      });
      const data = await res.json();
      setResults(data.results || []);
      setAnswer(data.answer || '');
    } catch {
      setAnswer('搜索出错了，请稍后重试。');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0f0f11] text-gray-100">
      {/* 未搜索时的首页 */}
      {!searched ? (
        <div className="flex flex-col items-center justify-center min-h-screen px-4">
          <div className="mb-12 text-center">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-3">
              AI Search
            </h1>
            <p className="text-gray-500 text-lg">智能搜索引擎 · 基于本地数据</p>
          </div>
          <form onSubmit={handleSearch} className="w-full max-w-2xl">
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl blur opacity-25 group-hover:opacity-50 transition" />
              <div className="relative flex items-center bg-[#1a1a2e] rounded-xl border border-gray-700/50">
                <svg className="w-5 h-5 ml-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索任何内容..."
                  className="flex-1 bg-transparent px-4 py-4 text-lg outline-none placeholder-gray-500"
                  autoFocus
                />
                <button
                  type="submit"
                  className="mr-2 px-5 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg text-sm font-medium hover:opacity-90 transition"
                >
                  搜索
                </button>
              </div>
            </div>
          </form>
          <div className="mt-12 flex gap-2 flex-wrap justify-center max-w-xl">
            {['中铁集团', 'Next.js', 'SQLite', 'Tailwind CSS', 'TypeScript', '人工智能'].map((s) => (
              <button
                key={s}
                onClick={() => { setQuery(s); }}
                className="px-3 py-1.5 text-sm bg-[#1a1a2e] border border-gray-700/50 rounded-full text-gray-400 hover:text-white hover:border-gray-500 transition cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* 搜索结果页 */
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* 顶部搜索栏 */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="relative flex items-center bg-[#1a1a2e] rounded-xl border border-gray-700/50">
              <svg className="w-5 h-5 ml-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="继续搜索..."
                className="flex-1 bg-transparent px-4 py-3 outline-none placeholder-gray-500"
                autoFocus
              />
              <button
                type="submit"
                disabled={loading}
                className="mr-2 px-4 py-1.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg text-sm font-medium hover:opacity-90 transition disabled:opacity-50"
              >
                {loading ? '搜索中...' : '搜索'}
              </button>
            </div>
          </form>

          {/* 双栏布局 */}
          <div className="flex gap-6 flex-col lg:flex-row">
            {/* 左侧：AI 回答 */}
            <div className="lg:w-1/2 xl:w-3/5">
              <div className="bg-[#1a1a2e] rounded-xl border border-gray-700/50 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-sm font-bold">AI</div>
                  <span className="text-sm text-gray-400">AI 助手回答</span>
                </div>
                {loading ? (
                  <div className="flex items-center gap-3 text-gray-400">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span>正在思考中...</span>
                  </div>
                ) : (
                  <div className="prose prose-invert max-w-none whitespace-pre-wrap leading-relaxed text-gray-300">
                    {displayedAnswer}
                    {displayedAnswer.length < answer.length && <span className="inline-block w-2 h-5 bg-blue-400 ml-0.5 animate-pulse" />}
                  </div>
                )}
              </div>

              {/* 引用来源 */}
              {results.length > 0 && (
                <div className="mt-4 bg-[#1a1a2e] rounded-xl border border-gray-700/50 p-6">
                  <h3 className="text-sm font-medium text-gray-400 mb-3">📎 引用来源 ({results.length})</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.map((r) => (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-2 rounded-lg bg-[#0f0f11] hover:bg-[#252535] transition text-sm"
                      >
                        <span className="text-blue-400 text-xs font-mono">[{r.source}]</span>
                        <span className="text-gray-300 truncate">{r.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 右侧：搜索结果 */}
            <div className="lg:w-1/2 xl:w-2/5">
              <h3 className="text-sm font-medium text-gray-400 mb-3">搜索结果</h3>
              {results.length === 0 && !loading ? (
                <div className="text-gray-500 text-center py-12">没有找到相关结果</div>
              ) : (
                <div className="space-y-3">
                  {results.map((r) => (
                    <a
                      key={r.id}
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block bg-[#1a1a2e] rounded-xl border border-gray-700/50 p-4 hover:border-blue-500/30 hover:bg-[#1e1e35] transition"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-gray-500 font-mono">{r.source}</span>
                      </div>
                      <h4 className="text-blue-400 font-medium mb-1 hover:underline">{r.title}</h4>
                      <p className="text-gray-400 text-sm line-clamp-2">{r.snippet}</p>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
