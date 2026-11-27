/**
 * Discord Simulator Logic
 */

import { sanitizeAvatarUrl, escapeHtmlAttr, getDefaultAvatarUrl } from './sanitize.js';

export function createSimulator(container) {
  container.innerHTML = `
    <div class="Voice_voiceContainer voice_container">
      <ul class="Voice_voiceStates voice_states" id="simulator-list">
        <!-- Injected via state -->
      </ul>
    </div>
  `;
}

export function updateSimulator(users) {
  const list = document.getElementById('simulator-list');
  if (!list) return;

  list.innerHTML = users.map((user, index) => {
    const defaultName = user.name || `User ${index + 1}`;
    const displayName = user.displayName && user.displayName.trim() !== '' ? user.displayName : defaultName;
    const safeAvatarUrl = sanitizeAvatarUrl(user.avatarUrl);
    const avatarSrc = safeAvatarUrl
      ? (safeAvatarUrl.includes('#id=') ? safeAvatarUrl : `${safeAvatarUrl}#id=${user.id}`)
      : `${getDefaultAvatarUrl(user.id)}#id=${user.id}`;
    return `
      <li class="Voice_voiceState voice_state" data-userid="${escapeHtmlAttr(user.id)}">
        <span class="metadata">${escapeHtmlText(user.id)}</span>
        <img class="Voice_avatar voice_avatar" src="${escapeHtmlAttr(avatarSrc)}" />
        <div class="Voice_user voice_username">
          <span class="Voice_name">${escapeHtmlText(displayName)}</span>
        </div>
      </li>
    `;
  }).join('');
}

export function setSpeaking(userId, isSpeaking) {
  const node = document.querySelector(`#simulator-list [data-userid="${escapeCssString(userId)}"]`);
  if (node) {
    const avatar = node.querySelector('.Voice_avatar');
    if (avatar) {
      if (isSpeaking) {
        node.classList.add('wrapper_speaking');
        avatar.classList.add('Voice_avatarSpeaking');
      } else {
        node.classList.remove('wrapper_speaking');
        avatar.classList.remove('Voice_avatarSpeaking');
      }
    }
  }
}

function escapeHtmlText(value) {
  return escapeHtmlAttr(value).replace(/'/g, '&#39;');
}

function escapeCssString(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function toggleMetadata(force) {
  const list = document.getElementById('simulator-list');
  if (list) {
    list.classList.toggle('show-metadata', force);
  }
}
