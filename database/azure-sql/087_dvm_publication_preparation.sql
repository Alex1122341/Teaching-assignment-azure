-- Local, immutable publication intent only. No outbox sender, partner data,
-- or direct table permissions. Mapping and receiving contract are unconfigured.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
CREATE TABLE paws.DvmPublicationPreparation(
 AcademicYear nvarchar(7) NOT NULL, Edition int NOT NULL,
 Actor nvarchar(128) NOT NULL, CommandId uniqueidentifier NOT NULL,
 IntentHash char(64) NOT NULL, ProjectionHash char(64) NOT NULL,
 SessionCount int NOT NULL CHECK(SessionCount>0),
 InstructorCount int NOT NULL,
 SourceCheckedAt datetimeoffset(3) NOT NULL,
 PreparedAtUtc datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
 PRIMARY KEY(AcademicYear,Edition), UNIQUE(Actor,CommandId),
 CONSTRAINT CK_DvmPublicationPreparation_Count CHECK(InstructorCount>=SessionCount),
 FOREIGN KEY(AcademicYear,Edition) REFERENCES paws.DvmEdition(AcademicYear,Edition)
);
GO
CREATE PROCEDURE paws_api.DvmPreparationCommand
 @FirebaseUid nvarchar(128),@Year nvarchar(7),@Action varchar(10),
 @Edition int=NULL,@CommandId uniqueidentifier=NULL,@Intent char(64)=NULL,
 @ProjectionHash char(64)=NULL,@Sessions int=NULL,@Instructors int=NULL,@CheckedAt nvarchar(40)=NULL
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 IF @Action='list'
 BEGIN
  SELECT Edition edition,ProjectionHash projectionHash,SessionCount sessions,
   InstructorCount instructors,SourceCheckedAt checkedAt,PreparedAtUtc preparedAt
  FROM paws.DvmPublicationPreparation WHERE AcademicYear=@Year ORDER BY Edition;
  RETURN;
 END;
 IF @@TRANCOUNT=0 THROW 58700,'Preparation transaction required.',1;
 IF @Action='receipt'
 BEGIN
  SELECT Edition edition,IntentHash intent,ProjectionHash projectionHash,SessionCount sessions,
   InstructorCount instructors,SourceCheckedAt checkedAt,PreparedAtUtc preparedAt
  FROM paws.DvmPublicationPreparation WITH(UPDLOCK,HOLDLOCK)
  WHERE Actor=@FirebaseUid AND CommandId=@CommandId;
  RETURN;
 END;
 DECLARE @SourceAt datetimeoffset(3)=TRY_CONVERT(datetimeoffset(3),@CheckedAt,127), @Snapshot nvarchar(max);
 IF @Action<>'prepare' OR @CommandId IS NULL OR @Edition IS NULL OR @Edition<1 OR
    @Intent IS NULL OR LEN(@Intent)<>64 OR @Intent COLLATE Latin1_General_100_BIN2 LIKE '%[^0-9a-f]%' OR
    @ProjectionHash IS NULL OR LEN(@ProjectionHash)<>64 OR @ProjectionHash COLLATE Latin1_General_100_BIN2 LIKE '%[^0-9a-f]%' OR
    @Sessions IS NULL OR @Sessions<1 OR @Instructors IS NULL OR @Instructors<@Sessions OR @SourceAt IS NULL
  THROW 58701,'Invalid publication preparation.',1;
 SELECT @Snapshot=SnapshotJson FROM paws.DvmEdition WITH(HOLDLOCK) WHERE AcademicYear=@Year AND Edition=@Edition;
 IF @Snapshot IS NULL OR @Sessions<>(SELECT COUNT(*) FROM OPENJSON(@Snapshot)) OR
   @Instructors<>(SELECT COUNT(*) FROM OPENJSON(@Snapshot) t CROSS APPLY OPENJSON(t.value,'$.assignments'))
  THROW 58702,'Preparation must reference a matching published edition.',1;
 IF EXISTS(SELECT 1 FROM paws.DvmPublicationPreparation WITH(UPDLOCK,HOLDLOCK) WHERE AcademicYear=@Year AND Edition=@Edition)
    OR EXISTS(SELECT 1 FROM paws.DvmPublicationPreparation WITH(UPDLOCK,HOLDLOCK) WHERE Actor=@FirebaseUid AND CommandId=@CommandId)
  THROW 58703,'Preparation already exists. Reload.',1;
 INSERT paws.DvmPublicationPreparation(AcademicYear,Edition,Actor,CommandId,IntentHash,ProjectionHash,SessionCount,InstructorCount,SourceCheckedAt)
 VALUES(@Year,@Edition,@FirebaseUid,@CommandId,@Intent,@ProjectionHash,@Sessions,@Instructors,@SourceAt);
END;
GO
GRANT EXECUTE ON OBJECT::paws_api.DvmPreparationCommand TO paws_runtime_dvm_working;
COMMIT;
