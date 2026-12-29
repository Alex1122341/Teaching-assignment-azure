'use strict';

const { resolveSqlDriver, parseBooleanFlag, buildSqlConnectionConfig, createSqlConnection } = require('../data/sql-connection');
const { createSqlUserRepository } = require('../data/sql-user-repository');
const { createSqlSessionRepository } = require('../data/sql-session-repository');
const { createSqlDashboardRepository } = require('../data/sql-dashboard-repository');
const { createSqlFacultyAdminRepository } = require('../data/sql-faculty-admin-repository');
const { createSqlAfcSpecialLeaveRepository } = require('../data/sql-afc-special-leave-repository');
const { createSqlDoeTargetRepository } = require('../data/sql-doe-target-repository');
const { createSqlAfcWriteRepository } = require('../data/sql-afc-write-repository');
const { createSqlAfcRequestRepository } = require('../data/sql-afc-request-repository');
const { createSqlAfcApprovalRepository } = require('../data/sql-afc-approval-repository');
const { createSqlAfcArtifactRepository } = require('../data/sql-afc-artifact-repository');
const { createAfcRequestApi } = require('../afc/afc-request-api');
const { createAfcApprovalApi } = require('../afc/afc-approval-api');
const { createAfcApprovedArtifactApi } = require('../afc/afc-approved-artifact-api');
const { createDataApi } = require('../data/data-api');
const { createDashboardApi } = require('../data/dashboard-api');
const { createSwaFunctions } = require('./swa-functions');
const { createSwapApi } = require('../swap/swap-api');
const { createSqlSwapRepository } = require('../data/sql-swap-repository');
const { createSwapFunctions } = require('./swa-swap-functions');
const { createDashboardFunctions } = require('./swa-dashboard-functions');
const { createTraineeApi } = require('../trainees/trainee-api');
const { createSqlTraineeRepository } = require('../data/sql-trainee-repository');
const { createAfcRequestFunctions } = require('./swa-afc-request-functions');
const { createSwaAfcArtifactFunctions } = require('./swa-afc-artifact-functions');
const { createFirebaseVerifier } = require('../auth/firebase-admin');
const { createFirebaseSqlAuth } = require('../auth/firebase-sql-auth');
const { createWriteGates } = require('../data/write-gates');
const { createSqlTeachingAssignmentWorkflowRepository } = require('../data/sql-teaching-assignment-workflow-repository');
const { createTeachingAssignmentApi } = require('../teaching-assignment/teaching-assignment-api');
const { createTeachingAssignmentFunctions } = require('./swa-teaching-assignment-functions');
const { createSqlDoeEngineRepository } = require('../data/sql-doe-engine-repository');
const { createSqlDoeWorksheetRepository } = require('../data/sql-doe-worksheet-repository');
const { createSqlDoeAssignmentRepository } = require('../data/sql-doe-assignment-repository');
const { createSqlManualDoeRepository } = require('../data/sql-manual-doe-repository');
const { createManualDoeService } = require('../doe/manual-doe-service');
const { createSqlDoeTargetOverrideRepository } = require('../data/sql-doe-target-override-repository');
const { createSqlDoePolicyRepository } = require('../data/sql-doe-policy-repository');
const { createDoeCalculationService } = require('../doe/doe-calculation-service');
const { createDoeSessionService } = require('../doe/doe-session-service');
const { createWorksheetService } = require('../doe/doe-worksheet-service');
const { createDoeAssignmentService } = require('../doe/doe-assignment-service');
const { createDoeTargetOverrideService } = require('../doe/doe-target-override-service');
const { createDoePolicyService } = require('../doe/doe-policy-service');
const { createDoeWorkflowPreviewService } = require('../doe/doe-workflow-preview-service');
const { createDoeApi } = require('../doe/doe-api');
const { createDoeFunctions } = require('./swa-doe-functions');
const { createSupportService } = require('../support/support-service');
const {createCalendarActivityApi}=require('../calendar/calendar-activity-api');
const {createCccScheduleApi}=require('../ccc/ccc-schedule-api');
const {createSqlCccScheduleRepository}=require('../data/sql-ccc-schedule-repository');
const {createCccScheduleFunctions}=require('./swa-ccc-schedule-functions');
const {createLeadershipDirectoryApi}=require('../roles/leadership-directory-api');
const {createSqlLeadershipDirectoryRepository}=require('../data/sql-leadership-directory-repository');
const {createLeadershipDirectoryFunctions,PATH:LEADERSHIP_DIRECTORY_PATH}=require('./swa-leadership-directory-functions');
const {createSqlCalendarActivityRepository}=require('../data/sql-calendar-activity-repository');
const {createCalendarActivityFunctions}=require('./swa-calendar-activity-functions');
const {createDvmCalendar,createFirestoreSnapshot,PATH:DVM_CALENDAR_PATH}=require('../calendar/dvm-calendar-api');
const {createDvmWorkingRoute,PATH:DVM_WORKING_PATH}=require('../teaching-assignment/dvm-working-api');
const {createDvmWorking}=require('../teaching-assignment/dvm-working');
const {createSqlDvmWorkingRepository}=require('../data/sql-dvm-working-repository');
const {createSchedulingTaskApi}=require('../scheduling/scheduling-task-api');
const {createSqlSchedulingTaskRepository}=require('../data/sql-scheduling-task-repository');
const {createSchedulingTaskFunctions}=require('./swa-scheduling-task-functions');
const {createFacultyAvailabilityApi}=require('../availability/faculty-availability-api');
const {createSqlFacultyAvailabilityRepository}=require('../data/sql-faculty-availability-repository');
const {createFacultyAvailabilityFunctions}=require('./swa-faculty-availability-functions');
const {createChangeHistoryApi}=require('../history/change-history-api');
const {createSqlChangeHistoryRepository}=require('../data/sql-change-history-repository');
const {createChangeHistoryFunctions}=require('./swa-change-history-functions');
const {createReportApi}=require('../reports/report-api');
const {createReportSources}=require('../reports/report-sources');
const {createReportFunctions}=require('./swa-report-functions');
const {createAfcFormApi}=require('../afc/afc-form-api');
const {createSqlAfcFormRepository}=require('../data/sql-afc-form-repository');
const {createAfcFormFunctions}=require('./swa-afc-form-functions');
const {createCccReplacementApi}=require('../calendar/ccc-replacement-api');
const {createSqlCccReplacementRepository}=require('../data/sql-ccc-replacement-repository');
const {createCccReplacementFunctions}=require('./swa-ccc-replacement-functions');
const {createAccountAccessApi}=require('../access/account-access-api');
const {createLeadershipAccessApi}=require('../access/leadership-access-api');
const {createSqlLeadershipAccessRepository}=require('../data/sql-leadership-access-repository');
const {createCollaborationApi}=require('../access/collaboration-api');
const {createLegacyAccessStore}=require('../access/legacy-access-store');
const {createSqlAccountAccessRepository}=require('../data/sql-account-access-repository');
const {createSqlTeachingAccessRepository}=require('../data/sql-teaching-access-repository');
const {createEffectiveTeachingIdentity}=require('../access/effective-teaching-identity');
const {createAccountAccessFunctions}=require('./swa-account-access-functions');

