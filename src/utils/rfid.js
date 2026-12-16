function extractCards(data) {
  if (Array.isArray(data)) return data;

  return (
    data?.cards ??
    data?.data ??
    data?.items ??
    data?.data?.cards ??
    data?.data?.items ??
    []
  );
}

function isActive(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const status = value.toLowerCase();
    return !(
      status.includes('nonaktif') ||
      status.includes('inactive') ||
      status === 'false' ||
      status === '0'
    );
  }
  return true;
}

export function normalizeRfidCardsResponse(data) {
  const raw = extractCards(data);
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, index) => {
      const nestedStudent =
        (item?.student || item?.person) && typeof (item?.student || item?.person) === 'object'
          ? (item?.student || item?.person)
          : {};

      const id = String(
        item?.id ?? item?._id ?? `rfid-${index}`
      );
      const uid = String(
        item?.uid ?? item?.card_uid ?? item?.rfid_uid ?? ''
      );
      const userId =
        item?.user_id ??
        item?.student_id ??
        item?.person_id ??
        item?.userId ??
        nestedStudent?.id ??
        null;
      const studentNim = String(
        item?.studentNim ??
          item?.nim ??
          item?.student_nim ??
          item?.user_nim ??
          nestedStudent?.nim ??
          ''
      );
      const cardName = String(
        item?.card_name ??
          item?.cardName ??
          item?.name ??
          ''
      );
      const registeredAt =
        item?.registered_at ??
        item?.registeredAt ??
        '';
      const active = isActive(
        item?.is_active ??
          item?.active ??
          item?.status ??
          true
      );
      const lastScan =
        item?.last_scan ??
        item?.lastScan ??
        item?.last_scan_at ??
        item?.last_seen ??
        item?.lastSeen ??
        item?.updated_at ??
        '-';

      return {
        id,
        uid,
        userId,
        studentNim,
        cardName,
        registeredAt,
        status: active ? 'Aktif' : 'Nonaktif',
        lastScan,
      };
    })
    .filter((card) => card.uid || card.studentNim || card.userId !== null);
}