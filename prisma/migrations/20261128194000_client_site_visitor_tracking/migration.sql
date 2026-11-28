CREATE TABLE "ClientSiteVisitorDay" (
  "visitorHash" VARCHAR(64) NOT NULL,
  "visitedOn" DATE NOT NULL,
  CONSTRAINT "ClientSiteVisitorDay_pkey" PRIMARY KEY ("visitorHash", "visitedOn")
);

CREATE INDEX "ClientSiteVisitorDay_visitedOn_idx"
  ON "ClientSiteVisitorDay"("visitedOn");
