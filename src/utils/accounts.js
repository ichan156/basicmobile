export function normalizeAccount(item) {
  const personId =
    item?.person_id ?? item?.personId ?? item?.student_id ?? item?.userId ?? '';

  return {
    id: item?.id ?? item?._id ?? null,
    username: String(item?.username ?? item?.nim ?? ''),
    nim: item?.nim ?? '',
    name: item?.name ?? '',
    role: String(item?.role ?? 'mahasiswa').toLowerCase(),
    isActive: item?.is_active !== false && item?.is_active !== 0,
    personId: personId === null || personId === undefined ? '' : personId,
    major: item?.major ?? '',
    semester: item?.semester ?? '',
  };
}