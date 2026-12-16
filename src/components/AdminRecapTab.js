import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FilterSelect from './FilterSelect';
import {
  getAdminAttendance,
  getAdminMajors,
  getAdminStudents,
  deleteAdminAttendance,
  deleteAdminStudentAttendance,
} from '../services/api';
import { normalizeStudentsResponse } from '../utils/students';
import {
  normalizeAttendanceStatus,
  formatWibDate,
} from '../utils/attendance';

const STATUS_STYLES = {
  Hadir: 'bg-emerald-100 text-emerald-700',
  Izin: 'bg-amber-100 text-amber-700',
  Sakit: 'bg-rose-100 text-rose-700',
  Absen: 'bg-slate-200 text-slate-700',
};

function extractRecords(data) {
  if (Array.isArray(data)) return data;

  return (
    data?.data ??
    data?.records ??
    data?.items ??
    data?.attendance ??
    data?.data?.records ??
    data?.data?.attendance ??
    []
  );
}

function toTimestamp(value) {
  if (!value) return 0;
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function extractMajorList(data) {
  const candidates = [
    data,
    data?.majors,
    data?.data,
    data?.data?.majors,
    data?.data?.items,
    data?.data?.records,
    data?.items,
    data?.records,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }

  return [];
}

function normalizeMajors(data) {
  const list = extractMajorList(data);
  const majors = new Set();

  for (const item of list) {
    if (typeof item === 'string') {
      if (item.trim()) majors.add(item.trim());
      continue;
    }

    if (item && typeof item === 'object') {
      const value =
        item.name ??
        item.major ??
        item.jurusan ??
        item.study_program ??
        item.prodi ??
        item.label ??
        '';
      if (typeof value === 'string' && value.trim()) {
        majors.add(value.trim());
      }
    }
  }

  return Array.from(majors).sort((a, b) => a.localeCompare(b, 'id'));
}

function normalizeAdminAttendance(data) {
  const raw = extractRecords(data);
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, index) => {
      const student = item?.student && typeof item.student === 'object' ? item.student : {};
      const nim = String(
        item?.nim ??
          item?.student_nim ??
          item?.user_nim ??
          student?.nim ??
          ''
      );
      const name = String(
        item?.name ??
          item?.student_name ??
          item?.nama ??
          student?.name ??
          ''
      );
      const course = String(
        item?.course ??
          item?.mata_kuliah ??
          item?.course_name ??
          item?.matkul ??
          item?.subject ??
          student?.course ??
          ''
      );
      const status = normalizeAttendanceStatus(
        item?.status ??
          item?.attendance_status ??
          item?.kehadiran ??
          student?.status ??
          ''
      );
      const rawDate =
        item?.date ??
        item?.tanggal ??
        item?.created_at ??
        item?.createdAt ??
        item?.timestamp ??
        item?.waktu ??
        student?.date ??
        '';
      const majorValue = String(
        item?.jurusan ??
          item?.major ??
          item?.study_program ??
          item?.prodi ??
          student?.jurusan ??
          student?.major ??
          student?.study_program ??
          student?.prodi ??
          ''
      );
      const note = String(
        item?.note ??
          item?.ket ??
          item?.keterangan ??
          student?.note ??
          ''
      );
      const id = String(
        item?.id ??
          item?.attendance_id ??
          item?.id_absensi ??
          item?._id ??
          `api-${index}`
      );
      const personId = String(
        item?.person_id ??
          item?.student_id ??
          item?.user_id ??
          student?.id ??
          student?.person_id ??
          nim ??
          ''
      );

      return {
        id,
        personId,
        nim,
        name,
        course,
        status,
        date: formatWibDate(rawDate),
        sortAt: toTimestamp(rawDate),
        major: majorValue || 'Tidak ada jurusan',
        note,
      };
    })
    .filter((item) => item.course && item.status);
}

