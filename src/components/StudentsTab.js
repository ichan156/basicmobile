import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from './ScreenHeader';
import {
  createAdminStudent,
  updateAdminStudent,
  deleteAdminStudentPermanent,
} from '../services/api';

const EMPTY_FORM = { nim: '', name: '', major: '', semester: '', active: true };

function FormField({ label, children }) {
  return (
    <View className="gap-1">
      <Text className="text-[11px] font-semibold text-slate-500">{label}</Text>
      {children}
    </View>
  );
}

export default function StudentsTab({
  students = [],
  loading = false,
  error = '',
  token,
  onRetry,
  onBack,
}) {
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [permanentDeleting, setPermanentDeleting] = useState(false);
  const [pendingPermanentDelete, setPendingPermanentDelete] = useState(null);
  const [actionError, setActionError] = useState('');

  const busy = saving || permanentDeleting;

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return students;

    return students.filter((student) =>
      [student.nim, student.name, student.major, student.semester].some((value) =>
        String(value ?? '').toLowerCase().includes(search)
      )
    );
  }, [query, students]);

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setActionError('');
    setFormOpen(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      nim: student.nim || '',
      name: student.name || '',
      major: student.major || '',
      semester: student.semester || '',
      active: student.active !== false,
    });
    setActionError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setActionError('');
  };

  const validateForm = () => {
    if (!form.nim.trim()) return 'NIM wajib diisi.';
    if (!form.name.trim()) return 'Nama wajib diisi.';

    const duplicate = students.some(
      (student) =>
        student.id !== editing?.id &&
        student.nim &&
        student.nim.trim().toLowerCase() === form.nim.trim().toLowerCase()
    );

    if (duplicate) return 'NIM sudah digunakan.';
    return '';
  };

  const handleSave = async () => {
    if (saving) return;

    const validation = validateForm();
    if (validation) {
      setActionError(validation);
      return;
    }

    setSaving(true);
    setActionError('');

    try {
      const payload = {
        nim: form.nim.trim(),
        name: form.name.trim(),
        major: form.major.trim(),
        semester: form.semester.trim(),
        active: form.active,
      };

      if (editing) {
        await updateAdminStudent(token, editing.id, payload);
      } else {
        await createAdminStudent(token, payload);
      }

      setFormOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      if (onRetry) await onRetry();
    } catch (err) {
      setActionError(err.message || 'Gagal menyimpan data mahasiswa.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePermanent = async () => {
    if (!pendingPermanentDelete || permanentDeleting) return;

    setPermanentDeleting(true);
    setActionError('');

    try {
      await deleteAdminStudentPermanent(token, pendingPermanentDelete.id);
      setPendingPermanentDelete(null);
      if (onRetry) await onRetry();
    } catch (err) {
      setActionError(err.message || 'Gagal menghapus permanen data mahasiswa.');
    } finally {
      setPermanentDeleting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96 }}>
      <ScreenHeader
        title="Data Mahasiswa"
        subtitle="Daftar mahasiswa terdaftar"
        onBack={onBack}
        action={
          <TouchableOpacity
            onPress={onRetry}
            disabled={loading || !onRetry}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center"
            accessibilityLabel="Refresh data mahasiswa"
          >
            <Ionicons
              name={loading ? 'refresh' : 'refresh-outline'}
              size={18}
              color={loading ? '#94A3B8' : '#4F46E5'}
            />
          </TouchableOpacity>
        }
      />

      {formOpen ? (
        <View className="bg-white rounded-[14px] p-4 border border-slate-200 mt-3 gap-3">
          <Text className="text-base font-bold text-slate-900">
            {editing ? 'Ubah Mahasiswa' : 'Tambah Mahasiswa'}
          </Text>

          <FormField label="NIM">
            <TextInput
              value={form.nim}
              onChangeText={(value) => updateField('nim', value)}
              placeholder="Masukkan NIM"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
          </FormField>

          <FormField label="Nama lengkap">
            <TextInput
              value={form.name}
              onChangeText={(value) => updateField('name', value)}
              placeholder="Nama lengkap"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
          </FormField>

          <FormField label="Program studi">
            <TextInput
              value={form.major}
              onChangeText={(value) => updateField('major', value)}
              placeholder="Program studi"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
          </FormField>

          <FormField label="Semester">
            <TextInput
              value={form.semester}
              onChangeText={(value) => updateField('semester', value)}
              placeholder="Contoh: 4"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
          </FormField>

          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-[11px] font-semibold text-slate-500">Status</Text>
            <TouchableOpacity
              onPress={() => updateField('active', !form.active)}
              className={`px-3 py-1.5 rounded-lg ${
                form.active ? 'bg-green-100' : 'bg-slate-100'
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  form.active ? 'text-green-700' : 'text-slate-600'
                }`}
              >
                {form.active ? 'Aktif' : 'Nonaktif'}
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
              onPress={closeForm}
              disabled={busy}
              className="flex-1 bg-slate-100 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-slate-700">Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              disabled={busy}
              className="flex-1 bg-indigo-600 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-white">
                {saving ? 'Menyimpan...' : 'Simpan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          onPress={openCreate}
          disabled={busy}
          className="mt-3 bg-indigo-600 rounded-xl py-3 items-center flex-row justify-center gap-2"
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text className="text-sm font-bold text-white">Tambah Mahasiswa</Text>
        </TouchableOpacity>
      )}

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Cari NIM, nama, atau prodi"
        placeholderTextColor="#94A3B8"
        className="bg-white border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm text-slate-900 mt-3"
      />

      {actionError && !formOpen ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-3">
          <Text className="text-xs text-rose-700">{actionError}</Text>
          <TouchableOpacity onPress={() => setActionError('')} className="mt-2 self-start">
            <Text className="text-xs font-bold text-rose-700">Tutup</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {pendingPermanentDelete ? (
        <View className="bg-rose-100 border border-rose-300 rounded-xl p-3 mt-3">
          <Text className="text-xs font-bold text-rose-900">
            Hapus permanen {pendingPermanentDelete.name}?
          </Text>
          <Text className="text-[11px] text-rose-800 mt-1">
            Tindakan ini tidak dapat dibatalkan dan akan menghapus data mahasiswa
            secara permanen.
          </Text>
          <View className="flex-row gap-2 mt-3">
            <TouchableOpacity
              onPress={() => setPendingPermanentDelete(null)}
              disabled={permanentDeleting}
              className="flex-1 bg-white rounded-[10px] py-2.5 items-center border border-rose-300"
            >
              <Text className="text-xs font-bold text-rose-800">Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDeletePermanent}
              disabled={permanentDeleting}
              className="flex-1 bg-rose-800 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-white">
                {permanentDeleting ? 'Menghapus...' : 'Hapus permanen'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {error ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-3">
          <Text className="text-xs text-rose-700">{error}</Text>
          <TouchableOpacity onPress={onRetry} className="mt-2 self-start">
            <Text className="text-xs font-bold text-rose-700">Coba lagi</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View className="py-10 items-center">
          <ActivityIndicator color="#4F46E5" />
          <Text className="text-xs text-slate-500 mt-2">Memuat data mahasiswa...</Text>
        </View>
      ) : error ? null : students.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200 mt-3">
          <Ionicons name="people-outline" size={24} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2">Belum ada data mahasiswa</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200 mt-3">
          <Ionicons name="search-outline" size={24} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2">Mahasiswa tidak ditemukan</Text>
        </View>
      ) : (
        <>
          <Text className="text-xs text-slate-500 mt-3 mb-2">{filtered.length} mahasiswa</Text>
          {filtered.map((student) => (
            <View
              key={student.id}
              className="bg-white rounded-[14px] p-3.5 mb-2.5 border border-slate-200"
            >
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-base font-bold text-slate-900" numberOfLines={1}>
                  {student.name || 'Mahasiswa'}
                </Text>
                <Text
                  className={`text-[11px] font-bold px-2 py-1 rounded-lg ${
                    student.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {student.active ? 'Aktif' : 'Nonaktif'}
                </Text>
              </View>
              <Text className="text-xs text-slate-500 mt-1">
                NIM {student.nim || '-'} • {student.major || 'Tidak ada jurusan'} •{' '}
                {student.semester || '-'}
              </Text>
              <View className="flex-row items-center gap-2 mt-2">
                <TouchableOpacity
                  onPress={() => openEdit(student)}
                  disabled={busy}
                  className="flex-1 flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg bg-indigo-50"
                >
                  <Ionicons name="pencil" size={14} color="#4F46E5" />
                  <Text className="text-[11px] font-bold text-indigo-700">Ubah</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setPendingPermanentDelete(student)}
                  disabled={busy}
                  className="shrink-0 flex-row items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-rose-100 border border-rose-200"
                >
                  <Ionicons name="trash" size={14} color="#9F1239" />
                  <Text className="text-[10px] font-bold text-rose-900">
                    Hapus permanen
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}