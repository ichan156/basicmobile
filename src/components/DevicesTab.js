import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from './ScreenHeader';
import {
  createAdminDevice,
  deactivateAdminDevice,
  updateAdminDevice,
} from '../services/api';

const EMPTY_FORM = {
  device_code: '',
  device_name: '',
  location: '',
  device_type: 'scanner',
  is_active: true,
};

const DEVICE_TYPES = [
  { value: 'scanner', label: 'Scanner' },
  { value: 'iot', label: 'IoT' },
  { value: 'other', label: 'Lainnya' },
];

function deviceTypeLabel(value) {
  const found = DEVICE_TYPES.find((item) => item.value === value);
  return found ? found.label : value || '-';
}

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isDeviceOnline(device) {
  if (device.online_status) return device.online_status === 'online';
  if (!device.last_seen_at) return false;

  const seen = new Date(device.last_seen_at).getTime();
  if (Number.isNaN(seen)) return false;

  return Date.now() - seen <= 5 * 60 * 1000;
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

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

function DeviceTypeField({ value, onChange }) {
  return (
    <View className="flex-row gap-2">
      {DEVICE_TYPES.map((item) => {
        const active = value === item.value;
        return (
          <TouchableOpacity
            key={item.value}
            onPress={() => onChange(item.value)}
            className={`flex-1 items-center px-3 py-2.5 rounded-lg border ${
              active
                ? 'bg-indigo-50 border-indigo-300'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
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
  );
}

export default function DevicesTab({
  token,
  onBack,
  devices = [],
  loading = false,
  error = '',
  onRetry,
  onDevicesChange,
}) {
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return devices;

    return devices.filter((device) =>
      [
        device.device_name,
        device.device_code,
        device.location,
        device.is_active ? 'aktif' : 'nonaktif',
      ].some((value) => String(value ?? '').toLowerCase().includes(search))
    );
  }, [query, devices]);

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEditingDevice(null);
    setForm(EMPTY_FORM);
    setActionError('');
    setSuccess('');
    setFormOpen(true);
  };

  const openEdit = (device) => {
    setEditingDevice(device);
    setForm({
      device_code: device.device_code || '',
      device_name: device.device_name || '',
      location: device.location || '',
      device_type: device.device_type || 'scanner',
      is_active: device.is_active !== false,
    });
    setFormOpen(false);
    setActionError('');
    setSuccess('');
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingDevice(null);
    setForm(EMPTY_FORM);
    setActionError('');
    setSuccess('');
  };

  const validateForm = () => {
    if (!form.device_code.trim()) return 'Device code wajib diisi.';
    if (!form.device_name.trim()) return 'Nama device wajib diisi.';

    if (!editingDevice) {
      const duplicate = devices.some(
        (device) =>
          device.device_code &&
          String(device.device_code).toLowerCase() ===
            form.device_code.trim().toLowerCase()
      );
      if (duplicate) return 'Device code sudah digunakan.';
    }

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
      const payload = {
        device_name: form.device_name.trim(),
        location: form.location.trim() || null,
        device_type: form.device_type,
        is_active: form.is_active,
      };

      if (editingDevice) {
        const response = await updateAdminDevice(
          token,
          editingDevice.id,
          payload
        );
        const saved = response?.data ?? response;

        if (saved?.id) {
          onDevicesChange?.(
            devices.map((device) =>
              device.id === editingDevice.id ? saved : device
            )
          );
        } else {
          await onRetry?.();
        }

        setSuccess(`Device ${payload.device_name} diperbarui.`);
      } else {
        const response = await createAdminDevice(token, {
          device_code: form.device_code.trim(),
          device_name: form.device_name.trim(),
          location: form.location.trim() || null,
          device_type: form.device_type,
          is_active: form.is_active,
        });
        const saved = response?.data ?? response;

        if (saved?.id) {
          onDevicesChange?.([...devices, saved]);
        } else {
          await onRetry?.();
        }

        setSuccess(`Device ${form.device_code.trim()} berhasil dibuat.`);
      }

      setFormOpen(false);
      setEditingDevice(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setActionError(err.message || 'Gagal menyimpan device.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (device) => {
    if (saving || busyId || !device.id) return;

    const nextStatus = device.is_active ? false : true;
    setBusyId(device.id);
    setActionError('');
    setSuccess('');

    try {
      const response = device.is_active
        ? await deactivateAdminDevice(token, device.id)
        : await updateAdminDevice(token, device.id, { is_active: nextStatus });
      const saved = response?.data ?? response;
      const updated = saved?.id ? saved : { ...device, is_active: nextStatus };

      onDevicesChange?.(
        devices.map((item) =>
          item.id === device.id ? updated : item
        )
      );
      setSuccess(
        `Device ${device.device_code} ${
          nextStatus ? 'diaktifkan' : 'dinonaktifkan'
        }.`
      );
    } catch (err) {
      setActionError(err.message || 'Gagal mengubah status device.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 96 }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Data Perangkat"
        subtitle="Perangkat IoT/scanner terdaftar"
        onBack={onBack}
        action={
          <TouchableOpacity
            onPress={onRetry}
            disabled={loading}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center"
          >
            <Ionicons
              name={loading ? 'refresh' : 'refresh-outline'}
              size={18}
              color={loading ? '#94A3B8' : '#4F46E5'}
            />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View className="py-10 items-center">
          <ActivityIndicator size="large" color="#4F46E5" />
        </View>
      ) : error ? (
        <View className="bg-rose-50 border border-rose-200 rounded-[14px] p-4">
          <Text className="text-sm font-bold text-rose-700">
            Gagal memuat perangkat
          </Text>
          <Text className="text-xs text-rose-600 mt-1">{error}</Text>
          <TouchableOpacity
            onPress={onRetry}
            className="mt-3 bg-rose-600 py-2.5 rounded-xl items-center"
          >
            <Text className="text-white text-sm font-bold">Coba lagi</Text>
          </TouchableOpacity>
        </View>
      ) : devices.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200 mt-3">
          <Ionicons name="hardware-chip-outline" size={24} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2">Belum ada perangkat</Text>
        </View>
      ) : (
        <>
          {editingDevice ? (
            <View className="bg-white rounded-[14px] p-4 border border-slate-200 mt-3 gap-3">
              <Text className="text-base font-bold text-slate-900">
                Ubah Perangkat
              </Text>

              <FormField
                label="Device Code"
                hint="Kode device tidak dapat diubah."
              >
                <TextInput
                  value={form.device_code}
                  editable={false}
                  className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
                />
              </FormField>

              <FormField label="Nama Device">
                <TextInput
                  value={form.device_name}
                  onChangeText={(value) => updateField('device_name', value)}
                  placeholder="Nama device"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
                />
              </FormField>

              <FormField label="Lokasi">
                <TextInput
                  value={form.location}
                  onChangeText={(value) => updateField('location', value)}
                  placeholder="Lokasi device"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
                />
              </FormField>

              <FormField label="Tipe Device">
                <DeviceTypeField
                  value={form.device_type}
                  onChange={(value) => updateField('device_type', value)}
                />
              </FormField>

              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[11px] font-semibold text-slate-500">
                  Status
                </Text>
                <TouchableOpacity
                  onPress={() => updateField('is_active', !form.is_active)}
                  className={`px-3 py-1.5 rounded-lg ${
                    form.is_active ? 'bg-green-100' : 'bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      form.is_active ? 'text-green-700' : 'text-slate-600'
                    }`}
                  >
                    {form.is_active ? 'Aktif' : 'Nonaktif'}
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
                  ) : null}
                  <Text className="text-xs font-bold text-white">
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : formOpen ? (
            <View className="bg-white rounded-[14px] p-4 border border-slate-200 mt-3 gap-3">
              <Text className="text-base font-bold text-slate-900">
                Tambah Perangkat
              </Text>

              <FormField
                label="Device Code"
                hint="Kode unik untuk device."
              >
                <TextInput
                  value={form.device_code}
                  onChangeText={(value) => updateField('device_code', value)}
                  placeholder="Contoh: SCAN-001"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
                />
              </FormField>

              <FormField label="Nama Device">
                <TextInput
                  value={form.device_name}
                  onChangeText={(value) => updateField('device_name', value)}
                  placeholder="Nama device"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
                />
              </FormField>

              <FormField label="Lokasi">
                <TextInput
                  value={form.location}
                  onChangeText={(value) => updateField('location', value)}
                  placeholder="Lokasi device"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2.5 text-sm text-slate-900"
                />
              </FormField>

              <FormField label="Tipe Device">
                <DeviceTypeField
                  value={form.device_type}
                  onChange={(value) => updateField('device_type', value)}
                />
              </FormField>

              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[11px] font-semibold text-slate-500">
                  Status
                </Text>
                <TouchableOpacity
                  onPress={() => updateField('is_active', !form.is_active)}
                  className={`px-3 py-1.5 rounded-lg ${
                    form.is_active ? 'bg-green-100' : 'bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      form.is_active ? 'text-green-700' : 'text-slate-600'
                    }`}
                  >
                    {form.is_active ? 'Aktif' : 'Nonaktif'}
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
                    <Ionicons name="add" size={18} color="#FFFFFF" />
                  )}
                  <Text className="text-xs font-bold text-white">
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              onPress={openCreate}
              className="mt-3 bg-indigo-600 rounded-xl py-3 items-center flex-row justify-center gap-2"
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text className="text-sm font-bold text-white">Tambah Perangkat</Text>
            </TouchableOpacity>
          )}

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari nama, device code, atau lokasi"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            autoCorrect={false}
            className="bg-white border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm text-slate-900 mt-3"
          />

          {actionError ? (
            <View className="bg-rose-50 border border-rose-200 rounded-[10px] p-3 mt-3">
              <Text className="text-xs text-rose-700">{actionError}</Text>
            </View>
          ) : null}

          {success ? (
            <View className="bg-green-50 border border-green-200 rounded-[10px] p-3 mt-3">
              <Text className="text-xs text-green-800">{success}</Text>
            </View>
          ) : null}

          {filtered.length === 0 ? (
            <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200 mt-3">
              <Ionicons name="search-outline" size={24} color="#94A3B8" />
              <Text className="text-sm text-slate-500 mt-2">
                Perangkat tidak ditemukan
              </Text>
            </View>
          ) : (
            <>
              <Text className="text-xs text-slate-500 mt-3 mb-2">
                {filtered.length} perangkat
              </Text>

              {filtered.map((device) => {
                const busy = saving || busyId === device.id;
                const online = isDeviceOnline(device);

                return (
                  <View
                    key={device.id}
                    className="bg-white rounded-[14px] p-3.5 mb-2.5 border border-slate-200"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        numberOfLines={1}
                        className="text-base font-bold text-slate-900 flex-1"
                        ellipsizeMode="tail"
                      >
                        {device.device_name || '-'}
                      </Text>
                      <View className="flex-row items-center gap-1.5 shrink-0">
                        <Text
                          className={`text-[11px] font-bold px-2 py-1 rounded-lg ${
                            device.is_active
                              ? 'bg-green-100 text-green-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {device.is_active ? 'Aktif' : 'Nonaktif'}
                        </Text>
                        <Text
                          className={`text-[11px] font-bold px-2 py-1 rounded-lg ${
                            online
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {online ? 'Online' : 'Offline'}
                        </Text>
                      </View>
                    </View>

                    <Text className="text-xs font-mono text-slate-500 mt-1">
                      {device.device_code || '-'}
                    </Text>
                    {device.location ? (
                      <Text className="text-xs text-slate-600 mt-1">
                        {device.location}
                      </Text>
                    ) : null}
                    <Text className="text-[11px] text-slate-500 mt-1">
                      Tipe: {deviceTypeLabel(device.device_type)}
                      {device.firmware_version
                        ? ` • Firmware: ${device.firmware_version}`
                        : ''}
                    </Text>
                    <Text className="text-[11px] text-slate-500">
                      Baterai:{' '}
                      {device.battery_level == null
                        ? '-'
                        : `${device.battery_level}%`}
                      {device.last_seen_at
                        ? ` • Terakhir: ${formatDateTime(device.last_seen_at)}`
                        : ''}
                    </Text>
                    {device.created_at ? (
                      <Text className="text-[11px] text-slate-400 mt-1">
                        Terdaftar: {formatDate(device.created_at)}
                      </Text>
                    ) : null}

                    <View className="flex-row items-center gap-2 mt-2">
                      <TouchableOpacity
                        onPress={() => openEdit(device)}
                        disabled={busy}
                        className="flex-1 flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg bg-indigo-50 border border-indigo-200"
                      >
                        <Ionicons name="pencil" size={14} color="#4F46E5" />
                        <Text className="text-[11px] font-bold text-indigo-700">
                          Edit
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleToggleStatus(device)}
                        disabled={busy}
                        className={`shrink-0 flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg border ${
                          device.is_active
                            ? 'bg-rose-50 border-rose-200'
                            : 'bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        <Ionicons
                          name={device.is_active ? 'ban-outline' : 'checkmark-outline'}
                          size={14}
                          color={device.is_active ? '#9F1239' : '#047857'}
                        />
                        <Text
                          className={`text-[11px] font-bold ${
                            device.is_active
                              ? 'text-rose-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {device.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}