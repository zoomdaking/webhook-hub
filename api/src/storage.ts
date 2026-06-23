import fs from 'fs/promises';
import path from 'path';
import { Event, Source } from './types.js';

const DATA_DIR = path.join(process.cwd(), 'data');
const SOURCES_FILE = path.join(DATA_DIR, 'sources.json');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');
let writeLock = false;

async function initStorage() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(SOURCES_FILE, JSON.stringify({}), { flag: 'wx' }).catch(() => {});
    await fs.writeFile(EVENTS_FILE, JSON.stringify([]), { flag: 'wx' }).catch(() => {});
  } catch (error) {}
}

export async function getSources(): Promise<Record<string, Source>> {
  const data = await fs.readFile(SOURCES_FILE, 'utf-8');
  return JSON.parse(data);
}

export async function saveSource(source: Source): Promise<void> {
  const sources = await getSources();
  sources[source.id] = source;
  await fs.writeFile(SOURCES_FILE, JSON.stringify(sources, null, 2));
}

export async function getSource(id: string): Promise<Source | null> {
  const sources = await getSources();
  return sources[id] || null;
}

export async function getEvents(): Promise<Event[]> {
  const data = await fs.readFile(EVENTS_FILE, 'utf-8');
  return JSON.parse(data);
}

export async function saveEvent(event: Event): Promise<void> {
  while (writeLock) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  writeLock = true;
  try {
    const events = await getEvents();
    events.push(event);
    await fs.writeFile(EVENTS_FILE, JSON.stringify(events, null, 2));
  } finally {
    writeLock = false;
  }
}

export async function updateEvent(eventId: string, updater: (event: Event) => Event): Promise<Event | null> {
  while (writeLock) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  writeLock = true;
  try {
    const events = await getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index === -1) return null;
    events[index] = updater(events[index]);
    await fs.writeFile(EVENTS_FILE, JSON.stringify(events, null, 2));
    return events[index];
  } finally {
    writeLock = false;
  }
}

export async function getEvent(id: string): Promise<Event | null> {
  const events = await getEvents();
  return events.find(e => e.id === id) || null;
}

initStorage();
