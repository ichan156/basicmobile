const STATUSES = ['Hadir', 'Izin', 'Sakit', 'Absen'];

export function normalizeAttendanceStatus(value) {
  return (
    STATUSES.find((status) => status.toLowerCase() === String(value ?? '').toLowerCase()) ||
    String(value ?? '')
  );
}
const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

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

export function formatWibDate(value) {
  if (!value) return '';
  if (typeof value === 'string' && /(Hari ini|Kemarin|hari ini|kemarin)/.test(value)) {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const time = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date).replace(/\./g, ':');

  const dayKey = (value) =>
    value.toLocaleDateString('en-CA', { timeZone: JAKARTA_TIME_ZONE });
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  const dateKey = dayKey(date);

  if (dateKey === today) return `Hari ini • ${time} WIB`;
  if (dateKey === yesterday) return `Kemarin • ${time} WIB`;

  const label = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date);

  return `${label} • ${time} WIB`;
}

function toTimestamp(value) {
  if (!value) return 0;
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export function normalizeStudentAttendance(data) {
  const raw = extractRecords(data);
  if (!Array.isArray(raw)) return [];

  const mapped = raw
    .map((item, index) => {
      const student = item?.student && typeof item.student === 'object' ? item.student : {};
      const rawDate =
        item?.date ??
        item?.tanggal ??
        item?.created_at ??
        item?.createdAt ??
        item?.timestamp ??
        item?.waktu ??
        student?.date ??
        '';
      const rawStatus =
        item?.status ??
        item?.attendance_status ??
        item?.kehadiran ??
        student?.status ??
        '';
      const course =
        item?.course ??
        item?.mata_kuliah ??
        item?.course_name ??
        item?.matkul ??
        item?.subject ??
        student?.course ??
        '';

      const status = normalizeAttendanceStatus(rawStatus);
      const id = String(
        item?.id ??
          item?.attendance_id ??
          item?.id_absensi ??
          item?._id ??
          `api-${index}`
      );

      return {
        id,
        course: String(course),
        status,
        date: formatWibDate(rawDate),
        sortAt: toTimestamp(rawDate),
      };
    })
    .filter((item) => item.course && item.status);

  const seen = new Set();
  const unique = mapped.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  unique.sort((a, b) => b.sortAt - a.sortAt);

  return unique.map(({ sortAt, ...item }) => item);
}