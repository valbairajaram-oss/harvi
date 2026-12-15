import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Shield,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { createUser, deleteUser, listUsers, updateUser } from '../api/users';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import type { AuthUser, UserPermissions, UserRole } from '../types/domain';

const DEFAULT_USER_PERMS: UserPermissions = {
  can_view_all_customers: false,
  can_export: true,
  can_delete: false,
  can_edit_settings: false,
};

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { t } = useI18n();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [permissions, setPermissions] = useState<UserPermissions>(DEFAULT_USER_PERMS);

  const [editing, setEditing] = useState<AuthUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editLoginId, setEditLoginId] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('user');
  const [editPassword, setEditPassword] = useState('');
  const [editPerms, setEditPerms] = useState<UserPermissions>(DEFAULT_USER_PERMS);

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
      setPermissions(DEFAULT_USER_PERMS);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to create user');
    }
  };

  const openEdit = (u: AuthUser) => {
    setEditing(u);
    setEditName(u.name);
    setEditLoginId(u.login_id);
    setEditRole(u.role);
    setEditPassword('');
    setEditPerms(u.permissions || DEFAULT_USER_PERMS);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    try {
      await updateUser(editing.id, {
        name: editName,
        login_id: editLoginId,
        role: editRole,
        permissions: editPerms,
        ...(editPassword.trim().length >= 4 ? { new_password: editPassword.trim() } : {}),
      });
      setEditing(null);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to update user');
    }
  };

  const toggleActive = async (target: AuthUser) => {
    if (target.id === currentUser?.id) return;
    setError('');
    try {
      await updateUser(target.id, { is_active: !target.is_active });
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to toggle user');
    }
  };

  const handleDelete = async (target: AuthUser) => {
    if (target.id === currentUser?.id) return;
    if (
      !window.confirm(
        `Delete user "${target.name}" (${target.login_id})? Their customers will be transferred to you.`
      )
    ) {
      return;
    }
    setError('');
    try {
      await deleteUser(target.id);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete user');
    }
  };

  const roleBadge = (r: UserRole) => {
    if (r === 'super_admin') {
      return { label: t('roleSuperAdmin'), cls: 'bg-[#0B2341] text-[#E5C76B]' };
    }
    if (r === 'admin') {
      return { label: t('roleAdmin'), cls: 'bg-amber-100 text-[#8C6D24]' };
    }
    return { label: t('roleUser'), cls: 'bg-slate-100 text-slate-700' };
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
              <option value="super_admin">{t('roleSuperAdmin')}</option>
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
                <th className="py-2 pr-4">{t('userStatus')}</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const badge = roleBadge(u.role);
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium">{u.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{u.login_id}</td>
                    <td className="py-3 pr-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{u.customer_count ?? 0}</td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        disabled={isSelf}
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
                    <td className="py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium text-[#0B2341] hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                            title={t('deleteLabel')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5DEC9] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B2341] text-white">
              <div className="font-bold text-sm">{t('editUserTitle')}</div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="p-5 space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-medium text-[#0B2341] mb-1">
                  {t('userName')} *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2341] mb-1">Login ID *</label>
                <input
                  type="text"
                  required
                  value={editLoginId}
                  onChange={(e) => setEditLoginId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2341] mb-1">
                  {t('userRole')}
                </label>
                <select
                  value={editRole}
                  disabled={editing.id === currentUser?.id}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm disabled:opacity-60"
                >
                  <option value="user">{t('roleUser')}</option>
                  <option value="admin">{t('roleAdmin')}</option>
                  <option value="super_admin">{t('roleSuperAdmin')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2341] mb-1">
                  New Password (optional)
                </label>
                <input
                  type="password"
                  minLength={4}
                  placeholder="Leave blank to keep existing"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              {editRole === 'user' && (
                <div className="flex flex-wrap gap-3 text-xs text-[#0B2341] pt-1">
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
                        checked={Boolean(editPerms[key])}
                        onChange={(e) =>
                          setEditPerms({ ...editPerms, [key]: e.target.checked })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
