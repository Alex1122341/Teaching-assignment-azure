'use strict';

function sessionTimeKey(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) return null;
  return value.length === 5 ? value + ':00' : value;
}

function validSessionInterval(start, end) {
  const startKey = sessionTimeKey(start);
  const endKey = sessionTimeKey(end);
  return startKey !== null && endKey !== null && startKey < endKey;
}

module.exports = { sessionTimeKey, validSessionInterval };
