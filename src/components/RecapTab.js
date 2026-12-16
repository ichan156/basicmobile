import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { COURSES } from '../constants/attendanceData';
import FilterSelect from './FilterSelect';

export default function RecapTab({ records, showFilters = true }) {
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    return records.filter((item) => {
      const matchCourse = courseFilter === 'all' || item.course === courseFilter;
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchCourse && matchStatus;
    });
  }, [records, courseFilter, statusFilter]);

  const total = filtered.length;
  const hadir = filtered.filter((item) => item.status === 'Hadir').length;
  const izin = filtered.filter((item) => item.status === 'Izin').length;
  const sakit = filtered.filter((item) => item.status === 'Sakit').length;
  const absen = filtered.filter((item) => item.status === 'Absen').length;
  const rate = total > 0 ? Math.round((hadir / total) * 100) : 100;

  const stats = COURSES.map((courseName) => {
    const items = filtered.filter((item) => item.course === courseName);
    const courseHadir = items.filter((item) => item.status === 'Hadir').length;
    const pct = items.length > 0 ? Math.round((courseHadir / items.length) * 100) : 0;

    return {
      courseName,
      total: items.length,
      hadir: courseHadir,
      pct,
    };
  }).filter((item) => item.total > 0);

  const reset = () => {
    setCourseFilter('all');
    setStatusFilter('all');
  };

  return (
    <>
      <View className="bg-white rounded-[14px] p-3.5 mb-3 border border-slate-200">
        <View className="flex-row items-center justify-between">
          <Text className="text-base font-bold text-slate-900">Rekap Absensi</Text>
          <Text className="text-xs font-semibold text-slate-500">{total} sesi</Text>
        </View>

        <View className="flex-row items-end justify-between mt-2.5">
          <View>
            <Text className="text-3xl font-bold text-slate-900">{rate}%</Text>
            <Text className="text-xs text-slate-500 mt-0.5">Kehadiran</Text>
          </View>
          <Text className="text-xs font-semibold text-slate-500">
            {hadir} Hadir dari {total} sesi
          </Text>
        </View>

        <View className="h-2.5 bg-slate-200 rounded-full overflow-hidden mt-2.5">
          <View
            className="h-full bg-indigo-600 rounded-full"
            style={{ width: `${rate}%` }}
          />
        </View>

        <View className="flex-row flex-wrap gap-x-4 gap-y-1.5 mt-3">
          <Text className="text-xs font-semibold text-emerald-700">Hadir {hadir}</Text>
          <Text className="text-xs font-semibold text-amber-700">Izin {izin}</Text>
          <Text className="text-xs font-semibold text-rose-700">Sakit {sakit}</Text>
          <Text className="text-xs font-semibold text-slate-600">Absen {absen}</Text>
        </View>
      </View>

      {showFilters ? (
        <>
          <View className="flex-row gap-2 mb-2">
            <FilterSelect
              label="Mata Kuliah"
              value={courseFilter === 'all' ? 'Semua' : courseFilter}
              options={[
                { value: 'all', label: 'Semua' },
                ...COURSES.map((course) => ({ value: course, label: course })),
              ]}
              onSelect={setCourseFilter}
            />
            <FilterSelect
              label="Status"
              value={statusFilter === 'all' ? 'Semua' : statusFilter}
              options={[
                { value: 'all', label: 'Semua' },
                { value: 'Hadir', label: 'Hadir' },
                { value: 'Izin', label: 'Izin' },
                { value: 'Sakit', label: 'Sakit' },
                { value: 'Absen', label: 'Absen' },
              ]}
              onSelect={setStatusFilter}
            />
          </View>

          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-xs text-slate-500">{filtered.length} hasil filter</Text>
            <TouchableOpacity onPress={reset}>
              <Text className="text-xs font-bold text-indigo-600">Reset</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <Text className="text-xs text-slate-500 mb-3">{total} sesi semua data</Text>
      )}

      {stats.map((item) => (
        <View
          key={item.courseName}
          className="bg-white rounded-[14px] p-3.5 mb-3 border border-slate-200"
        >
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-base font-bold text-slate-900">{item.courseName}</Text>
            <Text className="bg-indigo-50 text-indigo-600 font-bold text-xs px-2 py-1 rounded-lg">
              {item.pct}%
            </Text>
          </View>
          <Text className="text-[13px] text-slate-600 mt-1.5">
            Hadir {item.hadir} dari {item.total} sesi tercatat
          </Text>
          <View className="h-2.5 bg-slate-200 rounded-full overflow-hidden mt-2.5">
            <View
              className="h-full bg-indigo-600 rounded-full"
              style={{ width: `${item.pct}%` }}
            />
          </View>
        </View>
      ))}
    </>
  );
}