const {createPublishedOfficeGuard}=require('../published-office/published-office-api');
// The Other Office reader uses the same canonical calendar and directory repositories.

function createSwaSqlRuntime({ env = process.env, admin = require('firebase-admin'), sql, clock=Date.now } = {}) {
  const driver = resolveSqlDriver(env.PAWS_SQL_DRIVER);
  const allowSelfSigned = parseBooleanFlag(env.PAWS_SQL_ALLOW_SELF_SIGNED, 'PAWS_SQL_ALLOW_SELF_SIGNED');
  const connectionConfig = buildSqlConnectionConfig({
    connectionString: env.PAWS_SQL_CONNECTION_STRING,
    miClientId: env.PAWS_SQL_MI_CLIENT_ID,
    driver,
    allowSelfSigned
  });
  const sqlClient = sql || require(driver === 'msnodesqlv8' ? 'mssql/msnodesqlv8' : 'mssql');
  const db = createSqlConnection({ config: connectionConfig, sql: sqlClient });
  const calendarImportDb = createSqlConnection({ config: connectionConfig, sql: sqlClient, requestTimeoutMs: 90000 });
  const users = createSqlUserRepository(db);
  const sessions = createSqlSessionRepository(db);
  const dashboard = {
    ...createSqlDashboardRepository(db),
    ...createSqlDoeTargetRepository(db)
  };
  const afcWrite = createSqlAfcWriteRepository(db);
  const specialLeave = createSqlAfcSpecialLeaveRepository(db, afcWrite.createAfcRecord);
  const facultyAdminWrite = createSqlFacultyAdminRepository(db);
  const runtimeGates = createWriteGates(env);
  // A scoped release may enable the guarded Owner transition while keeping
  // general batch edit disabled. Unknown scopes cannot open either path.
  const batchScope = env.PAWS_SESSION_BATCH_SCOPE;
  const writeGates = batchScope === undefined ? runtimeGates
    : Object.freeze({...runtimeGates,sessionBatchEdit:false});
  const editionGates = batchScope === 'dvm-only' ? runtimeGates : writeGates;
  const realVerify = createFirebaseSqlAuth({
    verifyIdToken: createFirebaseVerifier({ admin, projectId: env.FIREBASE_PROJECT_ID, serviceAccountJson: env.FIREBASE_SERVICE_ACCOUNT_JSON }),
    expectedProjectId: env.FIREBASE_PROJECT_ID
  });
  const support=createSupportService({db,verifyToken:realVerify,findUser:users.findByUid});
  const verify=support.verify;
  const accessRepository=createSqlAccountAccessRepository(db);
  const teachingAccessRepository=createSqlTeachingAccessRepository(db);
  const effectiveAccessIdentity=createEffectiveTeachingIdentity({readProfile:accessRepository.read,repository:teachingAccessRepository,clock});
  const accessIdentity={verifyToken:verify,findUser:effectiveAccessIdentity,repository:accessRepository};
  const accessRoutes=createAccountAccessFunctions({
    api:createAccountAccessApi({...accessIdentity,writeEnabled:writeGates.accountAccess}),
    leadership:createLeadershipAccessApi({...accessIdentity,repository:createSqlLeadershipAccessRepository(db),writeEnabled:writeGates.accountAccess,clock}),
    collaboration:createCollaborationApi({...accessIdentity,writeEnabled:writeGates.collaboration,store:createLegacyAccessStore({
      getFirestore:()=>admin.firestore(admin.app('paws-beta-sql')),
      serverTimestamp:()=>admin.firestore.FieldValue.serverTimestamp()
    })})
  });
  const doeRepository = createSqlDoeEngineRepository(db);
  const doeAssignmentRepository = createSqlDoeAssignmentRepository(db);
  const doeCalculationService = createDoeCalculationService({ repository: doeRepository });
  const doeSessionService = createDoeSessionService({
    repository: { ...doeRepository, ...doeAssignmentRepository },
    calculationService: doeCalculationService
  });
  const timetable = createSwaFunctions({ api: createDataApi({
    verifyToken: verify,
    findUser: users.findByUid,
    listSessions: sessions.list,
    updateSession: sessions.updateExisting,
    updateSessionBatch: sessions.updateBatch,
    createSession: sessions.createNew,
    createSessionBatch: sessions.createBatch,
    replaceSessionAssignments: sessions.replaceAssignments,
    recalculateSessionDoe: doeSessionService.recalculate,
    // PR 1: selected-year HICC courses for the Calendar's HICC Teaching filter (081).
    listTeachingResponsibilities: (uid, academicYear) => teachingAccessRepository.listYearResponsibilities(uid, academicYear),
    health: () => db.health(),
    writeGates
  }) });
  const dashboardRoutes = createDashboardFunctions({
    traineeApi:createTraineeApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlTraineeRepository(db)}),
    api: createDashboardApi({ verifyToken: verify, findUser: users.findByUid, repository: dashboard, writeRepository: { ...afcWrite, ...specialLeave, ...facultyAdminWrite }, writeGates,
      ownerRecordEdit: env.PAWS_AFC_OWNER_RECORD_EDIT_ENABLED === 'true' })
  });
  const afcRequestApi = createAfcRequestApi({
    verifyToken: verify,
    findUser: users.findByUid,
    repository: createSqlAfcRequestRepository(db),
    writeGates
  });
  const afcApprovalApi = createAfcApprovalApi({
    verifyToken: verify,
    findUser: users.findByUid,
    repository: createSqlAfcApprovalRepository(db),
    writeGates
  });
  const afcRequests = createAfcRequestFunctions({
    api: { ...afcRequestApi, ...afcApprovalApi }
  });
  const afcArtifactRoutes = createSwaAfcArtifactFunctions({
    api: createAfcApprovedArtifactApi({
      verifyToken: verify,
      findUser: users.findByUid,
      repository: createSqlAfcArtifactRepository(db),
      writeGates
    })
  });
  const teachingAssignmentRoutes = createTeachingAssignmentFunctions({api:createTeachingAssignmentApi({
    verifyToken:verify,findUser:effectiveAccessIdentity,repository:createSqlTeachingAssignmentWorkflowRepository(db),writeGates
  })});
  const doeWorksheetRepository = createSqlDoeWorksheetRepository(db);
  const doeWorksheetService = createWorksheetService({ repository: doeWorksheetRepository });
  const doeTargetOverrideRepository = createSqlDoeTargetOverrideRepository(db);
  const doePolicyRepository = createSqlDoePolicyRepository(db);
  const doePolicyService = createDoePolicyService({ repository: { ...doeRepository, ...doePolicyRepository }, calculationService: doeCalculationService });
  const doeWorkflowPreviewService=createDoeWorkflowPreviewService({repository:{...sessions,...doeAssignmentRepository},worksheetService:doeWorksheetService,calculationService:doeCalculationService});
  const doeRoutes = createDoeFunctions({ api: createDoeApi({
    verifyToken: verify,
    findUser: users.findByUid,
    repository: { ...doeRepository, ...doePolicyRepository },
    calculationService: doeCalculationService,
    worksheetService: doeWorksheetService,
    workflowPreviewService: doeWorkflowPreviewService,
    assignmentService: createDoeAssignmentService({ repository: doeAssignmentRepository, calculationService: doeCalculationService }),
    manualAssignmentService: createManualDoeService({ repository: createSqlManualDoeRepository(db) }),
    targetOverrideService: createDoeTargetOverrideService({ repository: doeTargetOverrideRepository }),
    policyService: doePolicyService,
    writeGates
  }) });
  const swapRoutes = createSwapFunctions({api:createSwapApi({
    verifyToken:verify,findUser:effectiveAccessIdentity,repository:createSqlSwapRepository(db),workflowPreviewService:doeWorkflowPreviewService,worksheetService:doeWorksheetService,writeGates
  })});
  const cccScheduleRoutes=createCccScheduleFunctions({api:createCccScheduleApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlCccScheduleRepository(db)})});
  const tags=require('./visc-tags');
  const tagRoute=tags.createTags({db,verify:realVerify,findUser:users.findByUid,enabled:env.PAWS_VISC_TAGS_ENABLED==='true'});
  const leadershipDirectoryRepository=createSqlLeadershipDirectoryRepository(db);
  const leadershipDirectoryRoutes=createLeadershipDirectoryFunctions({api:createLeadershipDirectoryApi({verifyToken:verify,findUser:users.findByUid,repository:leadershipDirectoryRepository})});
  const calendarActivityRoutes=createCalendarActivityFunctions({api:createCalendarActivityApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlCalendarActivityRepository(db,{importDb:calendarImportDb}),writeGates})});
  const facultyAvailabilityRoutes=createFacultyAvailabilityFunctions({api:createFacultyAvailabilityApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlFacultyAvailabilityRepository(db)})});
  const dvmRead=createFirestoreSnapshot({clock});
  const dvmCalendarRoute=createDvmCalendar({verify:realVerify,findUser:users.findByUid,enabled:env.PAWS_DVM_CALENDAR_ENABLED==='true',ownerUid:env.PAWS_DVM_CALENDAR_OWNER_UID,read:dvmRead});
  const workingRepo=createSqlDvmWorkingRepository(db,sessions,{tagsEnabled:env.PAWS_VISC_TAGS_ENABLED==='true',editionsEnabled:env.PAWS_DVM_EDITIONS_ENABLED==='true'});
  const {createScheduleCheck,projectWorkload}=require('../teaching-assignment/dvm-working-checks');
  const checkSchedule=createScheduleCheck(createSqlFacultyAvailabilityRepository(db));
  const calculator=()=>{
    let policy;
    return async ({academicYear,facts})=>{
      policy ||= await doeRepository.loadActivePolicy(academicYear);
      return doeCalculationService.previewWithPolicy({policyBundle:policy,academicYear,facts});
    };
  };
  const editions=env.PAWS_DVM_EDITIONS_ENABLED==='true'
    ? require('../teaching-assignment/dvm-working-editions').createEditions({
      db,sessions,repository:workingRepo,gates:editionGates,recalculate:doeSessionService.recalculate,
      fresh:()=>dvmRead('publish'),checkSchedule,calculator,ownerUid:env.PAWS_DVM_CALENDAR_OWNER_UID,
      preparationEnabled:env.PAWS_DVM_PUBLICATION_PREPARATION_ENABLED==='true'
    }):null;
  const dvmWorkingRoute=createDvmWorkingRoute({
    verify:realVerify,findUser:users.findByUid,ownerUid:env.PAWS_DVM_CALENDAR_OWNER_UID,
    enabled:env.PAWS_DVM_CALENDAR_ENABLED==='true'&&env.PAWS_DVM_WORKING_ENABLED==='true',
    allowPlanning:env.PAWS_DVM_GENERAL_PLANNING_ENABLED==='true'&&writeGates.taDraft,
    workflow:createDvmWorking({
      repository:workingRepo,editions,read:dvmRead,calculate:doeCalculationService.preview,calculator,checkSchedule,
      project:async(uid,year,plans)=>projectWorkload(await doeWorksheetRepository.listFacultyWorksheetSources(year),year,plans,await workingRepo.managed(uid,year))
    })
  });
  const schedulingTaskRoutes=createSchedulingTaskFunctions({api:createSchedulingTaskApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlSchedulingTaskRepository(db),writeGates})});
  const historyApi=createChangeHistoryApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlChangeHistoryRepository(db)});
  const historyRoutes=createChangeHistoryFunctions({api:historyApi});
  const reportSources=createReportSources({dashboard,sessions,activities:createSqlCalendarActivityRepository(db),worksheetService:doeWorksheetService,historyApi});
  const reportRoutes=createReportFunctions({api:createReportApi({verifyToken:verify,findUser:users.findByUid,loadSources:reportSources.load})});
  const afcFormRoutes=createAfcFormFunctions({api:createAfcFormApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlAfcFormRepository(db),writeGates})});
  const cccReplacementRoutes=createCccReplacementFunctions({api:createCccReplacementApi({verifyToken:verify,findUser:users.findByUid,repository:createSqlCccReplacementRepository(db,{importDb:calendarImportDb}),writeGates})});
  const route = async request => {
    const pathname = new URL(request.url).pathname;
    if(pathname==='/api/v1/access'||pathname.startsWith('/api/v1/access/'))return accessRoutes(request);
    if(pathname==='/api/v1/reports'||pathname.startsWith('/api/v1/reports/'))return reportRoutes(request);
    if(pathname==='/api/v1/ccc-schedule')return cccScheduleRoutes(request);
    if(pathname===tags.PATH)return tagRoute(request);
    if(pathname===LEADERSHIP_DIRECTORY_PATH)return leadershipDirectoryRoutes(request);
    if(pathname==='/api/v1/afc-forms'||pathname.startsWith('/api/v1/afc-forms/'))return afcFormRoutes(request);
    if(pathname==='/api/v1/ccc-replacements'||pathname.startsWith('/api/v1/ccc-replacements/'))return cccReplacementRoutes(request);
    if (pathname==='/api/v1/change-history'||pathname.startsWith('/api/v1/change-history/')) return historyRoutes(request);
    if (pathname.startsWith('/api/v1/faculty/availability/') || /^\/api\/v1\/faculty\/[^/]+\/availability$/.test(pathname))
      return facultyAvailabilityRoutes(request);
    if(pathname===DVM_CALENDAR_PATH)return dvmCalendarRoute(request);
    if(pathname===DVM_WORKING_PATH)return dvmWorkingRoute(request);
    if (pathname==='/api/v1/scheduling-tasks'||pathname.startsWith('/api/v1/scheduling-tasks/')) return schedulingTaskRoutes(request);
    if (pathname==='/api/v1/calendar-activities'||pathname.startsWith('/api/v1/calendar-activities/')||pathname==='/api/v1/calendar-activity-imports'||pathname.startsWith('/api/v1/calendar-activity-imports/')) return calendarActivityRoutes(request);
    if (pathname === '/api/v1/swaps' || pathname.startsWith('/api/v1/swaps/')) return swapRoutes(request);
    if (pathname.startsWith('/api/v1/doe/')) return doeRoutes(request);
    if (pathname.startsWith('/api/v1/teaching-assignments/')) return teachingAssignmentRoutes(request);
    if (pathname.startsWith('/api/v1/dashboard/')) return dashboardRoutes(request);
    if (/^\/api\/v1\/afc-requests\/[^/]+\/approved-artifact\/?$/.test(pathname)) return afcArtifactRoutes(request);
    if (pathname === '/api/v1/afc-requests' || pathname.startsWith('/api/v1/afc-requests/')) return afcRequests(request);
    return timetable(request);
  };
  const publishedOfficeGuard=createPublishedOfficeGuard({verifyToken:realVerify,findProfile:accessRepository.read,listSessions:sessions.list,listDirectory:leadershipDirectoryRepository.list});
  const handler = request => publishedOfficeGuard(request,incoming=>support.handle(incoming,route));
  handler.close = () => Promise.all([db.close(), calendarImportDb.close()]);
  return handler;
}
module.exports={createSwaSqlRuntime};
