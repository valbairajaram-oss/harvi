import React, { useEffect, useState } from 'react';
import { Shield, UserPlus, CheckCircle2, XCircle } from 'lucide-react';
import { createUser, listUsers, updateUser } from '../api/users';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import type { AuthUser, UserPermissions, UserRole } from '../types/domain';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { t } = useI18n();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [permissions, setPermissions] = useState<UserPermissions>({
    can_view_all_customers: false,
    can_export: true,
    can_delete: false,
    can_edit_settings: false,
  });

  const load = async () => {
    try {
      const res = await listUsers();
      setUsers(res.users);
    } catch (err: any) {
      setError(err?.message || 'Failed to load users');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await createUser({ name, login_id: loginId, password, role, permissions });
      setName('');
      setLoginId('');
      setPassword('');
      setRole('user');
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to create user');
    }
  };

  const toggleActive = async (target: AuthUser) => {
    if (target.id === currentUser?.id) return;
    await updateUser(target.id, { is_active: !target.is_active });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <UserPlus className="w-5 h-5 text-[#B8923A]" />
          <h2 className="text-lg font-bold text-[#0B2341]">{t('addUserTitle')}</h2>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder={t('userName')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Mobile / Email (Login ID)"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              minLength={4}
              placeholder={t('passwordLabel')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            >
              <option value="user">{t('roleUser')}</option>
              <option value="admin">{t('roleAdmin')}</option>
            </select>
          </div>

          {role === 'user' && (
            <div className="flex flex-wrap gap-4 text-xs text-[#0B2341]">
              {(
                [
                  ['can_view_all_customers', t('permViewAll')],
                  ['can_export', t('permExport')],
                  ['can_delete', t('permDelete')],
                  ['can_edit_settings', t('permEditSettings')],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(permissions[key])}
                    onChange={(e) =>
                      setPermissions({ ...permissions, [key]: e.target.checked })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          )}

          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-sm font-medium cursor-pointer"
          >
            {t('createUser')}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-[#B8923A]" />
          <h2 className="text-lg font-bold text-[#0B2341]">{t('usersTitle')}</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="py-2 pr-4">{t('userName')}</th>
                <th className="py-2 pr-4">Login ID</th>
                <th className="py-2 pr-4">{t('userRole')}</th>
                <th className="py-2 pr-4">{t('customersCount')}</th>
                <th className="py-2">{t('userStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-600">{u.login_id}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        u.role === 'admin'
                          ? 'bg-amber-100 text-[#8C6D24]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {u.role === 'admin' ? t('roleAdmin') : t('roleUser')}
                    </span>
                  </td>
                  <td className="py-3 pr-4">{u.customer_count ?? 0}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      disabled={u.id === currentUser?.id}
                      onClick={() => toggleActive(u)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-50 ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {u.is_active ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> {t('active')}
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> {t('disabled')}
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
