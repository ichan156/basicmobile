function firstString(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

export function normalizeProfile(user, fallback = {}) {
  if (!user || typeof user !== 'object') {
    return {
      name: fallback.name || '',
      nim: fallback.nim || '',
      major: fallback.major || '',
      semester: fallback.semester || '',
    };
  }

  const source = user.profile && typeof user.profile === 'object' ? user.profile : user;

  return {
    name:
      firstString(
        source.name,
        user.name,
        source.full_name,
        user.full_name,
        source.nama,
        user.nama,
        source.nama_lengkap,
        user.nama_lengkap,
        source.username,
        user.username
      ) || fallback.name || '',
    nim:
      firstString(source.nim, user.nim, source.nim_mahasiswa, user.nim_mahasiswa, source.student_id, user.student_id, source.nip, user.nip) ||
      fallback.nim ||
      '',
    major:
      firstString(source.major, user.major, source.prodi, user.prodi, source.study_program, user.study_program, source.jurusan, user.jurusan) ||
      fallback.major ||
      '',
    semester:
      firstString(source.semester, user.semester, source.semester_kuliah, user.semester_kuliah) ||
      fallback.semester ||
      '',
    role:
      firstString(
        source.role,
        user.role,
        source.hak_akses,
        user.hak_akses,
        source.user_role,
        user.user_role
      ).toLowerCase() || fallback.role || '',
    username:
      firstString(source.username, user.username) || fallback.username || '',
    id: source.id ?? user.id ?? fallback.id ?? '',
  };
}

export function isAdminRole(role) {
  const normalized = String(role || '').toLowerCase();
  return normalized === 'admin' || normalized === 'administrator';
}