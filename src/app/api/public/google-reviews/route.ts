import { NextResponse } from "next/server";

const GOOGLE_PLACE_ID = "ChIJlc3kMcxRiJIRrPwyCdIn06c";
const GOOGLE_MAPS_REVIEWS_URL =
  "https://www.google.com/maps/search/?api=1&query=Balne%C3%A1rio%20IGAS&query_place_id=ChIJlc3kMcxRiJIRrPwyCdIn06c";
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

type GoogleReview = {
  name?: string;
  rating: number;
  text?: { text?: string };
  originalText?: { text?: string };
  relativePublishTimeDescription?: string;
  authorAttribution?: {
    displayName?: string;
    uri?: string;
  };
};

type GooglePlaceResponse = {
  rating?: number;
  userRatingCount?: number;
  reviews?: GoogleReview[];
  googleMapsUri?: string;
};

export async function GET() {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Google Places API is not configured." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const response = await fetch(
      `https://places.googleapis.com/v1/places/${GOOGLE_PLACE_ID}?languageCode=pt-BR`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "rating,userRatingCount,reviews,googleMapsUri",
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const details = await response.text();
      console.error("Google Places API request failed.", {
        status: response.status,
        details,
      });
      return NextResponse.json(
        { error: "Google Places API request failed." },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const place: GooglePlaceResponse = await response.json();
    return NextResponse.json(
      {
        rating: typeof place.rating === "number" ? place.rating : null,
        userRatingCount:
          typeof place.userRatingCount === "number"
            ? place.userRatingCount
            : 0,
        reviews: Array.isArray(place.reviews) ? place.reviews : [],
        googleMapsUri: place.googleMapsUri ?? GOOGLE_MAPS_REVIEWS_URL,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error: unknown) {
    console.error("Unable to retrieve Google Maps reviews.", error);
    return NextResponse.json(
      { error: "Unable to retrieve Google Maps reviews." },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
