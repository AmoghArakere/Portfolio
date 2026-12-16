import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import type { ActivityEntry, ActivityEntryType } from "@/data/activityLog";

type ActivityLogFile = {
  entries: ActivityEntry[];
};

const LOG_FILE = path.join(process.cwd(), "data", "activity-log.json");

/** Activity `date` is a calendar day; `createdAt` must not fall before that day (UTC). */
function activityDayStartUtc(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function createdAtForActivityDate(activityDate: string, now = new Date()): string {
  const dayStart = activityDayStartUtc(activityDate);
  return (now.getTime() < dayStart.getTime() ? dayStart : now).toISOString();
}

function normalizeEntry(entry: ActivityEntry): ActivityEntry {
  const createdAt = createdAtForActivityDate(entry.date, new Date(entry.createdAt));
  if (entry.createdAt === createdAt) return entry;
  return { ...entry, createdAt };
}

function normalizeLog(log: ActivityLogFile): ActivityLogFile {
  return { entries: log.entries.map(normalizeEntry) };
}

function emptyLog(): ActivityLogFile {
  return { entries: [] };
}

function parseLog(raw: string): ActivityLogFile {
  try {
    const parsed = JSON.parse(raw) as ActivityLogFile;
    if (!Array.isArray(parsed.entries)) return emptyLog();
    return normalizeLog(parsed);
  } catch {
    return emptyLog();
  }
}

async function readLocalLog(): Promise<ActivityLogFile> {
  try {
    const raw = await fs.readFile(LOG_FILE, "utf-8");
    return parseLog(raw);
  } catch {
    return emptyLog();
  }
}

async function writeLocalLog(log: ActivityLogFile) {
  await fs.mkdir(path.dirname(LOG_FILE), { recursive: true });
  await fs.writeFile(LOG_FILE, `${JSON.stringify(log, null, 2)}\n`, "utf-8");
}

async function readLog(): Promise<ActivityLogFile> {
  return readLocalLog();
}

async function persistLog(log: ActivityLogFile) {
  await writeLocalLog(log);
}

export async function getActivityEntries(): Promise<ActivityEntry[]> {
  const log = await readLog();
  return log.entries;
}

export async function getRecentActivityEntries(limit: number): Promise<ActivityEntry[]> {
  const entries = await getActivityEntries();
  return entries.slice(0, limit);
}

export type NewActivityEntry = {
  date: string;
  type: ActivityEntryType;
  title: string;
  detail?: string;
  url?: string;
};

export async function addActivityEntry(input: NewActivityEntry): Promise<ActivityEntry> {
  const log = await readLog();
  const entry: ActivityEntry = {
    id: randomUUID(),
    createdAt: createdAtForActivityDate(input.date),
    ...input,
  };

  log.entries.unshift(entry);
  await persistLog(log);
  return entry;
}

export async function deleteActivityEntry(id: string): Promise<boolean> {
  const log = await readLog();
  const nextEntries = log.entries.filter((entry) => entry.id !== id);
  if (nextEntries.length === log.entries.length) return false;

  await persistLog({ entries: nextEntries });
  return true;
}
