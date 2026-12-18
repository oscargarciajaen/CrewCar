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

export async function apiDeleteFriend(token, userId, fetchImpl = fetch) {
  const response = await fetchImpl(`/api/friends/${userId}`, {
    method: 'DELETE',
    headers: headersConToken(token),
  });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export function showConfirmModal(message, onAccept, onCancel) {
  const backdrop = document.getElementById('confirm-modal-backdrop');
  const messageEl = document.getElementById('confirm-modal-message');
  const btnAccept = document.getElementById('confirm-modal-accept');
  const btnCancel = document.getElementById('confirm-modal-cancel');

  if (!backdrop || !messageEl || !btnAccept || !btnCancel) {
    console.error('Elementos del modal de confirmación no encontrados');
    return;
  }

  messageEl.textContent = message;

  const cleanup = () => {
    backdrop.hidden = true;
    btnAccept.removeEventListener('click', onAcceptHandler);
    btnCancel.removeEventListener('click', onCancelHandler);
    document.body.classList.remove('modal-open');
  };

  const onAcceptHandler = () => {
    cleanup();
    onAccept();
  };

  const onCancelHandler = () => {
    cleanup();
    if (onCancel) onCancel();
  };

  btnAccept.addEventListener('click', onAcceptHandler);
  btnCancel.addEventListener('click', onCancelHandler);

  backdrop.hidden = false;
  document.body.classList.add('modal-open');
}

export function handleSessionExpired() {
  clearStoredSession();
  window.location.replace('login.html');
}
