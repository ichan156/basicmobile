import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StudentsTab from './StudentsTab';
import RfidTab from './RfidTab';
import AccountsTab from './AccountsTab';
import DevicesTab from './DevicesTab';
import { RFID_CARDS } from '../constants/adminData';
import { getAdminStudents, getAdminRfidCards, getAdminUsers, getDevices } from '../services/api';
import { normalizeStudentsResponse } from '../utils/students';
import { normalizeRfidCardsResponse } from '../utils/rfid';
import { normalizeAccount } from '../utils/accounts';

export default function DataTab({ token }) {
  const [view, setView] = useState('menu');
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState('');
  const [rfidCards, setRfidCards] = useState(RFID_CARDS);
  const [rfidLoading, setRfidLoading] = useState(false);
  const [rfidError, setRfidError] = useState('');
  const [rfidSource, setRfidSource] = useState('dummy');
  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState('');
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(true);
  const [devicesError, setDevicesError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadStudents = useCallback(async () => {
    setStudentsLoading(true);
    setStudentsError('');

    try {
      if (!token) {
        throw new Error('Silakan login untuk melihat data mahasiswa.');
      }

      const data = await getAdminStudents(token);
      setStudents(normalizeStudentsResponse(data));
    } catch (err) {
      setStudents([]);
      setStudentsError(err.message || 'Gagal memuat data mahasiswa.');
    } finally {
      setStudentsLoading(false);
    }
  }, [token]);

  const loadRfidCards = useCallback(async () => {
    setRfidLoading(true);
    setRfidError('');

    try {
      if (!token) {
        throw new Error('Silakan login untuk melihat kartu RFID.');
      }

      const data = await getAdminRfidCards(token);
      setRfidCards(normalizeRfidCardsResponse(data));
      setRfidSource('api');
    } catch (err) {
      setRfidError(err.message || 'Gagal memuat data Kartu RFID.');
    } finally {
      setRfidLoading(false);
    }
  }, [token]);

  const loadAccounts = useCallback(async () => {
    setAccountsLoading(true);
    setAccountsError('');

    try {
      if (!token) {
        throw new Error('Silakan login untuk melihat akun.');
      }

      const data = await getAdminUsers(token);
      setAccounts(data.map(normalizeAccount));
    } catch (err) {
      setAccounts([]);
      setAccountsError(err.message || 'Gagal memuat daftar akun.');
    } finally {
      setAccountsLoading(false);
    }
  }, [token]);

  const loadDevices = useCallback(async () => {
    setDevicesLoading(true);
    setDevicesError('');

    try {
      if (!token) {
        throw new Error('Silakan login untuk melihat data perangkat.');
      }

      const data = await getDevices(token);
      setDevices(data);
    } catch (err) {
      setDevices([]);
      setDevicesError(err.message || 'Gagal memuat data perangkat.');
    } finally {
      setDevicesLoading(false);
    }
  }, [token]);

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        loadStudents(),
        loadRfidCards(),
        loadAccounts(),
        loadDevices(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [loadStudents, loadRfidCards, loadAccounts, loadDevices, refreshing]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStudents();
      loadRfidCards();
      loadAccounts();
      loadDevices();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStudents, loadRfidCards, loadAccounts, loadDevices]);

  const MENU = [
    {
      key: 'students',
      title: 'Data Mahasiswa',
      desc: 'Mahasiswa terdaftar',
      icon: 'persons-outline',
      count: studentsLoading ? 'Memuat...' : `${students.length} data`,
    },
    {
      key: 'accounts',
      title: 'Akun',
      desc: 'Lihat dan buat akun',
      icon: 'person-add-outline',
      count: accountsLoading ? 'Memuat...' : `${accounts.length} akun`,
    },
    {
      key: 'rfid',
      title: 'Kartu RFID',
      desc: 'Kartu dan pemetaan mahasiswa',
      icon: 'card-outline',
      count: rfidLoading ? 'Memuat...' : `${rfidCards.length} kartu`,
    },
    {
      key: 'devices',
      title: 'Data Perangkat',
      desc: 'Perangkat IoT/scanner',
      icon: 'hardware-chip-outline',
      count: devicesLoading ? 'Memuat...' : `${devices.length} perangkat`,
    },
  ];

  if (view === 'students') {
    return (
      <StudentsTab
        students={students}
        loading={studentsLoading}
        error={studentsError}
        token={token}
        onRetry={loadStudents}
        onBack={() => setView('menu')}
      />
    );
  }

  if (view === 'rfid') {
    return (
      <RfidTab
        cards={rfidCards}
        loading={rfidLoading}
        error={rfidError}
        source={rfidSource}
        students={students}
        token={token}
        onRefresh={loadRfidCards}
        onBack={() => setView('menu')}
        onRetry={loadRfidCards}
      />
    );
  }

  if (view === 'accounts') {
    return (
      <AccountsTab
        token={token}
        accounts={accounts}
        loading={accountsLoading}
        error={accountsError}
        onRetry={loadAccounts}
        onAccountsChange={setAccounts}
        onBack={() => setView('menu')}
      />
    );
  }

  if (view === 'devices') {
    return (
      <DevicesTab
        token={token}
        devices={devices}
        loading={devicesLoading}
        error={devicesError}
        onRetry={loadDevices}
        onDevicesChange={setDevices}
        onBack={() => setView('menu')}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96 }}>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="text-xl font-bold text-slate-900">Data</Text>
          <Text className="text-xs text-slate-500 mt-1">
            Manajemen data mahasiswa, akun, kartu RFID, dan perangkat
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleRefresh}
          disabled={refreshing}
          className="flex-row items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2"
        >
          <Ionicons
            name={refreshing ? 'refresh' : 'refresh-outline'}
            size={16}
            color={refreshing ? '#94A3B8' : '#4F46E5'}
          />
          <Text className="text-xs font-bold text-slate-600">
            {refreshing ? 'Memuat...' : 'Refresh'}
          </Text>
        </TouchableOpacity>
      </View>

      {studentsError ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-4">
          <Text className="text-[11px] text-rose-800">{studentsError}</Text>
          <TouchableOpacity onPress={loadStudents} className="mt-2 self-start">
            <Text className="text-[11px] font-bold text-rose-800">Coba lagi</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View className="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-4">
        <Text className="text-[11px] text-amber-800">
        Data mahasiswa dan perangkat diambil dari API.{' '}
        {rfidSource === 'api'
          ? 'Data Kartu RFID diambil dari API.'
          : 'Data Kartu RFID masih contoh karena permintaan API belum berhasil.'}
      </Text>
      </View>

      <View className="gap-3 mt-4">
        {MENU.map((item) => (
          <TouchableOpacity
            key={item.key}
            onPress={() => setView(item.key)}
            className="bg-white rounded-[14px] p-4 border border-slate-200 flex-row items-center gap-3"
          >
            <View className="w-10 h-10 rounded-xl bg-indigo-50 items-center justify-center">
              <Ionicons name={item.icon} size={20} color="#4F46E5" />
            </View>

            <View className="flex-1">
              <Text className="text-base font-bold text-slate-900">{item.title}</Text>
              <Text className="text-xs text-slate-500 mt-0.5">{item.desc}</Text>
            </View>

            <Text className="text-[11px] font-semibold text-slate-400">{item.count}</Text>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}