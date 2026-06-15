/**
 * 版本号工具函数 — Material ANSI 配色
 */

// Material 风格 ANSI 颜色码
export const C = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',        // Material Cyan 500
  green: '\x1b[32m',       // Material Green 500
  yellow: '\x1b[33m',      // Material Amber 700
  red: '\x1b[31m',         // Material Red 500
  magenta: '\x1b[35m',     // Material Deep Purple 300
  bgCyan: '\x1b[46m\x1b[30m',
  bgGreen: '\x1b[42m\x1b[30m',
  bgYellow: '\x1b[43m\x1b[30m',
} as const;

export type VersionPart = 'major' | 'minor' | 'patch';

/** semver 递增 */
export function bump(version: string, part: VersionPart = 'patch'): string {
  const parts = version.split('.').map(Number);
  switch (part) {
    case 'major':
      parts[0] = (parts[0] || 0) + 1;
      parts[1] = 0;
      parts[2] = 0;
      break;
    case 'minor':
      parts[1] = (parts[1] || 0) + 1;
      parts[2] = 0;
      break;
    case 'patch':
    default:
      parts[2] = (parts[2] || 0) + 1;
      break;
  }
  return parts.join('.');
}

/** 校验 semver 格式 */
export function isValidVersion(v: string): boolean {
  return /^\d+\.\d+\.\d+$/.test(v);
}
