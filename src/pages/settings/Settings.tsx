import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { User, Globe, Lock, Save, Users, Shield } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import type { Profile, UserRole } from '../../types';

const languages = [
  { code: 'en', label: 'settings.english' },
  { code: 'fr', label: 'settings.french' },
  { code: 'ar', label: 'settings.arabic' },
];

const ROLES: UserRole[] = ['admin', 'designer', 'sales'];

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { profile, user, fetchProfile } = useAuthStore();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState('');
  const [teamMembers, setTeamMembers] = useState<Profile[]>([]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone || '');
      if (profile.role === 'admin') fetchTeam();
    }
  }, [profile]);

  async function fetchTeam() {
    const { data } = await supabase.from('profiles').select('*').order('created_at');
    setTeamMembers(data || []);
  }

  function changeLanguage(code: string) {
    i18n.changeLanguage(code);
    localStorage.setItem('language', code);
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = code;
    if (profile) {
      supabase.from('profiles').update({ language: code }).eq('id', profile.id);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMessage('');
    await supabase.from('profiles').update({ full_name: fullName, phone, updated_at: new Date().toISOString() }).eq('id', profile.id);
    await fetchProfile(profile.id);
    setMessage(t('settings.profileUpdated'));
    setSaving(false);
    setTimeout(() => setMessage(''), 3000);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPwMessage(t('settings.passwordMismatch'));
      return;
    }
    setPwSaving(true);
    setPwMessage('');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPwMessage(error.message);
    } else {
      setPwMessage(t('common.success'));
      setNewPassword('');
      setConfirmPassword('');
    }
    setPwSaving(false);
  }

  async function updateRole(memberId: string, role: UserRole) {
    await supabase.from('profiles').update({ role, updated_at: new Date().toISOString() }).eq('id', memberId);
    fetchTeam();
  }

  const roleLabels: Record<string, string> = {
    admin: t('settings.admin'),
    designer: t('settings.designer'),
    sales: t('settings.sales'),
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">{t('settings.title')}</h1>

      <div className="card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-teal-100 text-teal-700 rounded-xl flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">{t('settings.profile')}</h2>
            <p className="text-sm text-gray-500">{profile?.role ? roleLabels[profile.role] || profile.role : ''}</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="label">{t('auth.fullName')}</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">{t('auth.email')}</label>
            <input type="email" value={user?.email || ''} className="input bg-gray-50" disabled />
          </div>
          <div>
            <label className="label">{t('common.phone')}</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">{t('common.role')}</label>
            <input type="text" value={profile?.role ? roleLabels[profile.role] || profile.role : ''} className="input bg-gray-50" disabled />
          </div>
          {message && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">{message}</div>
          )}
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" />
            {t('common.save')}
          </button>
        </form>
      </div>

      <div className="card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-gray-900">{t('settings.language')}</h2>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => changeLanguage(lang.code)}
              className={`px-4 py-3 rounded-xl text-sm font-medium border-2 transition-all ${
                i18n.language === lang.code
                  ? 'border-teal-500 bg-teal-50 text-teal-700'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <span className="text-lg block mb-1">{lang.code.toUpperCase()}</span>
              {t(lang.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-amber-100 text-amber-700 rounded-xl flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-gray-900">{t('settings.changePassword')}</h2>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="label">{t('settings.newPassword')}</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input" minLength={6} required />
          </div>
          <div>
            <label className="label">{t('settings.confirmPassword')}</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input" minLength={6} required />
          </div>
          {pwMessage && (
            <div className={`p-3 rounded-lg text-sm border ${pwMessage === t('common.success') ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>{pwMessage}</div>
          )}
          <button type="submit" disabled={pwSaving} className="btn-primary">
            <Lock className="w-4 h-4" />
            {t('settings.changePassword')}
          </button>
        </form>
      </div>

      {profile?.role === 'admin' && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-violet-100 text-violet-700 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-gray-900">{t('settings.teamManagement')}</h2>
          </div>
          <div className="space-y-3">
            {teamMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{member.full_name}</p>
                    <p className="text-xs text-gray-500">{member.phone || ''}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-gray-400" />
                  <select
                    value={member.role}
                    onChange={(e) => updateRole(member.id, e.target.value as UserRole)}
                    className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                    disabled={member.id === profile?.id}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{roleLabels[r] || r}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
