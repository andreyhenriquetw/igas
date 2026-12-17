ALTER TABLE "ReservationWeekendRate"
  ADD COLUMN "specialOfferName" VARCHAR(60) NOT NULL DEFAULT '',
  ADD COLUMN "specialOfferColor" VARCHAR(7) NOT NULL DEFAULT '#f5c35f';
