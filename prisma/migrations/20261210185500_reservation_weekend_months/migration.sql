ALTER TABLE "ReservationWeekendRate"
ADD COLUMN "months" INTEGER[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

ALTER TABLE "ReservationWeekendRate"
ADD CONSTRAINT "ReservationWeekendRate_months_check" CHECK (
  cardinality("months") <= 12
  AND "months" <@ ARRAY[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
);
