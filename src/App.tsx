/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Search, Globe, Shield, Zap, RefreshCw, ChevronLeft, ChevronRight, Home, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [url, setUrl] = useState('');
  const [proxyUrl, setProxyUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<string[]>(() => {
    const saved = localStorage.getItem('mango_history');
    return saved ? JSON.parse(saved) : [];
  });
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const saveToHistory = (targetUrl: string) => {
    const newHistory = [targetUrl, ...history.filter(h => h !== targetUrl)].slice(0, 5);
    setHistory(newHistory);
    localStorage.setItem('mango_history', JSON.stringify(newHistory));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setIsLoading(true);
    let target = url.trim();
    
    // Smart Search: If doesn't look like a URL, search Google
    if (!target.includes('.') || target.includes(' ')) {
      target = `https://www.google.com/search?q=${encodeURIComponent(target)}`;
    } else if (!target.startsWith('http')) {
      target = 'https://' + target;
    }
    
    saveToHistory(target);
    setProxyUrl(`/api/proxy?url=${encodeURIComponent(target)}`);
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  const goHome = () => {
    setProxyUrl(null);
    setUrl('');
  };

  return (
    <div className="min-h-screen bg-mango-orange text-white font-sans selection:bg-white selection:text-mango-orange overflow-x-hidden">
      {/* Background Shapes */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-[400px] h-[400px] bg-white/10 rounded-full" />
        <div className="absolute -bottom-12 -right-12 w-[300px] h-[300px] bg-white/10 rounded-full" />
        <div className="absolute top-[20%] right-[10%] w-[150px] h-[150px] bg-white/10 rounded-full" />
      </div>

      <div className="relative z-10 flex flex-col items-center min-h-screen">
        <AnimatePresence mode="wait">
          {!proxyUrl ? (
            <motion.div
              key="home"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl px-6 text-center"
            >
              {/* Giant Title */}
              <div className="flex flex-col md:flex-row items-center justify-center mb-10">
                <MangoIcon className="mb-6 md:mb-0 md:mr-8 scale-150" />
                <h1 className="text-7xl md:text-[110px] font-black tracking-tighter drop-shadow-lg leading-none">
                  Mango Proxy
                </h1>
              </div>

              {/* Search Container */}
              <form onSubmit={handleSearch} className="w-full relative max-w-3xl">
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Type a URL or search anything..."
                  autoFocus
                  className="w-full bg-white text-gray-800 rounded-full py-6 px-10 text-xl md:text-2xl shadow-2xl outline-none focus:scale-[1.02] transition-transform pr-36"
                  id="url-input"
                />
                <button 
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-mango-yellow hover:bg-mango-gold text-white font-black py-3 px-8 rounded-full shadow-lg transition-colors text-lg"
                  id="go-button"
                >
                  Surf Now
                </button>
              </form>

              {/* New Feature: Recent History */}
              {history.length > 0 && (
                <div className="mt-16 w-full max-w-xl">
                  <h4 className="text-white/40 uppercase tracking-widest text-xs font-black mb-6">Recent Squeezes</h4>
                  <div className="flex flex-col gap-2">
                    {history.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setUrl(item);
                          setProxyUrl(`/api/proxy?url=${encodeURIComponent(item)}`);
                        }}
                        className="flex items-center gap-3 p-4 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 transition-all text-left group"
                      >
                        <Globe size={16} className="text-mango-yellow opacity-50 group-hover:opacity-100" />
                        <span className="truncate text-sm font-medium opacity-80 group-hover:opacity-100">{item}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="w-full flex-1 flex flex-col animate-in fade-in duration-500">
              {/* Browser Header */}
              <header className="bg-white/10 backdrop-blur-md border-b border-white/10 py-3 px-6 flex items-center gap-4 shrink-0">
                <button onClick={goHome} className="flex items-center gap-2 group">
                  <MangoIcon className="w-8 h-8 scale-75" />
                  <span className="font-black text-xl tracking-tight hidden sm:block">Mango</span>
                </button>
                
                <div className="flex-1 max-w-3xl mx-auto flex gap-2">
                  <div className="flex items-center bg-white/10 rounded-full px-4 py-2 flex-1 border border-white/10">
                    <Globe className="w-4 h-4 mr-2 opacity-50" />
                    <input 
                      type="text" 
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSearch(e as unknown as React.FormEvent)}
                      className="bg-transparent border-none outline-none text-sm w-full font-medium"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <NavBtn icon={<ChevronLeft size={18} />} onClick={() => iframeRef.current?.contentWindow?.history.back()} />
                  <NavBtn icon={<ChevronRight size={18} />} onClick={() => iframeRef.current?.contentWindow?.history.forward()} />
                  <NavBtn 
                    icon={<RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />} 
                    onClick={() => {
                      const current = proxyUrl;
                      setProxyUrl(null);
                      setTimeout(() => setProxyUrl(current), 10);
                    }} 
                  />
                  <a 
                    href={url.startsWith('http') ? url : 'https://' + url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 hover:bg-white/10 rounded-xl transition-colors border border-white/5 active:scale-90"
                    title="Open in New Tab (Bypass Proxy)"
                  >
                    <ExternalLink size={18} />
                  </a>
                </div>
              </header>

              {/* Iframe View */}
              <div className="flex-1 bg-white relative h-full">
                {isLoading && (
                  <div className="absolute inset-0 z-20 bg-mango-orange/20 backdrop-blur-[2px] flex items-center justify-center">
                    <div className="bg-white p-6 rounded-3xl shadow-2xl flex flex-col items-center gap-3">
                      <div className="w-10 h-10 border-4 border-mango-orange border-t-transparent rounded-full animate-spin" />
                      <span className="text-mango-orange font-bold">Peeling the mango...</span>
                    </div>
                  </div>
                )}
                <iframe
                  ref={iframeRef}
                  src={proxyUrl}
                  className="w-full h-full border-none bg-white absolute inset-0"
                  onLoad={handleIframeLoad}
                  title="Mango Browser"
                  referrerPolicy="no-referrer"
                  sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                />
              </div>
            </div>
          )}
        </AnimatePresence>

        <footer className="py-6 text-white/40 text-sm font-medium mt-auto">
          © 2026 Mango Proxy • Squeeze the Web
        </footer>
      </div>
    </div>
  );
}

function MangoIcon({ className = "" }: { className?: string }) {
  return (
    <div className={`relative w-20 h-20 bg-mango-gold rounded-[40%_60%_70%_30%/40%_50%_60%_50%] shadow-[inset_-10px_-10px_0px_rgba(255,140,0,0.5)] ${className}`}>
      <div className="absolute -top-2.5 right-5 w-2.5 h-5 bg-[#2D6A4F] rounded-full rotate-[15deg]" />
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest border border-white/10 shadow-sm">
      {children}
    </span>
  );
}

function NavBtn({ icon, onClick }: { icon: React.ReactNode, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="p-2 hover:bg-white/10 rounded-xl transition-colors border border-white/5 active:scale-90"
    >
      {icon}
    </button>
  );
}
