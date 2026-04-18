-- AlterTable: add Google Calendar fields to Appointment
ALTER TABLE "Appointment" ADD COLUMN "googleEventId" TEXT;
ALTER TABLE "Appointment" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'website';

-- CreateTable
CREATE TABLE "SystemConfig" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL
);
