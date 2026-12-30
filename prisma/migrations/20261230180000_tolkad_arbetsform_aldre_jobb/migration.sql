-- Sogeti och Capgemini anger ingen arbetsform. Den som finns på äldre jobb har
-- lästs ur annonstexten och ska därför visas som tolkad.
UPDATE "Job"
SET "workplaceInferred" = true
FROM "JobSource"
WHERE "Job"."sourceId" = "JobSource"."id"
  AND "JobSource"."slug" = 'careergrain'
  AND "Job"."workplaceType" <> 'UNKNOWN';
