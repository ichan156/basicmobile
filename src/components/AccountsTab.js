import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from './ScreenHeader';
import {
  createAdminUser,
  deactivateAdminUser,
  updateAdminUserStatus,
} from '../services/api';

const EMPTY_FORM = {
  nim: '',
  username: '',
  password: '',
  role: 'mahasiswa',
};

const ROLES = [
  {
    value: 'mahasiswa',
    label: 'Mahasiswa',
    icon: 'person-outline',
  },
  {
    value: 'admin',
    label: 'Admin',
    icon: 'shield-checkmark-outline',
  },
];

const ROLE_LABELS = {
  mahasiswa: 'Mahasiswa',
  student: 'Mahasiswa',
  admin: 'Admin',
};

const ROLE_STYLES = {
  mahasiswa: 'bg-indigo-50 text-indigo-700',
  student: 'bg-indigo-50 text-indigo-700',
  admin: 'bg-emerald-50 text-emerald-700',
};

function FormField({ label, hint, children }) {
  return (
    <View className="gap-1">
      <Text className="text-[11px] font-semibold text-slate-500">{label}</Text>
      {children}
      {hint ? (
        <Text className="text-[10px] text-slate-400">{hint}</Text>
      ) : null}
    </View>
  );
}

export default function AccountsTab({
  token,
  onBack,
  accounts = [],
  loading = false,
  error = '',
  onRetry,
  onAccountsChange,
}) {
  const users = accounts;

  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [pendingDeactivate, setPendingDeactivate] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editStatus, setEditStatus] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return users;

    return users.filter((account) =>
      [
        account.username,
        account.nim,
        account.name,
        account.major,
        String(account.semester),
        String(account.personId),
        ROLE_LABELS[account.role] || account.role,
        account.isActive ? 'aktif' : 'nonaktif',
      ].some((value) => String(value ?? '').toLowerCase().includes(search))
    );
  }, [query, users]);

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setActionError('');
    setSuccess('');
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setForm(EMPTY_FORM);
    setActionError('');
    setSuccess('');
  };

  const validateForm = () => {
    if (form.role === 'mahasiswa' && !form.nim.trim()) {
      return 'NIM wajib diisi untuk akun mahasiswa.';
    }
    if (form.role === 'admin' && !form.username.trim()) {
      return 'Username wajib diisi untuk akun admin.';
    }
    if (!form.password) return 'Kata sandi wajib diisi.';
    if (form.password.length < 8) return 'Kata sandi minimal 8 karakter.';

    return '';
  };

  const handleSubmit = async () => {
    if (saving) return;

    const validation = validateForm();
    if (validation) {
      setActionError(validation);
      setSuccess('');
      return;
    }

    setSaving(true);
    setActionError('');
    setSuccess('');

    try {
      const payload =
        form.role === 'mahasiswa'
          ? {
              nim: form.nim.trim(),
              password: form.password,
              role: 'mahasiswa',
            }
          : {
              username: form.username.trim(),
              password: form.password,
              role: 'admin',
            };

      await createAdminUser(token, payload);

      const accountLabel =
        form.role === 'admin' ? payload.username : payload.nim;

      setForm(EMPTY_FORM);
      setFormOpen(false);
      setSuccess(`Akun ${accountLabel} berhasil dibuat.`);
      await onRetry?.();
    } catch (err) {
      setActionError(err.message || 'Gagal membuat akun.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (account, isActive) => {
    if (updatingId || deactivating || !account.id) return;
    if (account.isActive === isActive) return;

    const previous = account.isActive;
    setUpdatingId(account.id);
    setActionError('');

    try {
      await updateAdminUserStatus(token, account.id, isActive);
      const nextUsers = users.map((item) =>
        item.id === account.id ? { ...item, isActive } : item
      );
      onAccountsChange?.(nextUsers);
    } catch (err) {
      const previousUsers = users.map((item) =>
        item.id === account.id ? { ...item, isActive: previous } : item
      );
      onAccountsChange?.(previousUsers);
      setActionError(err.message || 'Gagal mengubah status akun.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!pendingDeactivate || deactivating) return;

    const account = pendingDeactivate;
    setDeactivating(true);
    setActionError('');

    try {
      await deactivateAdminUser(token, account.id);
      const nextUsers = users.map((item) =>
        item.id === account.id ? { ...item, isActive: false } : item
      );
      onAccountsChange?.(nextUsers);
      setPendingDeactivate(null);
      setSuccess(`Akun ${account.username} dinonaktifkan.`);
    } catch (err) {
      setActionError(err.message || 'Gagal menonaktifkan akun.');
    } finally {
      setDeactivating(false);
    }
  };

  const openEdit = (account) => {
    setEditingUser(account);
    setEditStatus(account.isActive);
    setFormOpen(false);
    setForm(EMPTY_FORM);
    setActionError('');
    setSuccess('');
  };

  const closeEdit = () => {
    if (savingEdit) return;
    setEditingUser(null);
    setActionError('');
    setSuccess('');
  };

  const handleSaveEdit = async () => {
    if (!editingUser || savingEdit) return;

    setSavingEdit(true);
    setActionError('');
    setSuccess('');

    try {
      await updateAdminUserStatus(token, editingUser.id, editStatus);
      const nextUsers = users.map((item) =>
        item.id === editingUser.id ? { ...item, isActive: editStatus } : item
      );
      onAccountsChange?.(nextUsers);
      setSuccess(`Status akun ${editingUser.username} berhasil diperbarui.`);
      setEditingUser(null);
    } catch (err) {
      setActionError(err.message || 'Gagal mengubah akun.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 96 }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Akun"
        subtitle="Data akun terdaftar"
        onBack={onBack}
        action={
          <TouchableOpacity
            onPress={onRetry}
            disabled={loading}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center"
            accessibilityLabel="Refresh daftar akun"
          >
            <Ionicons
              name={loading ? 'refresh' : 'refresh-outline'}
              size={18}
              color={loading ? '#94A3B8' : '#4F46E5'}
            />
          </TouchableOpacity>
        }
      />

      {error ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3">
          <Text className="text-xs text-rose-700">{error}</Text>
          <TouchableOpacity onPress={onRetry} className="mt-2 self-start">
            <Text className="text-xs font-bold text-rose-800">Coba lagi</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {success ? (
        <View className="bg-green-50 border border-green-200 rounded-xl p-3 mt-3">
          <Text className="text-xs text-green-800">{success}</Text>
        </View>
      ) : null}

      {actionError ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-3">
          <Text className="text-xs text-rose-700">{actionError}</Text>
        </View>
      ) : null}

      {editingUser ? (
        <View className="bg-white rounded-[14px] p-4 border border-slate-200 mt-3 gap-3">
          <Text className="text-base font-bold text-slate-900">Ubah Akun</Text>

          <FormField label="Username/NIM">
            <TextInput
              value={editingUser.username || '-'}
              editable={false}
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
          </FormField>

          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-[11px] font-semibold text-slate-500">
              Status
            </Text>
            <TouchableOpacity
              onPress={() => setEditStatus(!editStatus)}
              className={`px-3 py-1.5 rounded-lg ${
                editStatus ? 'bg-green-100' : 'bg-slate-100'
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  editStatus ? 'text-green-700' : 'text-slate-600'
                }`}
              >
                {editStatus ? 'Aktif' : 'Nonaktif'}
              </Text>
            </TouchableOpacity>
          </View>

          {actionError ? (
            <View className="bg-rose-50 border border-rose-200 rounded-[10px] p-3">
              <Text className="text-xs text-rose-700">{actionError}</Text>
            </View>
          ) : null}

          <View className="flex-row gap-2 mt-1">
            <TouchableOpacity
              onPress={closeEdit}
              disabled={savingEdit}
              className="flex-1 bg-slate-100 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-slate-700">Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSaveEdit}
              disabled={savingEdit}
              className="flex-1 bg-indigo-600 rounded-[10px] py-2.5 items-center flex-row justify-center gap-2"
            >
              {savingEdit ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : null}
              <Text className="text-xs font-bold text-white">
                {savingEdit ? 'Menyimpan...' : 'Simpan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : formOpen ? (
        <View className="bg-white rounded-[14px] p-4 border border-slate-200 mt-3 gap-3">
          <Text className="text-base font-bold text-slate-900">Tambah Akun</Text>

          <View className="gap-1">
            <Text className="text-[11px] font-semibold text-slate-500">Role</Text>
            <View className="flex-row gap-2">
              {ROLES.map((item) => {
                const active = form.role === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() => updateField('role', item.value)}
                    className={`flex-1 flex-row items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border ${
                      active
                        ? 'bg-indigo-50 border-indigo-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <Ionicons
                      name={item.icon}
                      size={16}
                      color={active ? '#4F46E5' : '#64748B'}
                    />
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-indigo-700' : 'text-slate-600'
                      }`}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {form.role === 'mahasiswa' ? (
            <FormField
              label="NIM"
              hint="Username akun otomatis menggunakan NIM."
            >
              <TextInput
                value={form.nim}
                onChangeText={(value) => updateField('nim', value)}
                placeholder="Masukkan NIM"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
              />
            </FormField>
          ) : (
            <FormField
              label="Username"
              hint="Username login untuk akun admin."
            >
              <TextInput
                value={form.username}
                onChangeText={(value) => updateField('username', value)}
                placeholder="Masukkan username"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
              />
            </FormField>
          )}

          <FormField label="Kata Sandi" hint="Minimal 8 karakter.">
            <TextInput
              value={form.password}
              onChangeText={(value) => updateField('password', value)}
              placeholder="Buat kata sandi"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
          </FormField>

          <View className="flex-row gap-2 mt-1">
            <TouchableOpacity
              onPress={closeForm}
              disabled={saving}
              className="flex-1 bg-slate-100 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-slate-700">Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={saving}
              className="flex-1 bg-indigo-600 rounded-[10px] py-2.5 items-center flex-row justify-center gap-2"
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="person-add" size={18} color="#FFFFFF" />
              )}
              <Text className="text-xs font-bold text-white">
                {saving ? 'Membuat...' : 'Simpan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          onPress={openCreate}
          disabled={saving}
          className="mt-3 bg-indigo-600 rounded-xl py-3 items-center flex-row justify-center gap-2"
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text className="text-sm font-bold text-white">Tambah Akun</Text>
        </TouchableOpacity>
      )}

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Cari username, NIM, nama, role, atau status"
        placeholderTextColor="#94A3B8"
        autoCapitalize="none"
        autoCorrect={false}
        className="bg-white border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm text-slate-900 mt-3"
      />

      {pendingDeactivate ? (
        <View className="bg-rose-50 border border-rose-300 rounded-xl p-3 mt-3">
          <Text className="text-xs font-bold text-rose-900">
            Nonaktifkan akun {pendingDeactivate.username}?
          </Text>
          <Text className="text-[11px] text-rose-800 mt-1">
            Akun tidak dihapus permanen; hanya dinonaktifkan. Data mahasiswa
            tetap tersimpan.
          </Text>
          <View className="flex-row gap-2 mt-3">
            <TouchableOpacity
              onPress={() => setPendingDeactivate(null)}
              disabled={deactivating}
              className="flex-1 bg-white rounded-[10px] py-2.5 items-center border border-rose-300"
            >
              <Text className="text-xs font-bold text-rose-800">Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleConfirmDeactivate}
              disabled={deactivating}
              className="flex-1 bg-rose-800 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-white">
                {deactivating ? 'Memproses...' : 'Nonaktifkan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {loading ? (
        <View className="py-10 items-center">
          <ActivityIndicator color="#4F46E5" />
          <Text className="text-xs text-slate-500 mt-2">Memuat akun...</Text>
        </View>
      ) : error ? null : users.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200 mt-3">
          <Ionicons name="person-add-outline" size={24} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2">Belum ada akun</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200 mt-3">
          <Ionicons name="search-outline" size={24} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2">Akun tidak ditemukan</Text>
        </View>
      ) : (
        <>
          <Text className="text-xs text-slate-500 mt-3 mb-2">
            {filtered.length} akun
          </Text>

          {filtered.map((account, index) => {
            const busy =
              updatingId === account.id || deactivating === account.id;

            return (
              <View
                key={account.id ?? `${account.username}-${index}`}
                className="bg-white rounded-[14px] p-3.5 mb-2.5 border border-slate-200"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-1 min-w-0">
                    <Text
                      numberOfLines={1}
                      className="text-lg font-bold text-slate-900"
                      ellipsizeMode="tail"
                    >
                      {account.username || '-'}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5 shrink-0">
                    <Text
                      className={`text-[11px] font-bold px-2 py-1 rounded-lg ${
                        ROLE_STYLES[account.role] ||
                        'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ROLE_LABELS[account.role] || 'Akun'}
                    </Text>
                    <View
                      className={`flex-row items-center gap-1 px-2 py-1 rounded-lg ${
                        account.isActive
                          ? 'bg-emerald-50'
                          : 'bg-slate-100'
                      }`}
                    >
                      <View
                        className={`w-1.5 h-1.5 rounded-full ${
                          account.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      <Text
                        className={`text-[10px] font-bold ${
                          account.isActive
                            ? 'text-emerald-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {account.isActive ? 'Aktif' : 'Nonaktif'}
                      </Text>
                    </View>
                  </View>
                </View>

                <View className="mt-2 gap-1">
                  {account.role === 'admin' ? (
                    <Text className="text-[11px] text-slate-500">
                      Akun admin • tidak terhubung ke data mahasiswa.
                    </Text>
                  ) : (
                    <>
                      <Text className="text-[11px] text-slate-600">
                        NIM: {account.nim || '-'}
                      </Text>
                      <Text className="text-[11px] text-slate-600">
                        Nama: {account.name || '-'}
                      </Text>
                      <Text className="text-[11px] text-slate-600">
                        {account.major
                          ? `${account.major} • Semester ${
                              String(account.semester || '')
                                .replace(/^semester\s+/i, '')
                                || '-'
                            }`
                          : 'Program studi: -'}
                      </Text>
                      <Text className="text-[11px] text-slate-600">
                        Person ID:{' '}
                        {account.personId !== '' && account.personId != null
                          ? account.personId
                          : '-'}
                      </Text>
                    </>
                  )}
                </View>

                <View className="flex-row items-center gap-2 mt-2">
                  <TouchableOpacity
                    onPress={() => openEdit(account)}
                    disabled={busy}
                    className="flex-1 flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg bg-indigo-50 border border-indigo-200"
                  >
                    <Ionicons name="pencil" size={14} color="#4F46E5" />
                    <Text className="text-[11px] font-bold text-indigo-700">
                      Edit
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() =>
                      account.isActive
                        ? setPendingDeactivate(account)
                        : handleToggleStatus(account, true)
                    }
                    disabled={busy}
                    className={`shrink-0 flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg border ${
                      account.isActive
                        ? 'bg-rose-50 border-rose-200'
                        : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <Ionicons
                      name={account.isActive ? 'ban-outline' : 'checkmark-outline'}
                      size={14}
                      color={account.isActive ? '#9F1239' : '#047857'}
                    />
                    <Text
                      className={`text-[11px] font-bold ${
                        account.isActive
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {account.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </>
      )}

      </ScrollView>
  );
}