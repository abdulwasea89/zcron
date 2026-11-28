import assert from 'node:assert/strict';
import test from 'node:test';
import { friendlyError, safeDetail, userMessage } from '../src/lib/errors.ts';

const SERVER = 'Something went wrong on our side. Please try again in a moment.';

test('server errors never show their raw text', () => {
  assert.equal(friendlyError(500, { detail: '<html><body>Internal Server Error</body></html>' }), SERVER);
  assert.equal(friendlyError(502, { detail: 'Failed to proxy http://localhost:8000/api/v1/members ECONNREFUSED' }), SERVER);
  assert.equal(friendlyError(503, null), SERVER);
});

test('endpoints, hosts, stack traces and internals are replaced', () => {
  for (const detail of [
    'POST /api/v1/leads rejected',
    'see https://errors.pydantic.dev/2.9/v/missing',
    'connect ECONNREFUSED 127.0.0.1:8000',
    'sqlalchemy.exc.IntegrityError: UNIQUE constraint failed',
    'Traceback (most recent call last): File "app/main.py", line 10',
    'Request failed (400)',
  ]) {
    const out = friendlyError(400, { detail });
    assert.ok(!out.includes(detail), `leaked: ${detail}`);
  }
});

test('framework defaults become guidance', () => {
  assert.match(friendlyError(404, { detail: 'Not Found' }), /couldn't find/);
  assert.match(friendlyError(405, { detail: 'Method Not Allowed' }), /isn't available/);
});

test('clean domain messages are kept', () => {
  assert.equal(friendlyError(401, { detail: 'Invalid credentials.' }), 'Invalid credentials.');
  assert.equal(friendlyError(404, { detail: 'Member not found.' }), 'Member not found.');
  assert.equal(friendlyError(409, { detail: 'The 10:30 class is full.' }), 'The 10:30 class is full.');
});

test('validation errors read like sentences, without internal paths', () => {
  const out = friendlyError(422, { detail: [
    { loc: ['body', 'full_name'], msg: 'Field required' },
    { loc: ['body', 'email'], msg: 'value is not a valid email address' },
  ] });
  assert.equal(out, 'Full name is required; Email: value is not a valid email address');
  assert.ok(!out.includes('body'));
});

test('caught errors: network, parse and code bugs get friendly text', () => {
  assert.match(userMessage(new TypeError('Failed to fetch')), /couldn't reach/);
  assert.equal(userMessage(new SyntaxError('Unexpected token \'<\', "<!DOCTYPE "... is not valid JSON'), 'Could not log in.'), 'Could not log in.');
  assert.equal(userMessage(new TypeError("Cannot read properties of undefined (reading 'id')"), 'Could not load.'), 'Could not load.');
  assert.equal(userMessage(new Error('Enter your invite code.')), 'Enter your invite code.');
  assert.equal(safeDetail({ detail: 'Error at /api/v1/auth/login' }, 'Login failed.'), 'Login failed.');
});

test('mobile: tunnel pages and React Native network errors are hidden', () => {
  assert.match(friendlyError(404, { detail: 'Tunnel abc.ngrok-free.app not found ERR_NGROK_3200' }), /couldn't find/);
  assert.match(userMessage(new TypeError('Network request failed')), /couldn't reach/);
});
