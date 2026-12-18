ALTER TABLE "ReservationWeekendRate"
  ADD COLUMN "offerNamesByMonth" TEXT[] NOT NULL
  DEFAULT ARRAY['', '', '', '', '', '', '', '', '', '', '', '']::TEXT[];

UPDATE "ReservationWeekendRate"
SET "offerNamesByMonth" = array_fill("specialOfferName", ARRAY[12]);
