# Lab/DVM staffing drafts in Teaching Assignments

## Using the draft

Open Teaching Assignments, choose the academic year and load the Lab/DVM work queue. Each proposed person has a PAWS name, an editable teaching role, an availability result and projected DOE. The original source label and status stay visible as evidence. The Assigned list and Working DOE show what was already confirmed.

- **Review & assign** starts with distinct eligible exact or reviewed matches for a new draft. A unique LAB Primary or Secondary role can be suggested. A source status such as Finalized never sets the role. Check ambiguous names, roles and staffing counts individually. People listed by the source cannot establish a missing required count.
- **Resume draft** keeps saved changes, including a deliberately empty list. An empty draft can still show the source preview on its queue card. Use **Add suggested Faculty** to bring the suggestions into the editor. Find, replace, add or remove one person at a time. Check the PAWS reference and role on each row.
- Changes autosave only the draft. Check the save status before leaving. An unavailable preview, incomplete schedule or unresolved conflict prevents confirmation. Review the reason beside the affected name. When a fresh read is cooling down, wait the displayed time and retry without reloading.
- **Save assignment & Working DOE** is the explicit confirmation. A partial confirmed list leaves the outstanding places in To Do. Review any changed source or calculation before saving again. Publishing, switching calendars and sending data to another system are outside this action.

## What the preview measures

The server resolves the source version, PAWS reference, eligibility on that date and annual rules. It calculates with the same per-person inputs used for confirmation. Recorded hours, including zero, belong to the matching person and role. A change requiring calendar review cannot move another person's recorded credit. Missing evidence stays unknown.

The change is relative to the current Working list for this session, otherwise to its matching PAWS calendar entries. The comparison counts each replaced entry once and shows the effect of removals. Other sessions at the same time still count as conflicts. The preview has no effect on annual DOE records.

The two-hour synthetic LAB test uses 0.21 and 0.19 per hour. A Primary and B Secondary project 0.4200 and 0.3800. After the roles switch the two credits follow the roles, while the total remains 0.8000. The tests compare by Faculty ID through reopen and confirmation. These rates belong to the fixture. Deployed calculations use the active Rule Book.

## Verification and release boundary

Use only disposable synthetic data. Run the draft service and authorization tests, the desktop and mobile suite and the full business-schema SQL workflow. Verify read-only preview, source revision and schedule changes, pending and approved leave, existing sessions, unavailable inputs, failed storage, lost replies, receipt replay and unchanged annual credit. Check conflicts again at confirmation, including requests from an older client.

- `node --test server/test/dvm-working-draft.test.js server/test/dvm-working-api.test.js`
- With the browser driver configured as in Beta Build, run `node --test --test-concurrency=1 tests/dvm-working-browser.test.js`.
- Run `server/test/dvm-working-business.ps1` only on its disposable SQL Server runner. It provisions its own isolated schema.
- Verify the complete Beta Build and both repository and artifact freezes, including the new draft module.

Coordinate the API and web release separately. Update the API first and verify the new read-only preview with synthetic data before rolling out the web assets. The previous UI still uses explicit confirmation with fresh checks. The new UI cannot confirm against an older API without a usable preview. If a package rollback is necessary, restore the prior UI first and then the matching prior API. Retain all business history. This change needs no migration or grant.
