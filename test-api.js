#!/usr/bin/env node

/* Quick API Test Script
   Run this with: node test-api.js
   Tests all backend endpoints to verify they're working
*/

const API_BASE = 'http://localhost:3000/api';

async function test(name, endpoint, method = 'GET', body = null) {
  try {
    const options = {
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(endpoint, options);
    const data = await res.json();
    
    console.log(`✓ ${name}`);
    console.log(`  Endpoint: ${endpoint}`);
    console.log(`  Status: ${res.status}`);
    console.log(`  Response: ${JSON.stringify(data).substring(0, 100)}...`);
    console.log('');
  } catch (err) {
    console.log(`✗ ${name}`);
    console.log(`  Error: ${err.message}`);
    console.log('');
  }
}

async function runTests() {
  console.log('🧪 Travelix Backend API Tests\n');
  console.log('Make sure the server is running: npm start\n');

  // Test GET endpoints
  await test('GET /api/offers', `${API_BASE}/offers`);
  await test('GET /api/blog', `${API_BASE}/blog`);
  await test('GET /api/blog/1', `${API_BASE}/blog/1`);
  await test('GET /api/listings', `${API_BASE}/listings`);
  await test('GET /api/listings/1', `${API_BASE}/listings/1`);
  await test('GET /api/testimonials', `${API_BASE}/testimonials`);
  await test('GET /api/about', `${API_BASE}/about`);

  // Test POST endpoint
  await test(
    'POST /api/contact',
    `${API_BASE}/contact`,
    'POST',
    {
      name: 'Test User',
      email: 'test@example.com',
      subject: 'API Test',
      message: 'This is a test message from the test script.'
    }
  );

  console.log('✅ All tests completed!');
  console.log('Check data/contacts.json to see if the test message was saved.');
}

runTests();
