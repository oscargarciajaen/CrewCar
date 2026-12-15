import { clearStoredSession } from './perfil.js';

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function headersConToken(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function apiSearchUsers(token, search, fetchImpl = fetch) {
  const url = `/api/users${search ? `?search=${encodeURIComponent(search)}` : ''}`;
  const response = await fetchImpl(url, { headers: headersConToken(token) });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export async function apiSendFriendRequest(token, targetUserId, fetchImpl = fetch) {
  const response = await fetchImpl('/api/friends/request', {
    method: 'POST',
    headers: headersConToken(token),
    body: JSON.stringify({ targetUserId }),
  });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export async function apiGetFriends(token, fetchImpl = fetch) {
  const response = await fetchImpl('/api/friends', { headers: headersConToken(token) });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export async function apiGetNotifications(token, fetchImpl = fetch) {
  const response = await fetchImpl('/api/notifications', { headers: headersConToken(token) });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export async function apiRespondNotification(token, notificationId, action, fetchImpl = fetch) {
  const response = await fetchImpl(`/api/notifications/${notificationId}/respond`, {
    method: 'PATCH',
    headers: headersConToken(token),
    body: JSON.stringify({ action }),
  });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export function handleSessionExpired() {
  clearStoredSession();
  window.location.replace('login.html');
}
