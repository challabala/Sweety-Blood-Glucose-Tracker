import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeApiBaseUrl } from '../src/api/normalizeApiBaseUrl.js';

describe('API base URL configuration', () => {
  it('adds the API prefix when given the backend origin', () => {
    assert.equal(
      normalizeApiBaseUrl('https://sweety-blood-glucose-tracker-9dxo.onrender.com'),
      'https://sweety-blood-glucose-tracker-9dxo.onrender.com/api'
    );
  });

  it('keeps an existing API prefix exactly once', () => {
    assert.equal(
      normalizeApiBaseUrl('https://api.example.com/api/'),
      'https://api.example.com/api'
    );
    assert.equal(
      normalizeApiBaseUrl('https://api.example.com/api/api'),
      'https://api.example.com/api'
    );
  });
});
