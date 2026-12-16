function extractStudents(data) {
  if (Array.isArray(data)) return data;

  return (
    data?.data ??
    data?.students ??
    data?.items ??
    data?.data?.students ??
    data?.data?.items ??
    data?.data?.data ??
    []
  );
}

function normalizeStudents(data) {
  const raw = extractStudents(data);
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, index) => {
      const student = item?.student && typeof item.student === 'object' ? item.student : {};
      const id = String(
        item?.id ??
          item?.student_id ??
          item?.user_id ??
          item?._id ??
          `api-${index}`
      );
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
      const major = String(
        item?.major ??
          item?.jurusan ??
          item?.prodi ??
          item?.study_program ??
          student?.major ??
          student?.jurusan ??
          student?.prodi ??
          ''
      );
      const semester = String(item?.semester ?? student?.semester ?? '');
      const activeValue =
        item?.active ??
        item?.is_active ??
        item?.status ??
        student?.active ??
        student?.is_active ??
        student?.status ??
        true;

      let active = true;
      if (typeof activeValue === 'boolean') {
        active = activeValue;
      } else if (typeof activeValue === 'number') {
        active = activeValue !== 0;
      } else if (typeof activeValue === 'string') {
        const status = activeValue.toLowerCase();
        active = !(
          status.includes('nonaktif') ||
          status.includes('inactive') ||
          status === 'false' ||
          status === '0'
        );
      }

      return { id, nim, name, major, semester, active };
    })
    .filter((item) => item.nim || item.name);
}

export function normalizeStudentsResponse(data) {
  return normalizeStudents(data);
}