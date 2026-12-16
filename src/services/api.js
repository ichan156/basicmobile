const DEFAULT_API_URL = 'https://basic.tailfee0e5.ts.net';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const message = data?.error || data?.message || `Request gagal (${response.status})`;
      throw new ApiError(message, response.status);
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      throw new ApiError('Koneksi timeout. Coba lagi.', 0);
    }
    throw new ApiError('Tidak dapat terhubung ke server.', 0);
  } finally {
    clearTimeout(timeout);
  }
}

function pickToken(data) {
  return (
    data?.token ||
    data?.access_token ||
    data?.data?.token ||
    data?.data?.access_token ||
    null
  );
}

function pickUser(data) {
  return (
    data?.user ||
    data?.data?.user ||
    data?.data?.profile ||
    data?.profile ||
    null
  );
}

export async function login(username, password) {
  const data = await request('/api/v1/auth/login', {
    method: 'POST',
    body: { username, password },
  });

  const token = pickToken(data);
  if (!token) {
    throw new ApiError('Respons server tidak berisi token.', 200);
  }

  return { token, user: pickUser(data) };
}

export async function getMe(token) {
  const data = await request('/api/v1/me', { token });
  return pickUser(data) || data;
}

export async function getDevices(token) {
  const data = await request('/api/v1/devices', { token });
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createAdminDevice(token, payload) {
  return request('/api/v1/devices', {
    method: 'POST',
    body: payload,
    token,
  });
}

export async function updateAdminDevice(token, id, payload) {
  return request(`/api/v1/devices/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
    token,
  });
}

export async function deactivateAdminDevice(token, id) {
  return request(`/api/v1/devices/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function getStudentAttendance(token) {
  return request('/api/v1/student/attendance', { token });
}

export async function getAdminAttendance(token) {
  const data = await request('/api/v1/admin/attendance', { token });
  return data;
}

export async function getAdminStudents(token) {
  const data = await request('/api/v1/admin/students', { token });
  return data;
}

export async function createAdminStudent(token, payload) {
  return request('/api/v1/admin/students', {
    method: 'POST',
    body: payload,
    token,
  });
}

export async function createAdminUser(token, payload) {
  return request('/api/v1/admin/users', {
    method: 'POST',
    body: payload,
    token,
  });
}

export async function getAdminUsers(token) {
  const data = await request('/api/v1/admin/users', { token });
  const users = Array.isArray(data)
    ? data
    : data?.users ?? data?.data ?? [];
  return Array.isArray(users) ? users : [];
}

export async function updateAdminUserStatus(token, id, isActive) {
  return request(`/api/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: { is_active: isActive },
    token,
  });
}

export async function deactivateAdminUser(token, id) {
  return request(`/api/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function updateAdminStudent(token, id, payload) {
  return request(`/api/v1/admin/students/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
    token,
  });
}

export async function deleteAdminStudentPermanent(token, id) {
  return request(`/api/v1/admin/students/permanent/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function getAdminMajors(token) {
  const data = await request('/api/v1/admin/majors', { token });
  return data;
}

export async function getAdminRfidCards(token) {
  const data = await request('/api/v1/admin/rfid-cards', { token });
  return data;
}

export async function createAdminRfidCard(token, payload) {
  return request('/api/v1/admin/rfid-cards', {
    method: 'POST',
    body: payload,
    token,
  });
}

export async function updateAdminRfidCard(token, id, payload) {
  return request(`/api/v1/admin/rfid-cards/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
    token,
  });
}

export async function deleteAdminRfidCardPermanent(token, id) {
  return request(`/api/v1/admin/rfid-cards/permanent/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function deleteAdminAttendance(token, id) {
  return request(`/api/v1/admin/attendance/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function deleteAdminStudentAttendance(token, personId) {
  return request(`/api/v1/admin/attendance/student/${encodeURIComponent(personId)}`, {
    method: 'DELETE',
    token,
  });
}