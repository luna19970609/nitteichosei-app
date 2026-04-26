import { getStore } from '@netlify/blobs';
import { customAlphabet } from 'nanoid';

const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const nanoidEvent = customAlphabet(alphabet, 10);
const nanoidResp = customAlphabet(alphabet, 8);

export function eventsStore() {
  return getStore({ name: 'nittei-events', consistency: 'strong' });
}

export const newEventId = () => nanoidEvent();
export const newResponseId = () => nanoidResp();

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
