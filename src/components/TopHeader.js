import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function TopHeader({ profile, onOpenProfile, onLogout, canEditProfile = false }) {
  const profileIdentity = (
    <>
      <Text className="text-base font-bold text-slate-900" numberOfLines={1}>
        Halo, {profile.name}
      </Text>
      <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
        BASIC • {profile.nim} • {profile.major}
      </Text>
    </>
  );

  return (
    <View className="flex-row items-center justify-between pt-10 px-4 py-3 bg-white border-b border-slate-200 gap-2">
      {canEditProfile ? (
        <TouchableOpacity className="flex-1" onPress={onOpenProfile}>
          {profileIdentity}
        </TouchableOpacity>
      ) : (
        <View className="flex-1">{profileIdentity}</View>
      )}

      <View className="flex-row items-center gap-1.5">
        <TouchableOpacity
          className="flex-row items-center gap-1 bg-red-50 px-2.5 py-1.5 rounded-lg"
          onPress={onLogout}
        >
          <Ionicons name="log-out-outline" size={14} color="#B91C1C" />
          <Text className="text-xs font-semibold text-red-700">Keluar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}