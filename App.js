import './global.css';
import React, { useCallback, useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  Text,
} from 'react-native';
import LoginScreen from './src/components/LoginScreen';
import TopHeader from './src/components/TopHeader';
import HomeTab from './src/components/HomeTab';
import RecapTab from './src/components/RecapTab';
import AdminRecapTab from './src/components/AdminRecapTab';
import KtmTab from './src/components/KtmTab';
import BottomNav from './src/components/BottomNav';
import ProfileModal from './src/components/ProfileModal';
import DataTab from './src/components/DataTab';
import { getMe, login, ApiError } from './src/services/api';
import { tokenStorage } from './src/services/tokenStorage';
import { sessionStorage } from './src/services/sessionStorage';
import { normalizeProfile, isAdminRole } from './src/utils/profile';
import useStudentAttendance from './src/hooks/useStudentAttendance';

const EMPTY_PROFILE = {
  name: '',
  nim: '',
  major: '',
  semester: '',
  role: '',
  username: '',
  id: '',
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [token, setToken] = useState(null);
  const [loginNim, setLoginNim] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('home');
  const [profile, setProfile] = useState(EMPTY_PROFILE);

  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editNim, setEditNim] = useState('');
  const [editMajor, setEditMajor] = useState('');
  const [editSemester, setEditSemester] = useState('');

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const storedToken = await tokenStorage.get();
        const session = await sessionStorage.get();

        if (!storedToken) {
          if (active && session) await sessionStorage.clear();
          return;
        }

        if (!active) return;

        try {
          const user = await getMe(storedToken);
          if (!active) return;

          const fallback = session || {};
          setToken(storedToken);
          const bootProfile = normalizeProfile(user, {
            ...EMPTY_PROFILE,
            name: fallback.name,
            nim: fallback.nim,
            major: fallback.major,
            semester: fallback.semester,
            role: fallback.role,
            username: fallback.username,
            id: fallback.id,
          });
          setProfile(bootProfile);
          setActiveTab(isAdminRole(bootProfile.role) ? 'rekap' : 'home');
          setIsLoggedIn(true);
        } catch (error) {
          if (active && error instanceof ApiError && error.status === 401) {
            await tokenStorage.clear();
            await sessionStorage.clear();
          }
        }
      } catch {
        // Token storage unavailable; start at the login screen.
      } finally {
        if (active) setBooting(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const handleUnauthorized = useCallback(() => {
    tokenStorage.clear();
    sessionStorage.clear();
    setToken(null);
    setProfile(EMPTY_PROFILE);
    setIsLoggedIn(false);
    setActiveTab('home');
  }, []);

  const { records, resetAttendance } = useStudentAttendance(
    token,
    profile.role,
    handleUnauthorized
  );

  const totalCount = records.length;
  const hadirCount = records.filter((item) => item.status === 'Hadir').length;
  const attendanceRate = totalCount > 0 ? Math.round((hadirCount / totalCount) * 100) : 100;
  const isAdmin = isAdminRole(profile.role);
  const activeTabValue =
    isAdmin && (activeTab === 'home' || activeTab === 'ktm')
      ? 'rekap'
      : activeTab;

  const handleLogin = async () => {
    const username = loginNim.trim();
    const password = loginPass;

    if (!username || !password) {
      setLoginError('NIM/username dan kata sandi wajib diisi.');
      return;
    }

    setLoginLoading(true);
    setLoginError('');

    try {
      const result = await login(username, password);
      resetAttendance();
      await tokenStorage.set(result.token);
      setToken(result.token);

      let me = result.user;
      try {
        me = (await getMe(result.token)) || me;
      } catch {
        // Keep the user data returned by login if /me is unavailable.
      }

      const profile = normalizeProfile(me, {
        ...EMPTY_PROFILE,
        name: username,
        nim: username,
        role: result.user?.role,
        username: result.user?.username,
      });
      setProfile(profile);
      setProfileModalVisible(false);
      try {
        await sessionStorage.set(profile);
      } catch {
        // Session cache is optional; login remains valid with the token.
      }
      setIsLoggedIn(true);
      setLoginPass('');
      setActiveTab(isAdminRole(profile.role) ? 'rekap' : 'home');
    } catch (error) {
      setLoginError(
        error instanceof ApiError ? error.message : 'Login gagal. Coba lagi.'
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    try {
      await tokenStorage.clear();
      await sessionStorage.clear();
    } catch {
      // Guest access should still work if storage is unavailable.
    }

    resetAttendance();
    setToken(null);
    setIsLoggedIn(true);
    setProfile({
      name: 'Tamu',
      nim: '',
      major: '',
      semester: '',
      role: 'tamu',
      username: '',
      id: '',
    });
    setLoginNim('');
    setLoginPass('');
    setLoginError('');
    setActiveTab('home');
    setProfileModalVisible(false);
  };

  const handleLogout = async () => {
    try {
      await tokenStorage.clear();
      await sessionStorage.clear();
      resetAttendance();
      setProfileModalVisible(false);
    } catch {
      // Ignore storage cleanup errors.
    }

    setToken(null);
    setIsLoggedIn(false);
    setLoginNim('');
    setLoginPass('');
    setLoginError('');
    setActiveTab('home');
    setProfile(EMPTY_PROFILE);
  };

  const openEditProfile = () => {
    if (!isAdmin) return;
    setEditName(profile.name);
    setEditNim(profile.nim);
    setEditMajor(profile.major);
    setEditSemester(profile.semester);
    setProfileModalVisible(true);
  };

  const handleSaveProfile = () => {
    if (!isAdmin) return;
    setProfile({
      name: editName.trim() || profile.name || 'Mahasiswa',
      nim: editNim.trim() || profile.nim,
      major: editMajor.trim() || profile.major,
      semester: editSemester.trim() || profile.semester,
    });
    setProfileModalVisible(false);
  };

  if (booting) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text className="text-sm text-slate-500 mt-3">Memeriksa sesi...</Text>
      </SafeAreaView>
    );
  }

  if (!isLoggedIn) {
    return (
      <LoginScreen
        loginNim={loginNim}
        loginPass={loginPass}
        loginError={loginError}
        onChangeNim={setLoginNim}
        onChangePass={setLoginPass}
        onLogin={handleLogin}
        onGuestLogin={handleGuestLogin}
        loading={loginLoading}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <TopHeader
        profile={profile}
        onOpenProfile={openEditProfile}
        onLogout={handleLogout}
        canEditProfile={isAdmin}
      />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96 }}>
        {activeTabValue === 'home' && (
          <HomeTab
            attendanceRate={attendanceRate}
            hadirCount={hadirCount}
            totalCount={totalCount}
            records={records}
          />
        )}

        {activeTabValue === 'rekap' &&
          (isAdmin ? (
            <AdminRecapTab token={token} />
          ) : (
            <RecapTab records={records} showFilters={false} />
          ))}

        {activeTabValue === 'data' && (isAdmin ? <DataTab token={token} /> : <Text className="text-slate-500">Akses admin diperlukan.</Text>)}

        {activeTabValue === 'ktm' && (
          <KtmTab
            profile={profile}
            onOpenProfile={openEditProfile}
            canEditProfile={isAdmin}
          />
        )}
      </ScrollView>

      <BottomNav activeTab={activeTabValue} onSelectTab={setActiveTab} isAdmin={isAdmin} />

      {isAdmin && profileModalVisible && (
        <ProfileModal
          visible={profileModalVisible}
          editName={editName}
          editNim={editNim}
          editMajor={editMajor}
          editSemester={editSemester}
          onChangeName={setEditName}
          onChangeNim={setEditNim}
          onChangeMajor={setEditMajor}
          onChangeSemester={setEditSemester}
          onSave={handleSaveProfile}
          onClose={() => setProfileModalVisible(false)}
        />
      )}
    </SafeAreaView>
  );
}