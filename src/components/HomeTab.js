import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function HomeTab({
  attendanceRate,
  hadirCount,
  totalCount,
  records,
}) {
  const isSafe = attendanceRate >= 75;

  return (
    <>
      <View className="bg-indigo-600 rounded-[18px] p-[18px] mb-[18px]">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-indigo-100 text-[13px] font-semibold">Persentase Kehadiran</Text>
          <View
            className={`px-2.5 py-1 rounded-full ${isSafe ? 'bg-green-100' : 'bg-amber-100'}`}
          >
            <Text
              className={`text-[11px] font-bold ${isSafe ? 'text-green-700' : 'text-amber-700'}`}
            >
              {isSafe ? 'MEMENUHI SYARAT' : 'PERLU PERHATIAN'}
            </Text>
          </View>
        </View>

        <Text className="text-[38px] font-extrabold text-white mt-2">{attendanceRate}%</Text>

        <View className="h-[1px] bg-white/20 my-3.5" />

        <View className="flex-row items-center justify-between gap-3">
          <View>
            <Text className="text-indigo-200 text-xs">Total Tercatat</Text>
            <Text className="text-white text-[15px] font-bold mt-0.5">
              {hadirCount} Hadir dari {totalCount} Sesi
            </Text>
          </View>
        </View>
      </View>

      <Text className="text-base font-bold text-slate-900 mb-2.5 mt-1">
        Riwayat Presensi Terbaru
      </Text>
      {records.map((item) => {
        const isHadir = item.status === 'Hadir';
        return (
          <View
            key={item.id}
            className="flex-row items-center justify-between bg-white rounded-[14px] p-3 mb-2.5 border border-slate-200 gap-2"
          >
            <View className="flex-row items-center gap-2">
              <View
                className={`w-[34px] h-[34px] rounded-full items-center justify-center ${
                  isHadir ? 'bg-green-100' : 'bg-amber-100'
                }`}
              >
                <Ionicons
                  name={isHadir ? 'checkmark' : 'document-text-outline'}
                  size={16}
                  color={isHadir ? '#15803D' : '#B45309'}
                />
              </View>
              <View>
                <Text className="text-sm font-bold text-slate-900">{item.course}</Text>
                <Text className="text-xs text-slate-500 mt-0.5">{item.date}</Text>
              </View>
            </View>

            <Text
              className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                isHadir ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
              }`}
            >
              {item.status}
            </Text>
          </View>
        );
      })}
    </>
  );
}