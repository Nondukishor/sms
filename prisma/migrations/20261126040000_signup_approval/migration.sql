ALTER TABLE "Account" DROP CONSTRAINT "Account_role_student";
ALTER TABLE "Account" ADD CONSTRAINT "Account_role_student"
CHECK ("role" = 'STUDENT' OR "studentId" IS NULL);
