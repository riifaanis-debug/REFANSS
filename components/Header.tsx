import React, { useState, useEffect } from 'react';
import { Menu, User, Sun, Moon } from 'lucide-react';
import SideMenu from './SideMenu';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import Logo from './Logo';

const Header: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout, token } = useAuth();
  const { t, toggleLanguage, language } = useLanguage();
  const [isDark, setIsDark] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; mode: string; error?: string } | null>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    }

    // Check DB status
    const checkDb = async () => {
      try {
        const res = await fetch('/api/health/db');
        if (res.ok) {
          const data = await res.json();
          setDbStatus(data);
        }
      } catch (err) {
        console.error("DB check failed:", err);
      }
    };
    checkDb();
    const dbInterval = setInterval(checkDb, 30000); // Check every 30s

    if (user && token) {
      fetchUnreadCount();
      // Poll for notifications every 2 minutes
      const interval = setInterval(fetchUnreadCount, 120000);
      return () => {
        window.removeEventListener('scroll', handleScroll);
        clearInterval(interval);
        clearInterval(dbInterval);
      };
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearInterval(dbInterval);
    };
  }, [user, token]);

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const unread = data.filter((n: any) => !n.is_read).length;
        setUnreadCount(unread);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenAuth = () => {
    window.dispatchEvent(new CustomEvent('open-auth'));
  };

  const handleOpenDashboard = () => {
    window.location.hash = '#/dashboard';
  };

  const handleOpenAdmin = () => {
    window.location.hash = '#/admin';
  };

  const toggleTheme = () => {
    const nextTheme = !isDark;
    setIsDark(nextTheme);
    document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme', nextTheme ? 'dark' : 'light');
  };

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 h-[72px] flex items-center
        ${isScrolled ? 'bg-white/80 dark:bg-brand/80 backdrop-blur-xl border-b border-gold/20 shadow-lg' : 'bg-transparent'}`}>
        
        <div className="container mx-auto px-4 md:px-8 flex items-center justify-between">
          {/* Right: User Actions (RTL: Right edge) */}
          <div className="flex-1 flex items-center justify-start gap-3 order-1">
            {/* DB Status Indicator */}
            {dbStatus && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm transition-all hover:bg-white/20 group relative cursor-help">
                <div className={`w-1.5 h-1.5 rounded-full ${dbStatus.connected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]' : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'} animate-pulse`}></div>
                <span className="text-[9px] font-bold text-white/70 uppercase tracking-tighter">
                  {dbStatus.connected ? 'DB' : 'LOCAL'}
                </span>
                {/* Tooltip */}
                <div className="absolute top-full left-0 mt-2 w-64 p-3 bg-brand/95 backdrop-blur-xl border border-gold/30 rounded-lg shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-[60] text-[10px] text-white leading-tight">
                  {dbStatus.connected 
                    ? 'قاعدة البيانات متصلة وتعمل بنجاح (Neon DB)' 
                    : (
                      <div className="space-y-1">
                        <p className="font-bold text-amber-400">قاعدة البيانات غير متصلة</p>
                        <p>يتم استخدام التخزين المحلي المؤقت (Local Storage).</p>
                        <p className="mt-2 text-white/60 italic border-t border-white/10 pt-1">
                          الخطأ: {dbStatus.error || 'غير معروف'}
                        </p>
                        <p className="mt-1 text-gold/80">يرجى التحقق من DATABASE_URL في Secrets.</p>
                      </div>
                    )}
                </div>
              </div>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                {user.role === 'admin' && (
                  <button 
                    onClick={handleOpenAdmin} 
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-brand text-gold hover:bg-brand/90 transition-all shadow-md"
                  >
                    <span className="hidden md:block text-[9px] font-black uppercase">لوحة الإدارة</span>
                  </button>
                )}
                <button 
                  onClick={handleOpenDashboard} 
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-gold/10 border border-gold/30 text-gold hover:bg-gold/20 transition-all group relative"
                >
                  <span className="hidden md:block text-[10px] font-bold">{user.fullName || user.name || 'حسابي'}</span>
                  <User size={16} className="group-hover:rotate-12 transition-transform" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-brand animate-pulse"></span>
                  )}
                </button>
              </div>
            ) : (
              <button 
                onClick={handleOpenAuth} 
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 border
                  border-gold/50 text-brand dark:text-gold hover:bg-gold/10 whitespace-nowrap`}
              >
                {t('login_register')}
              </button>
            )}
          </div>

          {/* Center: Logo */}
          <a href="/" onClick={(e) => { e.preventDefault(); window.scrollTo({top:0, behavior:'smooth'}); }} className="flex-shrink-0 flex items-center justify-center order-2 transition-transform hover:scale-105 active:scale-95 mx-4">
            <Logo className="w-[150px] md:w-[200px] h-auto" variant="default" />
          </a>

          {/* Left: Menu & Controls (RTL: Left edge) */}
          <div className="flex-1 flex items-center justify-end gap-2 md:gap-4 order-3">
            <div className="hidden md:flex items-center gap-2">
              <button onClick={toggleLanguage} className="w-10 h-10 flex items-center justify-center font-bold text-xs rounded-xl transition-all hover:bg-gold/10 text-brand dark:text-gold">
                {language === 'ar' ? 'EN' : 'ع'}
              </button>
              <button onClick={toggleTheme} className="w-10 h-10 flex items-center justify-center rounded-xl transition-all hover:bg-gold/10 text-brand dark:text-gold">
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </div>

            <button onClick={() => setIsMenuOpen(true)} className="p-2 rounded-xl transition-all hover:bg-gold/10 group text-brand dark:text-gold">
              <Menu size={24} className="group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>
      </header>

      <SideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </>
  );
};

export default Header;