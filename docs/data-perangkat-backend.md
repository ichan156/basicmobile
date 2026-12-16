# Data Perangkat — Kebutuhan & Dokumentasi Backend

Doc ini merangkum apa yang sebaiknya ada di halaman **Data Perangkat** dan kontrak API backend yang dibutuhkan. Bagian "implementasi saat ini" merujuk ke `src-routes-devices.js`; bagian "usulan" untuk pengembangan berikutnya.

## 1. Cakupan

Data Perangkat mengelola device IoT/scanner yang dipakai untuk membaca RFID dan/atau mengirim data ke server. Akses hanya untuk role **admin**.

Data perangkat yang dibutuhkan minimal:

- Identitas device: `id` internal dan `device_code` unik.
- Nama device, lokasi, dan tipe device.
- Status aktif/nonaktif.
- Metadata kesehatan/koneksi: `last_seen_at`, firmware, dan bila ada baterai.
- Riwayat scan/aktivitas device (opsional, tapi sangat disarankan).

## 2. Fitur frontend yang dibutuhkan

### Wajib (MVP)

1. **Daftar perangkat**
   - Menampilkan jumlah total, mis. `12 perangkat`.
   - Kartu/tabel dengan: nama, device code, lokasi, tipe, status, dan last seen.
   - Status badge: `Aktif`/`Nonaktif`; bila ada last seen, tampilkan `Online`/`Offline` atau `Terakhir terlihat ...`.

2. **Pencarian dan filter**
   - Pencarian berdasarkan nama, device code, dan lokasi.
   - Filter status: semua/aktif/nonaktif.
   - Filter tipe device: semua/scanner/IoT/other.
   - Empty state berbeda untuk "belum ada perangkat" dan "tidak ditemukan".

3. **Tambah perangkat**
   - Field: device code, nama, lokasi, tipe, status.
   - Device code unik; validasi wajib dan format.
   - Code sebaiknya tidak bisa diubah setelah dibuat.

