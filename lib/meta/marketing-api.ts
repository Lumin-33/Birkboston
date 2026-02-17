// lib/meta/marketing-api.ts
import fetch from 'node-fetch';
import type { RequestInit } from 'node-fetch';

type MetaApiOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: Record<string, any>;
};

export async function callMetaApi(
  endpoint: string,
  options: MetaApiOptions = {}
) {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) throw new Error('META_ACCESS_TOKEN missing');

  const url = `https://graph.facebook.com/v18.0${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };

  const config: RequestInit = {
    method: options.method || 'GET',
    headers,
  };

  if (options.body) {
    config.body = JSON.stringify(options.body);
  }

  const res = await fetch(url, config);
  const data = await res.json() as any;

  if (!res.ok) {
    console.error('[Meta API Error]', data);
    throw new Error(data.error?.message || 'Meta API error');
  }

  return data;
}