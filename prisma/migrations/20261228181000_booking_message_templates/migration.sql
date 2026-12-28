CREATE TABLE "BookingMessageTemplate" (
  "id" INTEGER NOT NULL DEFAULT 1,
  "welcomeMessage" TEXT NOT NULL,
  "thankYouMessage" TEXT NOT NULL,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "BookingMessageTemplate_pkey" PRIMARY KEY ("id")
);