4. **Edit perangkat**
   - Field yang boleh diubah: nama, lokasi, tipe, status.
   - Device code tampil read-only.
   - Tombol **Batal**/**Simpan**, seperti pola Data Mahasiswa/Kartu RFID.

5. **Nonaktifkan/aktifkan**
   - Aksi **Nonaktifkan** untuk device aktif dan **Aktifkan** untuk device nonaktif.
   - Konfirmasi sebelum nonaktifkan.

6. **Hapus**
   - Sebaiknya **soft delete/nonaktifkan permanen** lewat aksi terpisah dengan konfirmasi kuat.
   - Jika belum siap, nonaktifkan dulu; hapus permanen bisa menyertakan konfirmasi dan pertanyaan ketik kode device.

7. **Detail perangkat**
   - Ringkasan device dan metadata terakhir.
   - Riwayat scan/attendance per device bila tersedia.
   - Info koneksi: last seen, firmware, baterai, signal/IP/MAC bila relevan.

8. **State dan kualitas**
   - Loading, error dengan "Coba lagi", empty, dan empty search.
   - Responsif, terutama di mobile.
   - Semua aksi mutasi hanya untuk admin.

### Nice to have

- Online/offline real-time melalui heartbeat atau WebSocket/SSE.
- Pagination dan sorting.
- Ekspor riwayat per device.
- Audit log perubahan device.
- Pendaftaran device lewat QR/code yang di-scan.

## 3. Skema database yang disarankan

```sql
CREATE TABLE devices (
  id BIGSERIAL PRIMARY KEY,
  device_code VARCHAR(64) NOT NULL UNIQUE,
  device_name VARCHAR(120) NOT NULL,
  location VARCHAR(160),
  device_type VARCHAR(32) NOT NULL DEFAULT 'scanner',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  firmware_version VARCHAR(50),
  battery_level SMALLINT CHECK (battery_level BETWEEN 0 AND 100),
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX devices_device_code_idx ON devices (device_code);
CREATE INDEX devices_active_idx ON devices (is_active);
CREATE INDEX devices_last_seen_idx ON devices (last_seen_at DESC);
```

Opsional untuk riwayat scan:

```sql
CREATE TABLE device_scans (
  id BIGSERIAL PRIMARY KEY,
  device_id BIGINT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  uid VARCHAR(32),
  person_id BIGINT,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  result VARCHAR(32) NOT NULL DEFAULT 'success',
  metadata JSONB
);

CREATE INDEX device_scans_device_time_idx ON device_scans (device_id, scanned_at DESC);
```

Catatan: `device_code` sebaiknya unik dan immutable. Jika kode perlu diubah, buat device baru dan nonaktifkan yang lama.

## 4. API backend

### 4.1 Autentikasi

- Manajemen perangkat: **admin JWT** di header `Authorization: Bearer <token>`, plus cek role `admin`.
- Heartbeat/scan dari device: **device token** khusus device, bukan JWT admin.
- Jangan pernah menerima JWT admin untuk endpoint device telemetry.

Endpoint manajemen saat ini dipakai middleware `authenticate`; untuk production pastikan middleware itu benar-benar memeriksa JWT admin dan role.

### 4.2 Implementasi saat ini

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/v1/devices` | Daftar perangkat |
| POST | `/api/v1/devices` | Buat perangkat |
| PUT | `/api/v1/devices` | Update perangkat |

Respons list saat ini:

```json
{
  "status": "ok",
  "total": 2,
  "data": [
    {
      "id": 1,
      "device_code": "SCAN-001",
      "device_name": "Scanner Gerbang",
      "location": "Gerbang utama",
      "is_active": true,
      "created_at": "2026-12-12T00:00:00.000Z"
    }
  ]
}
```

Create:

- Body: `device_code`, `device_name` wajib; `location` opsional.
- Response `201`: `{ "status": "ok", "message": "Device created", "data": { ...device } }`.
- `400` bila field wajib kosong/bukan string.
- `409` bila device code sudah ada.

Update:

- Body wajib `device_code` sebagai kunci; `device_name`, `location`, `is_active` opsional.
- Update dilakukan berdasarkan `device_code`.
- Response `200`: `{ "status": "ok", "message": "Device updated", "data": { ...device } }`.
- `404` bila device code tidak ditemukan.

Keterbatasan saat ini: **belum ada DELETE/soft delete**, belum ada endpoint detail per device, dan update memakai `device_code` sebagai path/body kunci. Disarankan pindah ke `PUT /api/v1/devices/:id` dan `DELETE /api/v1/devices/:id`.

### 4.3 Endpoint yang disarankan

| Method | Endpoint | Auth | Fungsi |
|---|---|---|---|
| GET | `/api/v1/devices` | Admin JWT | Daftar perangkat |
| POST | `/api/v1/devices` | Admin JWT | Buat perangkat |
| GET | `/api/v1/devices/:id` | Admin JWT | Detail perangkat |
| PUT | `/api/v1/devices/:id` | Admin JWT | Update perangkat |
| DELETE | `/api/v1/devices/:id` | Admin JWT | Soft delete/nonaktifkan permanen |
| POST | `/api/v1/devices/:id/heartbeat` | Device token | Perbarui last seen, firmware, baterai, status |
| GET | `/api/v1/devices/:id/scans` | Admin JWT | Riwayat scan per device |

Contoh create:

```json
{
  "device_code": "SCAN-001",
  "device_name": "Scanner Gerbang",
  "location": "Gerbang utama",
  "device_type": "scanner"
}
```

Contoh update:

```json
{
  "device_name": "Scanner Gerbang Barat",
  "location": "Gerbang barat",
  "device_type": "scanner",
  "is_active": true
}
```

Contoh heartbeat dari device:

```json
{
  "status": "online",
  "battery_level": 82,
  "firmware_version": "1.0.1"
}
```

Server menganggap device online bila `last_seen_at` sangat baru; mis. online jika `last_seen_at` dalam 5 menit terakhir, lalu offline.

Contoh response update:

```json
{
  "status": "ok",
  "message": "Device updated",
  "data": {
    "id": 1,
    "device_code": "SCAN-001",
    "device_name": "Scanner Gerbang Barat",
    "location": "Gerbang barat",
    "device_type": "scanner",
    "is_active": true,
    "firmware_version": "1.0.1",
    "battery_level": 82,
    "last_seen_at": "2026-12-12T10:00:00.000Z",
    "created_at": "2026-12-01T00:00:00.000Z",
    "updated_at": "2026-12-12T10:00:00.000Z"
  }
}
```

### 4.4 Validasi dan error

- `device_code`: wajib, unik, maksimal 64 karakter; disarankan normalisasi/uppercase yang konsisten.
- `device_name`: wajib, maksimal 120 karakter.
- `location`: opsional, maksimal 160 karakter.
- `device_type`: salah satu dari `scanner`, `iot`, `other`.
- `is_active`: boolean.
- `battery_level`: integer 0–100.
- `id` harus valid; `404` bila tidak ditemukan.
- `409` bila `device_code` duplikat.
- Format error seragam: `{ "error": "..." }`.
- `401` token tidak valid/kedaluwarsa; `403` role bukan admin.

## 5. Alur yang disarankan

1. Admin membuat device dengan `device_code` unik.
2. Device mendaftar/heartbeat dengan device token.
3. Server menyimpan `last_seen_at`, firmware, baterai, dan status koneksi.
4. Frontend menampilkan status dan last seen.
5. Admin mengubah nama/lokasi/tipe/status; device code tidak diubah.
6. Nonaktifkan device bila tidak dipakai; hapus permanen bila memang tidak diperlukan.

## 6. Catatan implementasi saat ini

- `GET /api/v1/devices` hanya mengembalikan `id`, `device_code`, `device_name`, `location`, `is_active`, dan `created_at`.
- Frontend saat ini hanya menampilkan nama, code, lokasi, status, dan tanggal registrasi, plus tombol refresh.
- Belum ada CRUD penuh di frontend: tambah/edit/hapus belum tersedia.
- Belum ada last seen, firmware, baterai, tipe device, atau riwayat scan di schema/API yang terpampang.
- Sebelum membuat fitur CRUD, perlu keputusan: apakah `device_code` tetap kunci utama atau diganti `id`. Konsistensi endpoint lebih penting daripada mempertahankan kode lama.