'use strict';
const assert=require('node:assert/strict');

const retired=new Set([
 'approval-workflow.js','bulk-import-backup.js','bulk-import-controller.js',
 'bulk-import-core.js','bulk-import-firestore.js','bulk-import-ui.js',
 'derived-index-health.js','faculty-swap-handoff.js','faculty-swap-safe.js','index-maintenance.js'
]);

// Keep checking every historical blob elsewhere. This compares inventories; no other currently
// protected asset may disappear, and no retired asset may reappear.
function assertOnlyReviewedAssetsRetired(historical,current){
 const protectedNow=new Set(current);
 assert.deepEqual(historical.filter(file=>!protectedNow.has(file)).sort(),
                  historical.filter(file=>retired.has(file)).sort());
}

module.exports={retired,assertOnlyReviewedAssetsRetired};
