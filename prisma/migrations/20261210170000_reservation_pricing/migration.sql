CREATE TABLE "ReservationMonthlyRate" (
  "month" SMALLINT NOT NULL,
  "dayUsePrice" DECIMAL(10,2) NOT NULL,
  "overnightNightPrice" DECIMAL(10,2) NOT NULL,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReservationMonthlyRate_pkey" PRIMARY KEY ("month"),
  CONSTRAINT "ReservationMonthlyRate_month_check" CHECK ("month" BETWEEN 1 AND 12),
  CONSTRAINT "ReservationMonthlyRate_dayUsePrice_check" CHECK ("dayUsePrice" > 0),
  CONSTRAINT "ReservationMonthlyRate_overnightNightPrice_check" CHECK ("overnightNightPrice" > 0)
);

INSERT INTO "ReservationMonthlyRate" ("month", "dayUsePrice", "overnightNightPrice")
VALUES
  (1, 800, 1500),
  (2, 650, 1300),
  (3, 650, 1300),
  (4, 650, 1300),
  (5, 650, 1300),
  (6, 650, 1300),
  (7, 800, 1500),
  (8, 650, 1300),
  (9, 800, 1500),
  (10, 650, 1300),
  (11, 800, 1500),
  (12, 800, 1500);

CREATE TABLE "ReservationWeekendRate" (
  "id" INTEGER NOT NULL DEFAULT 1,
  "daysOfWeek" INTEGER[] NOT NULL DEFAULT ARRAY[0, 6],
  "dayUsePrice" DECIMAL(10,2),
  "overnightNightPrice" DECIMAL(10,2),
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReservationWeekendRate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ReservationWeekendRate_singleton_check" CHECK ("id" = 1),
  CONSTRAINT "ReservationWeekendRate_daysOfWeek_check" CHECK (
    cardinality("daysOfWeek") <= 7
    AND "daysOfWeek" <@ ARRAY[0, 1, 2, 3, 4, 5, 6]
  ),
  CONSTRAINT "ReservationWeekendRate_dayUsePrice_check" CHECK ("dayUsePrice" IS NULL OR "dayUsePrice" > 0),
  CONSTRAINT "ReservationWeekendRate_overnightNightPrice_check" CHECK ("overnightNightPrice" IS NULL OR "overnightNightPrice" > 0)
);

INSERT INTO "ReservationWeekendRate" ("id", "daysOfWeek")
VALUES (1, ARRAY[0, 6]);
