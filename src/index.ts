#!/usr/bin/env node
/**
 * up-pkg — 版本号自动升级 CLI
 *
 * 用法: npx up-pkg  或  node dist/index.js
 * 功能:
 *   1) 自动递增 patch 版本号 (+1)
 *   2) 手动输入指定版本号
 *   3) 保持当前版本不变
 * 自动同步: package.json version + .build-new-version 标记文件
 */

import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import { createInterface } from 'readline';
import { fileURLToPath } from 'url';
import { bump, isValidVersion, C } from './version.js';

// ─── 类型 ────────────────────────────────────────────

export interface PackageJson {
  version: string;
  [key: string]: unknown;
}

// ─── 文件工具 ────────────────────────────────────────

export function resolveRoot(): string {
  return process.env.PWD || process.cwd();
}

export function readPackage(root: string): PackageJson | null {
  const pkgPath = join(root, 'package.json');
  if (!existsSync(pkgPath)) return null;
  return JSON.parse(readFileSync(pkgPath, 'utf8'));
}

export function writePackageVersion(root: string, version: string): void {
  const pkgPath = join(root, 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as PackageJson;
  const oldVersion = pkg.version;

  if (version === oldVersion) {
    console.log(`\n${C.yellow}版本号未变化${C.reset}`);
    return;
  }

  pkg.version = version;
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

  // 标记文件
  const tagFile = join(root, '.build-new-version');
  if (existsSync(tagFile)) unlinkSync(tagFile);
  writeFileSync(tagFile, version, 'utf8');

  console.log(`\n${C.green}版本号已更新: ${C.bright}${oldVersion}${C.reset}${C.green} → ${C.bright}${version}${C.reset}`);
}

function clearTagFile(root: string): void {
  const tagFile = join(root, '.build-new-version');
  if (existsSync(tagFile)) unlinkSync(tagFile);
}

// ─── CLI 交互 ────────────────────────────────────────

function printMenu(currentVersion: string): void {
  const nextPatch = bump(currentVersion);

  console.log(`${C.dim}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${C.reset}`);
  console.log(`  ${C.cyan}当前版本${C.reset}:  ${C.bgCyan} ${currentVersion} ${C.reset}`);
  console.log(`${C.dim}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${C.reset}`);
  console.log('');
  console.log(`  ${C.green}▲${C.reset}  1) 自动增加版本号 (+1)  ${C.dim}→ ${nextPatch}${C.reset}`);
  console.log(`  ${C.yellow}✎${C.reset}  2) 手动输入版本号`);
  console.log(`  ${C.dim}○${C.reset}  3) 保持当前版本不变`);
  console.log('');
}

function runCLI(): void {
  const root = resolveRoot();
  const pkg = readPackage(root);

  if (!pkg) {
    console.error(`${C.red}错误: 未找到 ${join(root, 'package.json')}${C.reset}`);
    console.error('请在包含 package.json 的项目根目录下运行');
    process.exit(1);
  }

  const currentVersion = pkg.version;
  clearTagFile(root);
  printMenu(currentVersion);

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const nextPatch = bump(currentVersion);

  rl.question(`请选择 [${C.green}1${C.reset}/${C.yellow}2${C.reset}/${C.dim}3${C.reset}]: `, (answer) => {
    const choice = answer.trim();

    if (choice === '1') {
      writePackageVersion(root, nextPatch);
      rl.close();
    } else if (choice === '2') {
      rl.question(`请输入新版本号 (当前 ${C.bgCyan} ${currentVersion} ${C.reset}): `, (input) => {
        const v = input.trim();
        if (!v) {
          console.log(`\n${C.yellow}未输入版本号，保持 ${currentVersion}${C.reset}`);
        } else if (!isValidVersion(v)) {
          console.log(`\n${C.red}版本号格式错误，应为 x.x.x${C.reset}`);
        } else {
          writePackageVersion(root, v);
        }
        rl.close();
      });
    } else if (choice === '3') {
      console.log(`\n${C.dim}保持当前版本 ${currentVersion} 不变${C.reset}`);
      rl.close();
    } else {
      console.log(`\n${C.yellow}无效选择，保持当前版本 ${currentVersion}${C.reset}`);
      rl.close();
    }
  });
}

// ─── 非交互模式（--bump / --auto）────────────────────

function runAutoBump(): void {
  const root = resolveRoot();
  const pkg = readPackage(root);
  if (!pkg) {
    console.error(`${C.red}错误: 未找到 package.json${C.reset}`);
    process.exit(1);
  }
  clearTagFile(root);
  const newVersion = bump(pkg.version);
  writePackageVersion(root, newVersion);
}

// ─── 入口分发 ────────────────────────────────────────

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const flag = process.argv[2];
  if (flag === '--bump' || flag === '--auto' || flag === '-b') {
    runAutoBump();
  } else {
    runCLI();
  }
}
