UPDATE "ReservationWeekendRate"
SET "offerNamesByMonth" = ARRAY(
  SELECT CASE
    WHEN offer_name = "specialOfferName" THEN ''
    ELSE offer_name
  END
  FROM unnest("offerNamesByMonth") WITH ORDINALITY AS names(offer_name, ordinal)
  ORDER BY ordinal
)
WHERE "specialOfferName" <> ''
  AND cardinality("offerNamesByMonth") = 12;
