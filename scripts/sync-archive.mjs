#!/usr/bin/env node
/**
 * Refresh the local static snapshot from the public archive behind nv-pu-sa.pages.dev.
 * The site's own /data/archive.json currently contains a template example, so the
 * archive's public CDN copy is the default source. Override with:
 *   NVPUSA_SOURCE_ARCHIVE=... NVPUSA_SOURCE_MEDIA=... npm run sync:archive
 */
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const ARCHIVE_URL =
  process.env.NVPUSA_SOURCE_ARCHIVE || 'https://img.boomboom.nyc.mn/data/archive.json';
const MEDIA_BASE = (
  process.env.NVPUSA_SOURCE_MEDIA || 'https://img.boomboom.nyc.mn/'
).replace(/\/+$/, '');
const CONCURRENCY = Math.max(1, Math.min(Number(process.env.NVPUSA_SYNC_CONCURRENCY) || 10, 24));
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function safeMediaDest(folder, id, extension) {
  const safeId = String(id ?? '').trim();
  if (!SAFE_ID_PATTERN.test(safeId)) return null;
  const baseDir = path.resolve(PUBLIC, 'media', folder);
  const dest = path.resolve(baseDir, `${safeId}${extension}`);
  if (!dest.startsWith(`${baseDir}${path.sep}`)) return null;
  return { dest, relative: `/media/${folder}/${safeId}${extension}` };
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

function mediaKey(rawUrl) {
  if (!rawUrl || !String(rawUrl).includes('/api/media')) return '';
  try {
    return new URL(String(rawUrl), 'https://nvpusa.local').searchParams.get('key') || '';
  } catch {
    return '';
  }
}

async function runPool(items, worker, concurrency = CONCURRENCY) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
}

async function download(job) {
  if (await exists(job.dest)) return 'skip';
  try {
    const response = await fetch(job.url, { signal: AbortSignal.timeout(25_000) });
    const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!response.ok || !ALLOWED_IMAGE_TYPES.has(contentType)) {
      return 'missing';
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 100) return 'missing';
    await mkdir(path.dirname(job.dest), { recursive: true });
    await writeFile(job.dest, buffer);
    return 'downloaded';
  } catch {
    return 'missing';
  }
}

async function main() {
  console.log(`→ fetching archive: ${ARCHIVE_URL}`);
  const response = await fetch(ARCHIVE_URL, { signal: AbortSignal.timeout(45_000) });
  if (!response.ok) throw new Error(`archive request failed: HTTP ${response.status}`);
  const archive = await response.json();
  if (!Array.isArray(archive) || archive.length === 0) {
    throw new Error('archive response is not a non-empty array');
  }

  const previousFile = path.join(PUBLIC, 'data', 'creators.json');
  let previous = [];
  try {
    previous = JSON.parse(await readFile(previousFile, 'utf8'));
  } catch {
    // First sync: no previous snapshot to compare against.
  }
  if (
    Array.isArray(previous) &&
    previous.length > 0 &&
    archive.length < previous.length * 0.7 &&
    process.env.NVPUSA_ALLOW_SHRINK !== '1'
  ) {
    throw new Error(
      `archive shrank unexpectedly: ${previous.length} -> ${archive.length}; refusing to overwrite (set NVPUSA_ALLOW_SHRINK=1 to override)`,
    );
  }

  await mkdir(path.join(PUBLIC, 'media', 'avatars'), { recursive: true });
  await mkdir(path.join(PUBLIC, 'media', 'covers'), { recursive: true });
  await mkdir(path.join(PUBLIC, 'data'), { recursive: true });

  const jobs = [];
  for (const user of archive) {
    if (!user.id) continue;
    for (const [field, folder] of [
      ['avatar_url', 'avatars'],
      ['cover_url', 'covers'],
    ]) {
      const key = mediaKey(user[field]);
      if (!key) continue;
      const extension = key.toLowerCase().endsWith('.png') ? '.png' : '.jpg';
      const target = safeMediaDest(folder, user.id, extension);
      if (!target) {
        console.warn(`  skipping unsafe creator id for media: ${String(user.id)}`);
        continue;
      }
      const encodedKey = key.split('/').map(encodeURIComponent).join('/');
      jobs.push({
        url: `${MEDIA_BASE}/${encodedKey}`,
        dest: target.dest,
        relative: target.relative,
      });
    }
  }

  const counts = { skip: 0, downloaded: 0, missing: 0 };
  let finished = 0;
  await runPool(jobs, async (job) => {
    const result = await download(job);
    counts[result] += 1;
    finished += 1;
    if (finished % 300 === 0 || finished === jobs.length) {
      console.log(`  media ${finished}/${jobs.length}`, counts);
    }
  });

  const mediaByOwner = new Map();
  for (const job of jobs) {
    const [folder, name] = job.relative.replace('/media/', '').split('/');
    const id = name.replace(/\.(jpg|png)$/, '');
    const entry = mediaByOwner.get(id) || {};
    if (await exists(job.dest)) entry[folder] = job.relative;
    mediaByOwner.set(id, entry);
  }

  const creators = [];
  for (const user of archive) {
    if (!user.id) continue;
    const media = mediaByOwner.get(String(user.id)) || {};
    creators.push({
      id: String(user.id),
      handle: user.screen_name || '',
      name: user.name || user.screen_name || '未命名',
      avatar: media.avatars || '',
      cover: media.covers || '',
      followers: Number(user.followers_count || 0),
      bio: String(user.description || '').trim(),
      verified: Boolean(user.verified),
      backedUpAt: user.backed_up_at || '',
      syncedAt: user.last_synced_at || '',
      status: Number(user.is_suspended || 0),
      clicks: Number(user.total_clicks || 0),
      clicksCard: Number(user.clicks_card || 0),
      clicksTimeline: Number(user.clicks_timeline || 0),
      clicksPick: Number(user.clicks_roulette || 0),
    });
  }

  const dates = creators.flatMap((item) => [item.backedUpAt, item.syncedAt]).filter(Boolean);
  const meta = {
    snapshotAt: dates.sort().at(-1) || '',
    total: creators.length,
    active: creators.filter((item) => item.status === 0).length,
    verified: creators.filter((item) => item.verified).length,
    graveyard: creators.filter((item) => item.status !== 0).length,
    withCovers: creators.filter((item) => item.cover).length,
    withAvatars: creators.filter((item) => item.avatar).length,
    source: 'nv-pu-sa.pages.dev public archive (static snapshot)',
  };

  const previousById = new Map(
    (Array.isArray(previous) ? previous : []).map((item) => [String(item.id), item]),
  );
  const nextIds = new Set(creators.map((item) => item.id));
  const added = [...nextIds].filter((id) => !previousById.has(id)).length;
  const removed = [...previousById.keys()].filter((id) => !nextIds.has(id)).length;
  const changed = creators.filter(
    (item) => previousById.has(item.id) && JSON.stringify(previousById.get(item.id)) !== JSON.stringify(item),
  ).length;
  console.log(`  creators: +${added} -${removed} ~${changed} = ${creators.length}`);

  await writeFile(
    path.join(PUBLIC, 'data', 'creators.json'),
    JSON.stringify(creators),
    'utf8',
  );
  await writeFile(
    path.join(PUBLIC, 'data', 'meta.json'),
    `${JSON.stringify(meta, null, 2)}\n`,
    'utf8',
  );
  console.log('✓ archive synced', meta);
  console.log('  next: npm run build');
}

main().catch((error) => {
  console.error('sync failed:', error.message);
  process.exitCode = 1;
});
