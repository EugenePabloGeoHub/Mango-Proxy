/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Search, Globe, Shield, Zap, RefreshCw, ChevronLeft, ChevronRight, Home, ExternalLink, X, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [url, setUrl] = useState('');
  const [tabs, setTabs] = useState<{ id: string, url: string, targetUrl: string }[]>(() => {
    const saved = localStorage.getItem('mango_tabs');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeTabId, setActiveTabId] = useState<string | null>(tabs.length > 0 ? tabs[0].id : null);
  const [isLoading, setIsLoading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    localStorage.setItem('mango_tabs', JSON.stringify(tabs));
  }, [tabs]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setIsLoading(true);
    let target = url.trim();
    
    if (!target.includes('.') || target.includes(' ')) {
      target = `https://www.google.com/search?q=${encodeURIComponent(target)}`;
    } else if (!target.startsWith('http')) {
      target = 'https://' + target;
    }
    
    const newId = Math.random().toString(36).substring(7);
    const newTab = { id: newId, url: target, targetUrl: `/api/proxy?url=${encodeURIComponent(target)}` };
    setTabs([...tabs, newTab]);
    setActiveTabId(newId);
    setUrl('');
  };

  const closeTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newTabs = tabs.filter(t => t.id !== id);
    setTabs(newTabs);
    if (activeTabId === id) {
      setActiveTabId(newTabs.length > 0 ? newTabs[newTabs.length - 1].id : null);
    }
  };

  const activeTab = tabs.find(t => t.id === activeTabId);

  return (
    <div className="min-h-screen bg-mango-orange text-white font-sans selection:bg-white selection:text-mango-orange overflow-hidden flex flex-col">
      {/* Background Shapes */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-[400px] h-[400px] bg-white/10 rounded-full" />
        <div className="absolute -bottom-12 -right-12 w-[300px] h-[300px] bg-white/10 rounded-full" />
        <div className="absolute top-[20%] right-[10%] w-[150px] h-[150px] bg-white/10 rounded-full" />
      </div>

      <div className="relative z-10 flex flex-col items-center flex-1">
        <AnimatePresence mode="wait">
          {!activeTab ? (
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
            </motion.div>
          ) : (
            <div className="w-full flex-1 flex flex-col animate-in fade-in duration-500 overflow-hidden">
              {/* Browser Header */}
              <header className="bg-white/10 backdrop-blur-md border-b border-white/10 py-2 px-4 flex items-center gap-4 shrink-0 overflow-x-auto no-scrollbar">
                <button onClick={() => setActiveTabId(null)} className="flex items-center gap-2 group shrink-0">
                  <MangoIcon className="w-8 h-8 scale-75" />
                </button>
                
                {/* Tabs Bar */}
                <div className="flex gap-2 flex-1 overflow-x-auto no-scrollbar py-1">
                  {tabs.map((tab) => (
                    <div 
                      key={tab.id}
                      onClick={() => setActiveTabId(tab.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl cursor-pointer transition-all border ${
                        activeTabId === tab.id 
                          ? 'bg-white text-mango-orange border-white font-bold' 
                          : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                      } max-w-[200px] shrink-0`}
                    >
                      <Globe size={14} className={activeTabId === tab.id ? 'text-mango-orange' : 'text-white/50'} />
                      <span className="truncate text-xs">{tab.url}</span>
                      <button 
                        onClick={(e) => closeTab(tab.id, e)}
                        className="hover:bg-black/10 rounded-full p-0.5"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  <button 
                    onClick={() => setActiveTabId(null)}
                    className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors shrink-0"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <div className="flex gap-2 shrink-0">
                  <NavBtn icon={<ChevronLeft size={16} />} onClick={() => iframeRef.current?.contentWindow?.history.back()} />
                  <NavBtn icon={<ChevronRight size={16} />} onClick={() => iframeRef.current?.contentWindow?.history.forward()} />
                  <NavBtn 
                    icon={<RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />} 
                    onClick={() => {
                      const current = activeTab.targetUrl;
                      const tabId = activeTab.id;
                      setTabs(tabs.map(t => t.id === tabId ? { ...t, targetUrl: '' } : t));
                      setTimeout(() => {
                        setTabs(tabs.map(t => t.id === tabId ? { ...t, targetUrl: current } : t));
                      }, 10);
                    }} 
                  />
                </div>
              </header>

              {/* Iframe View */}
              <div className="flex-1 bg-white relative">
                {isLoading && (
                  <div className="absolute inset-0 z-20 bg-mango-orange/20 backdrop-blur-[2px] flex items-center justify-center">
                    <div className="bg-white p-6 rounded-3xl shadow-2xl flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-4 border-mango-orange border-t-transparent rounded-full animate-spin" />
                      <span className="text-mango-orange font-bold text-sm">Squeezing...</span>
                    </div>
                  </div>
                )}
                <iframe
                  ref={iframeRef}
                  key={activeTab.id + activeTab.targetUrl}
                  src={activeTab.targetUrl || 'about:blank'}
                  className="w-full h-full border-none bg-white absolute inset-0"
                  onLoad={() => setIsLoading(false)}
                  title="Mango Browser"
                  referrerPolicy="no-referrer"
                  sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                />
              </div>
            </div>
          )}
        </AnimatePresence>

        {!activeTab && (
          <footer className="py-6 text-white/40 text-sm font-medium mt-auto">
            © 2026 Mango Proxy • Squeeze the Web
          </footer>
        )}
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
