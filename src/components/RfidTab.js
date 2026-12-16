import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Modal,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from './ScreenHeader';
import {
  createAdminRfidCard,
  updateAdminRfidCard,
  deleteAdminRfidCardPermanent,
} from '../services/api';

const EMPTY_FORM = { uid: '', studentId: '', cardName: '', active: true };
const UID_PATTERN = /^[A-F0-9]{1,32}$/;

function FormField({ label, children }) {
  return (
    <View className="gap-1">
      <Text className="text-[11px] font-semibold text-slate-500">{label}</Text>
      {children}
    </View>
  );
}

function findStudent(card, students) {
  if (card.studentNim) {
    return students.find((student) => student.nim === card.studentNim);
  }

  return students.find((student) => String(student.id) === String(card.userId));
}

function studentLabel(card, students) {
  const student = findStudent(card, students);
  return student ? `${student.name} (${student.nim})` : 'Belum terpasang';
}

export default function RfidTab({
  cards = [],
  loading = false,
  error = '',
  source = 'dummy',
  students = [],
  token,
  onBack,
  onRetry,
  onRefresh,
}) {
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permanentDeleting, setPermanentDeleting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [actionError, setActionError] = useState('');

  const busy = saving || permanentDeleting;
  const canMutate = source === 'api' && Boolean(token) && !loading;
  const canRefresh = Boolean(onRefresh || onRetry) && !loading && !busy;

  const handleRefresh = () => {
    if (!canRefresh) return;
    if (onRefresh) onRefresh();
    else if (onRetry) onRetry();
  };

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return cards;

    return cards.filter((card) =>
      [
        card.uid,
        card.studentNim,
        studentLabel(card, students),
        card.status,
        card.lastScan,
      ].some((value) => String(value ?? '').toLowerCase().includes(search))
    );
  }, [query, cards, students]);

  const selectedStudent = students.find(
    (student) => String(student.id) === form.studentId
  );

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setActionError('');
    setPickerOpen(false);
    setFormOpen(true);
  };

  const openEdit = (card) => {
    const student = findStudent(card, students);

    setEditing(card);
    setForm({
      uid: card.uid || '',
      studentId: student
        ? String(student.id)
        : card.userId
          ? String(card.userId)
          : '',
      cardName: card.cardName || '',
      active: card.status !== 'Nonaktif',
    });
    setActionError('');
    setPickerOpen(false);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setActionError('');
    setPickerOpen(false);
  };

  const validateForm = () => {
    const uid = form.uid.trim().toUpperCase();

    if (!UID_PATTERN.test(uid)) {
      return 'UID harus 1-32 karakter dan hanya huruf A-F serta angka 0-9.';
    }
    if (!form.cardName.trim()) return 'Nama kartu wajib diisi.';
    if (!form.studentId) return 'Pilih mahasiswa terlebih dahulu.';

    const duplicate = cards.some(
      (card) =>
        card.id !== editing?.id &&
        card.uid &&
        card.uid.trim().toUpperCase() === uid
    );

    if (duplicate) return 'UID kartu sudah digunakan.';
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
      const uid = form.uid.trim().toUpperCase();
      const personId = /^\d+$/.test(form.studentId)
        ? Number(form.studentId)
        : form.studentId;
      const payload = {
        uid,
        person_id: personId,
        card_name: form.cardName.trim(),
      };

      if (editing) payload.is_active = form.active;

      if (editing) {
        await updateAdminRfidCard(token, editing.id, payload);
      } else {
        await createAdminRfidCard(token, payload);
      }

      setFormOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      setPickerOpen(false);

      if (onRefresh) await onRefresh();
    } catch (err) {
      setActionError(err.message || 'Gagal menyimpan kartu RFID.');
    } finally {
      setSaving(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!pendingDelete || permanentDeleting) return;

    setPermanentDeleting(true);
    setActionError('');

    try {
      await deleteAdminRfidCardPermanent(token, pendingDelete.id);
      setPendingDelete(null);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setActionError(err.message || 'Gagal menghapus permanen kartu RFID.');
    } finally {
      setPermanentDeleting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96 }}>
      <ScreenHeader
        title="Kartu RFID"
        subtitle="Kartu dan pemetaan mahasiswa"
        onBack={onBack}
        action={
          <TouchableOpacity
            onPress={handleRefresh}
            disabled={!canRefresh}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center"
            accessibilityLabel="Refresh data Kartu RFID"
          >
            <Ionicons
              name={loading ? 'refresh' : 'refresh-outline'}
              size={18}
              color={canRefresh ? '#4F46E5' : '#94A3B8'}
            />
          </TouchableOpacity>
        }
      />

      {source === 'dummy' ? (
        <View className="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">
          <Text className="text-[11px] text-amber-900">
            Data Kartu RFID masih contoh karena permintaan API belum berhasil. Tambah/edit/hapus
            hanya tersedia saat API berhasil.
          </Text>
        </View>
      ) : null}

      {error ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-3">
          <Text className="text-xs text-rose-700">{error}</Text>
          {onRetry ? (
            <TouchableOpacity onPress={onRetry} className="mt-2 self-start">
              <Text className="text-xs font-bold text-rose-700">Coba lagi</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {actionError ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-3">
          <Text className="text-xs text-rose-700">{actionError}</Text>
          <TouchableOpacity onPress={() => setActionError('')} className="mt-2 self-start">
            <Text className="text-xs font-bold text-rose-700">Tutup</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {formOpen ? (
        <View className="bg-white rounded-[14px] p-4 border border-slate-200 mt-3 gap-3">
          <Text className="text-base font-bold text-slate-900">
            {editing ? 'Ubah Kartu RFID' : 'Tambah Kartu RFID'}
          </Text>

          <FormField label="UID Kartu">
            <TextInput
              value={form.uid}
              onChangeText={(value) => updateField('uid', value)}
              placeholder="Contoh: A1B2C003"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              autoCorrect={false}
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
            <Text className="text-[10px] text-slate-400 mt-1">
              Hanya huruf A-F dan angka 0-9, maksimal 32 karakter, tanpa tanda hubung.
            </Text>
          </FormField>

          <FormField label="Nama Kartu">
            <TextInput
              value={form.cardName}
              onChangeText={(value) => updateField('cardName', value)}
              placeholder="Contoh: Kartu Tes"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
            />
          </FormField>

          <FormField label="Mahasiswa">
            <TouchableOpacity
              onPress={() => setPickerOpen(true)}
              className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-3 flex-row items-center justify-between gap-2"
            >
              <Text
                className={
                  selectedStudent
                    ? 'text-sm text-slate-900 flex-1'
                    : 'text-sm text-slate-400 flex-1'
                }
                numberOfLines={1}
              >
                {selectedStudent
                  ? `${selectedStudent.name} (${selectedStudent.nim})`
                  : 'Pilih mahasiswa'}
              </Text>
              <Ionicons name="chevron-down" size={16} color="#64748B" />
            </TouchableOpacity>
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

          <View className="flex-row gap-2 mt-1">
            <TouchableOpacity
              onPress={closeForm}
              disabled={saving}
              className="flex-1 bg-slate-100 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-slate-700">Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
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
          disabled={!canMutate}
          className={`mt-3 rounded-xl py-3 items-center flex-row justify-center gap-2 ${
            canMutate ? 'bg-indigo-600' : 'bg-slate-200'
          }`}
        >
          <Ionicons name="add" size={18} color={canMutate ? '#FFFFFF' : '#64748B'} />
          <Text
            className={`text-sm font-bold ${
              canMutate ? 'text-white' : 'text-slate-600'
            }`}
          >
            {canMutate ? 'Tambah Kartu RFID' : 'API belum tersedia'}
          </Text>
        </TouchableOpacity>
      )}

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Cari UID, NIM, atau nama"
        placeholderTextColor="#94A3B8"
        className="bg-white border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm text-slate-900 mt-3"
      />

      <Text className="text-xs text-slate-500 mt-3 mb-2">
        {loading ? 'Memuat...' : `${filtered.length} kartu`}
      </Text>

      {pendingDelete ? (
        <View className="bg-rose-100 border border-rose-300 rounded-xl p-3 mt-3">
          <Text className="text-xs font-bold text-rose-900">
            Hapus permanen {pendingDelete.uid}?
          </Text>
          <Text className="text-[11px] text-rose-800 mt-1">
            Tindakan ini tidak dapat dibatalkan dan akan menghapus kartu RFID
            secara permanen.
          </Text>
          <View className="flex-row gap-2 mt-3">
            <TouchableOpacity
              onPress={() => setPendingDelete(null)}
              disabled={permanentDeleting}
              className="flex-1 bg-white rounded-[10px] py-2.5 items-center border border-rose-300"
            >
              <Text className="text-xs font-bold text-rose-800">Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handlePermanentDelete}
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

      {loading ? (
        <View className="py-10 items-center">
          <ActivityIndicator color="#4F46E5" />
          <Text className="text-xs text-slate-500 mt-2">Memuat data Kartu RFID...</Text>
        </View>
      ) : cards.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200">
          <Ionicons name="card-outline" size={24} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2">
            {query ? 'Kartu tidak ditemukan' : 'Belum ada kartu RFID'}
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200">
          <Ionicons name="search-outline" size={24} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2">Kartu tidak ditemukan</Text>
        </View>
      ) : (
        filtered.map((card) => (
          <View
            key={card.id}
            className="bg-white rounded-[14px] p-3.5 mb-2.5 border border-slate-200"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-sm font-bold text-slate-900 font-mono" numberOfLines={1}>
                {card.uid || '-'}
              </Text>
              <Text
                className={`text-[11px] font-bold px-2 py-1 rounded-lg ${
                  card.status === 'Aktif' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {card.status}
              </Text>
            </View>
            <Text className="text-xs text-slate-600 mt-1.5">
              {studentLabel(card, students)}
            </Text>
            {card.cardName ? (
              <Text className="text-[11px] text-slate-500 mt-0.5">
                Nama kartu: {card.cardName}
              </Text>
            ) : null}
            <Text className="text-[11px] text-slate-500 mt-0.5">
              Scan terakhir: {card.lastScan}
            </Text>
            <View className="flex-row items-center gap-2 mt-2">
              <TouchableOpacity
                onPress={() => openEdit(card)}
                disabled={!canMutate || busy}
                className="flex-1 flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg bg-indigo-50"
              >
                <Ionicons name="pencil" size={14} color="#4F46E5" />
                <Text className="text-[11px] font-bold text-indigo-700">Ubah</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setPendingDelete(card)}
                disabled={!canMutate || busy}
                className="shrink-0 flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg bg-rose-100 border border-rose-200"
              >
                <Ionicons name="trash" size={14} color="#9F1239" />
                <Text className="text-[11px] font-bold text-rose-900">
                  Hapus permanen
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View className="flex-1 bg-black/40 items-center justify-center p-4">
          <View className="bg-white w-full rounded-xl p-4 max-h-[80%]">
            <Text className="text-base font-bold text-slate-900">Pilih Mahasiswa</Text>
            <ScrollView className="mt-2 max-h-72">
              {students.length === 0 ? (
                <Text className="text-sm text-slate-500 py-4">Belum ada mahasiswa</Text>
              ) : (
                students.map((student) => (
                  <TouchableOpacity
                    key={student.id}
                    onPress={() => {
                      updateField('studentId', String(student.id));
                      setPickerOpen(false);
                    }}
                    className="py-3 border-b border-slate-100 flex-row items-center justify-between gap-2"
                  >
                    <Text className="text-sm text-slate-900 flex-1" numberOfLines={1}>
                      {student.name} ({student.nim})
                    </Text>
                    {String(student.id) === form.studentId ? (
                      <Ionicons name="checkmark" size={16} color="#4F46E5" />
                    ) : null}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setPickerOpen(false)}
              className="mt-3 bg-slate-100 rounded-[10px] py-2.5 items-center"
            >
              <Text className="text-xs font-bold text-slate-700">Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}