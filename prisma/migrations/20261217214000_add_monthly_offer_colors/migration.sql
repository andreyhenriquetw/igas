ALTER TABLE "ReservationWeekendRate"
  ADD COLUMN "offerColorsByMonth" TEXT[] NOT NULL
  DEFAULT ARRAY[
    '#f5c35f', '#f5c35f', '#f5c35f', '#f5c35f',
    '#f5c35f', '#f5c35f', '#f5c35f', '#f5c35f',
    '#f5c35f', '#f5c35f', '#f5c35f', '#f5c35f'
  ]::TEXT[];

UPDATE "ReservationWeekendRate"
SET "offerColorsByMonth" = array_fill("specialOfferColor", ARRAY[12]);
