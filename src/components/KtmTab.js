import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function KtmTab({ profile, onOpenProfile, canEditProfile = false }) {
  return (
    <>
      <Text className="text-base font-bold text-slate-900 mb-2.5 mt-1">
        Kartu Tanda Mahasiswa (KTM)
      </Text>
      <View className="bg-slate-900 rounded-[18px] p-5">
        <Text className="text-[11px] font-bold tracking-widest text-blue-300 mb-2.5">
          KARTU DIGITAL • BASIC
        </Text>
        <Text className="text-[22px] font-extrabold text-white mb-2">{profile.name}</Text>
        <Text className="text-[13px] text-slate-200 mb-1">NIM: {profile.nim}</Text>
        <Text className="text-[13px] text-slate-200 mb-1">Program Studi: {profile.major}</Text>
        <Text className="text-[13px] text-slate-200 mb-1">Tingkat: {profile.semester}</Text>

        <View className="bg-white rounded-[14px] p-4 items-center mt-[18px]">
          <Ionicons name="qr-code" size={92} color="#0F172A" />
          <Text className="text-xs font-bold text-slate-900 mt-2">ID-{profile.nim}-BASIC</Text>
        </View>

        <View className="flex-row items-center gap-2.5 mt-3.5">
          {canEditProfile && (
          <TouchableOpacity
            className="flex-row items-center gap-1.5 bg-indigo-600 px-3.5 py-[9px] rounded-[10px]"
            onPress={onOpenProfile}
          >
            <Ionicons name="create-outline" size={16} color="#FFFFFF" />
            <Text className="text-white font-bold text-[13px]">Ubah Profil</Text>
          </TouchableOpacity>
        )}

          </View>
        </View>
    </>
  );
}