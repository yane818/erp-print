import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Bell, Menu, LogOut, Globe, ChevronDown, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

const languages = [
  { code: 'en', label: 'English', nativeLabel: 'EN' },
  { code: 'fr', label: 'Fran\u00e7ais', nativeLabel: 'FR' },
  { code: 'ar', label: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629', nativeLabel: 'AR' },
];

interface TopbarProps {
  onMenuClick: () => void;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuthStore();
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setShowLangMenu(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    async function fetchUnread() {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false);
      setUnreadCount(count || 0);
    }
    if (profile) fetchUnread();
  }, [profile]);

  function changeLanguage(code: string) {
    i18n.changeLanguage(code);
    localStorage.setItem('language', code);
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = code;
    setShowLangMenu(false);
  }

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  const currentLang = languages.find((l) => l.code === i18n.language) || languages[0];

  const roleLabels: Record<string, string> = {
    admin: t('settings.admin'),
    designer: t('settings.designer'),
    sales: t('settings.sales'),
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <Menu className="w-5 h-5 text-gray-600" />
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-1.5">
        <div ref={langRef} className="relative">
          <button
            onClick={() => setShowLangMenu(!showLangMenu)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-600"
          >
            <Globe className="w-4 h-4" />
            <span className="font-medium">{currentLang.nativeLabel}</span>
          </button>
          {showLangMenu && (
            <div className="absolute end-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-gray-200 py-1 min-w-[170px] animate-in fade-in slide-in-from-top-2 duration-150">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => changeLanguage(lang.code)}
                  className={`w-full text-start px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors ${
                    i18n.language === lang.code
                      ? 'text-teal-600 font-semibold bg-teal-50/50'
                      : 'text-gray-700'
                  }`}
                >
                  <span className="font-medium">{lang.nativeLabel}</span>
                  <span className="ms-2 text-gray-500">{lang.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={() => navigate('/notifications')}
          className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <Bell className="w-5 h-5 text-gray-600" />
          {unreadCount > 0 && (
            <span className="absolute top-1 end-1 min-w-[18px] h-[18px] bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        <div ref={userRef} className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 ps-2 pe-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="w-8 h-8 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4" />
              )}
            </div>
            <div className="hidden sm:block text-start">
              <p className="text-sm font-medium text-gray-900 leading-tight">
                {profile?.full_name || 'User'}
              </p>
              <p className="text-xs text-gray-500 leading-tight">
                {profile ? roleLabels[profile.role] || profile.role : ''}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-gray-400 hidden sm:block" />
          </button>
          {showUserMenu && (
            <div className="absolute end-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-gray-200 py-1 min-w-[200px] animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-900">
                  {profile?.full_name || 'User'}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {profile ? roleLabels[profile.role] || profile.role : ''}
                </p>
              </div>
              <button
                onClick={() => {
                  navigate('/settings');
                  setShowUserMenu(false);
                }}
                className="w-full text-start px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2.5"
              >
                <User className="w-4 h-4 text-gray-400" />
                {t('settings.profile')}
              </button>
              <hr className="my-1 border-gray-100" />
              <button
                onClick={handleSignOut}
                className="w-full text-start px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-2.5"
              >
                <LogOut className="w-4 h-4" />
                {t('nav.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
