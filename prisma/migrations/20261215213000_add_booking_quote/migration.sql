ALTER TABLE "CalendarEntry"
ADD COLUMN "quotedAmount" DECIMAL(10,2);

WITH booking_days AS (
  SELECT
    entry."id",
    mode."code",
    (entry."startsAt" AT TIME ZONE 'America/Sao_Paulo')::date AS start_date,
    stay_date::date AS stay_date
  FROM "CalendarEntry" AS entry
  JOIN "ReservationMode" AS mode ON mode."id" = entry."modeId"
  CROSS JOIN LATERAL generate_series(
    ((entry."startsAt" AT TIME ZONE 'America/Sao_Paulo')::date)::timestamp,
    (CASE
      WHEN mode."code" = 'OVERNIGHT'
        THEN (entry."endsAt" AT TIME ZONE 'America/Sao_Paulo')::date - 1
      ELSE (entry."startsAt" AT TIME ZONE 'America/Sao_Paulo')::date
    END)::timestamp,
    INTERVAL '1 day'
  ) AS days(stay_date)
  WHERE entry."kind" = 'BOOKING'
    AND entry."totalAmount" IS NULL
    AND entry."modeId" IS NOT NULL
),
booking_quotes AS (
  SELECT
    booking_days."id",
    SUM(COALESCE(
      CASE
        WHEN EXTRACT(MONTH FROM booking_days.stay_date)::integer = ANY(weekend."months")
          AND EXTRACT(DOW FROM booking_days.stay_date)::integer = ANY(weekend."daysOfWeek")
        THEN CASE
          WHEN booking_days."code" = 'OVERNIGHT'
            AND booking_days.stay_date = booking_days.start_date
            THEN weekend."overnightNightPrice"
          ELSE weekend."dayUsePrice"
        END
      END,
      CASE
        WHEN booking_days."code" = 'OVERNIGHT'
          AND booking_days.stay_date = booking_days.start_date
          THEN monthly."overnightNightPrice"
        ELSE monthly."dayUsePrice"
      END
    )) AS amount
  FROM booking_days
  JOIN "ReservationMonthlyRate" AS monthly
    ON monthly."month" = EXTRACT(MONTH FROM booking_days.stay_date)::integer
  CROSS JOIN "ReservationWeekendRate" AS weekend
  GROUP BY booking_days."id"
)
UPDATE "CalendarEntry" AS entry
SET "quotedAmount" = booking_quotes.amount
FROM booking_quotes
WHERE entry."id" = booking_quotes."id";
