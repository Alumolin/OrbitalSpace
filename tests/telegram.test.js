import test from 'node:test';
import assert from 'node:assert/strict';
import { MINI_APP_URL, telegramShareUrl } from '../src/telegram.js';

test('share URL preserves the Mini App deep link and multilingual text',()=>{
  const text='🪐 Планетарий / Planetarium & space';
  const link=new URL(telegramShareUrl(text));
  assert.equal(link.origin+link.pathname,'https://t.me/share/url');
  assert.equal(link.searchParams.get('url'),MINI_APP_URL);
  assert.equal(link.searchParams.get('text'),text);
});
