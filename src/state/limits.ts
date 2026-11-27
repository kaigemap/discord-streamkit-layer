export const LIMITS = {
  avatarSize: [24, 320],
  radius: [0, 50],
  gap: [0, 120],
  fontSize: [8, 48],
  outline: [0, 10],
  textShadow: [0, 24],
  nameShadow: [0, 40],
  nameBgOpacity: [0, 100],
  guests: [0, 8],
  members: [0, 40]
} as const;

export const NAME_MAX = 64;
export const ID_MAX = 25;
/** 画像を縮小したあとの data URL の上限（文字数）。CSS に埋め込むので小さく保つ */
export const AVATAR_MAX_LENGTH = 120_000;
/** 設定ファイルや URL 欄から受け取る avatar の上限 */
export const AVATAR_IMPORT_MAX_LENGTH = 400_000;
export const FILE_MAX_BYTES = 8 * 1024 * 1024;
