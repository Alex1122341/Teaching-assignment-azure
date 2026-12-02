'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { createSupportService } = require('../src/support/support-service');
const { createDataApi } = require('../src/data/data-api');

const faculty = { uid: 'faculty-fixture', name: 'Faculty, Test', role: 'faculty' };
const entitledOwner = {
  firebaseUid: 'reviewed-owner',
  displayName: 'Owner, Test',
  baseRole: 'adfa_general',
  active: true,
  mustChangePassword: false,
  developerSupportEnabled: true
};

function supportFor(profile, verifiedUid = profile.firebaseUid) {
  return createSupportService({
    async verifyToken(token) {
      assert.equal(token, 'firebase-token');
      return { uid: verifiedUid };
    },
    async findUser(uid) {
      assert.equal(uid, verifiedUid);
      return profile;
    },
    db: {
      async query(sql) {
        if (sql.includes('FROM paws.UserProfile')) return [faculty];
        if (sql.includes('FROM paws.SupportOperation')) return [];
        assert.fail('Unexpected query');
      }
    }
  });
}

test('an active Owner with an explicit Developer Support grant can list Faculty', async () => {
  const support = supportFor(entitledOwner);
  const reply = await support.handle(new Request('https://paws.example/api/v1/support', {
    headers: { authorization: 'Bearer firebase-token' }
  }));

  assert.equal(reply.status, 200);
  assert.equal(reply.jsonBody.actor.role, 'adfa_general');
  assert.deepEqual(reply.jsonBody.accounts, [faculty]);
});

test('the signed-in profile retains the Owner role and exposes the Support grant', async () => {
  const api = createDataApi({
    verifyToken: supportFor(entitledOwner).verify,
    findUser: async () => entitledOwner
  });

  const reply = await api.currentUser('firebase-token');

  assert.equal(reply.status, 200);
  assert.equal(reply.body.profile.role, 'adfa_general');
  assert.equal(reply.body.profile.canUseDeveloperSupport, true);
});

test('Support rejects an ungranted Owner, a demoted Owner, and a different verified UID', async () => {
  const request = new Request('https://paws.example/api/v1/support', {
    headers: { authorization: 'Bearer firebase-token' }
  });
  for (const support of [
    supportFor({ ...entitledOwner, developerSupportEnabled: false }),
    supportFor({ ...entitledOwner, baseRole: 'adfa_regular' }),
    supportFor(entitledOwner, 'REVIEWED-OWNER')
  ]) {
    const reply = await support.handle(request);
    assert.equal(reply.status, 403);
    assert.equal(reply.jsonBody.error.code, 'DEVELOPER_REQUIRED');
  }
});

test('the named Developer still has Support access without an Owner grant', async () => {
  const support = supportFor({
    ...entitledOwner,
    firebaseUid: 'named-developer',
    baseRole: 'developer',
    developerSupportEnabled: false
  });

  const reply = await support.handle(new Request('https://paws.example/api/v1/support', {
    headers: { authorization: 'Bearer firebase-token' }
  }));

  assert.equal(reply.status, 200);
  assert.equal(reply.jsonBody.actor.role, 'developer');
});