export default function AdminRecapTab({ token }) {
  const [records, setRecords] = useState([]);
  const [majors, setMajors] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [jurusan, setJurusan] = useState('all');
  const [deleting, setDeleting] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [attendanceData, majorsData] = await Promise.all([
        getAdminAttendance(token),
        getAdminMajors(token),
      ]);

      setRecords(normalizeAdminAttendance(attendanceData));
      setMajors(normalizeMajors(majorsData));

      try {
        const studentsData = await getAdminStudents(token);
        setStudents(normalizeStudentsResponse(studentsData));
      } catch {
        setStudents([]);
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat riwayat absensi.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const jurusanOptions = useMemo(() => {
    return ['all', ...majors];
  }, [majors]);

  const studentIdByNim = useMemo(() => {
    return new Map(students.map((student) => [student.nim, student.id]));
  }, [students]);

  const getBulkId = (student) =>
    student.personId && student.personId !== student.nim
      ? student.personId
      : studentIdByNim.get(student.nim) || student.nim;

  const activeJurusan =
    jurusan === 'all' || majors.includes(jurusan) ? jurusan : 'all';

  const filtered = useMemo(() => {
    if (activeJurusan === 'all') return records;
    return records.filter((item) => item.major === activeJurusan);
  }, [records, activeJurusan]);

  const grouped = useMemo(() => {
    const students = new Map();

    for (const item of filtered) {
      const key = item.nim || item.id;
      if (!students.has(key)) {
        students.set(key, {
          key,
          nim: item.nim,
          personId: item.personId || item.nim,
          name: item.name || 'Mahasiswa',
          major: item.major,
          courses: new Map(),
        });
      }

      const student = students.get(key);
      if (!student.personId) {
        student.personId = item.personId || item.nim;
      }
      if (!student.courses.has(item.course)) {
        student.courses.set(item.course, []);
      }
      student.courses.get(item.course).push(item);
    }

    return Array.from(students.values())
      .map((student) => ({
        key: student.key,
        nim: student.nim,
        personId: student.personId,
        name: student.name,
        major: student.major,
        courses: Array.from(student.courses.entries())
          .map(([course, items]) => ({
            course,
            items: items.sort((a, b) => b.sortAt - a.sortAt),
          }))
          .sort((a, b) => a.course.localeCompare(b.course, 'id')),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [filtered]);

  const requestDelete = (ids, title, message, mode = 'records', personId = '') => {
    if (deleting) return;
    if (mode === 'student' && !personId) return;
    if (mode === 'records' && !ids.length) return;

    setConfirm({
      mode,
      ids: Array.from(new Set(ids)),
      personId,
      title,
      message,
    });
  };

  const performDelete = async () => {
    if (!confirm) return;

    const { mode, ids, personId } = confirm;
    setDeleting(true);
    setError('');

    try {
      if (mode === 'student') {
        await deleteAdminStudentAttendance(token, personId);

        const remaining = records.filter((item) => {
          const itemPersonId = item.personId || item.nim;
          const directlyMatches =
            itemPersonId === personId || item.nim === personId;
          const mappedNim = students.find(
            (student) => String(student.id) === String(personId)
          )?.nim;
          const mappedMatches = Boolean(mappedNim) && item.nim === mappedNim;

          return !directlyMatches && !mappedMatches;
        });

        setRecords(remaining);
        if (remaining.length === records.length) {
          await load();
        }
      } else {
        for (const id of ids) {
          await deleteAdminAttendance(token, id);
        }
        setRecords((current) => current.filter((item) => !ids.includes(item.id)));
      }

      setConfirm(null);
    } catch (err) {
      setError(err.message || 'Gagal menghapus status kehadiran.');
      setConfirm(null);
      await load();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96 }}>
      <Text className="text-xl font-bold text-slate-900">Riwayat Absensi</Text>
      <Text className="text-xs text-slate-500 mt-1">
        Semua mahasiswa, mata kuliah, dan status kehadiran
      </Text>

      <View className="flex-row items-center gap-2 mt-3">
        <View className="flex-1">
          <FilterSelect
            label="Jurusan"
            value={activeJurusan === 'all' ? 'Semua jurusan' : activeJurusan}
            options={jurusanOptions.map((item) => ({
              value: item,
              label: item === 'all' ? 'Semua jurusan' : item,
            }))}
            onSelect={setJurusan}
          />
        </View>
        <TouchableOpacity
          onPress={load}
          disabled={loading}
          className="w-11 h-11 rounded-xl bg-white border border-slate-200 items-center justify-center"
        >
          <Ionicons
            name={loading ? 'refresh' : 'refresh-outline'}
            size={20}
            color="#4F46E5"
          />
        </TouchableOpacity>
      </View>

      {error ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-3">
          <Text className="text-xs text-rose-700">{error}</Text>
          <TouchableOpacity onPress={load} className="mt-2 self-start">
            <Text className="text-xs font-bold text-rose-700">Coba lagi</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View className="py-10 items-center">
          <ActivityIndicator color="#4F46E5" />
          <Text className="text-xs text-slate-500 mt-2">Memuat riwayat...</Text>
        </View>
      ) : grouped.length === 0 ? (
        <View className="bg-white rounded-[14px] p-6 items-center border border-slate-200 mt-3">
          <Ionicons name="calendar-outline" size={28} color="#94A3B8" />
          <Text className="text-sm text-slate-500 mt-2 text-center">
            Belum ada riwayat absensi untuk filter ini.
          </Text>
        </View>
      ) : (
        grouped.map((student) => (
          <View
            key={student.key}
            className="bg-white rounded-[14px] p-3.5 mt-3 border border-slate-200"
          >
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <Text className="text-base font-bold text-slate-900">{student.name}</Text>
                <Text className="text-xs text-slate-500 mt-0.5">
                  NIM {student.nim || '-'} • {student.major}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  requestDelete(
                    [],
                    `Hapus semua riwayat — ${student.name}?`,
                    `Semua status kehadiran ${student.name} akan dihapus.`,
                    'student',
                    getBulkId(student)
                  )
                }
                disabled={deleting || !getBulkId(student)}
                className="bg-rose-50 px-2.5 py-1.5 rounded-lg"
              >
                <Text className="text-[11px] font-bold text-rose-700">Hapus Semua Riwayat</Text>
              </TouchableOpacity>
            </View>

            {student.courses.map((course) => (
              <View key={course.course} className="mt-3 pt-3 border-t border-slate-100">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-sm font-bold text-slate-900" numberOfLines={1}>
                    {course.course}
                  </Text>
                </View>

                {course.items.map((item, index) => (
                  <View
                    key={item.id}
                    className="flex-row items-center justify-between mt-2"
                  >
                    <View className="flex-1">
                      <Text className="text-xs text-slate-600">{item.date}</Text>
                      <View className="flex-row items-center mt-1 gap-2">
                        <Text
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                            STATUS_STYLES[item.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {item.status}
                        </Text>
                        {index === 0 ? (
                          <TouchableOpacity
                            onPress={() =>
                              requestDelete(
                                course.items.map((entry) => entry.id),
                                `Hapus riwayat — ${course.course}?`,
                                `Status kehadiran ${student.name} untuk ${course.course} akan dihapus.`,
                                'records'
                              )
                            }
                            disabled={deleting}
                            className="px-2 py-1 rounded-lg bg-rose-50 border border-rose-200"
                          >
                            <Text className="text-[10px] font-bold text-rose-700">
                              Hapus Riwayat
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                    {item.note ? (
                      <Text
                        className="text-[11px] text-slate-400 flex-1 text-right ml-2"
                        numberOfLines={1}
                      >
                        {item.note}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            ))}
          </View>
        ))
      )}

      <Modal
        visible={!!confirm}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setConfirm(null);
        }}
      >
        <View className="flex-1 bg-black/40 items-center justify-center p-4">
          <View className="bg-white w-full max-w-sm rounded-2xl p-4">
            <Text className="text-base font-bold text-slate-900">{confirm?.title}</Text>
            <Text className="text-xs text-slate-600 mt-2">{confirm?.message}</Text>
            <View className="flex-row justify-end gap-2 mt-4">
              <TouchableOpacity
                onPress={() => setConfirm(null)}
                disabled={deleting}
                className="px-3 py-2 rounded-lg bg-slate-100"
              >
                <Text className="text-xs font-semibold text-slate-700">Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={performDelete}
                disabled={deleting}
                className="px-3 py-2 rounded-lg bg-rose-600"
              >
                <Text className="text-xs font-bold text-white">
                  {deleting ? 'Menghapus...' : 'Hapus'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}