"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type TouchEvent,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  MapPin,
  X,
} from "lucide-react";
import Image from "next/image";
import {
  changeKey,
  changeMonthKey,
  getCalendarDayDifference,
  getInclusiveNightCount,
  monthBounds,
} from "@/lib/calendar-dates";
import { uppercaseName } from "@/lib/name";
import {
  getOvernightDurationMinutes,
  OVERNIGHT_CHECKOUT_TIME,
  OVERNIGHT_MAX_NIGHTS,
} from "@/lib/overnight";
import { formatCpf, isValidCpf } from "@/lib/cpf";
import { isDateAvailableForMode } from "@/lib/public-availability";
import {
  calculateReservationPrice,
  getOfferColorForDate,
  getOfferNameForDate,
  isSpecialRateDate,
  type ReservationPricing,
} from "@/lib/reservation-pricing";

type Mode = {
  id: string;
  code: string;
  name: string;
  defaultStart: string;
  durationMinutes: number;
};

const NO_OCCUPIED_PERIODS: Array<{ startsAt: string; endsAt: string }> = [];
const PUBLIC_CALENDAR_MONTHS_AHEAD = 3;
const HERO_DESKTOP_VIDEO = "/igasvi3.mp4";
const GOOGLE_MAPS_REVIEWS_URL =
  "https://www.google.com/maps/search/?api=1&query=Balne%C3%A1rio%20IGAS&query_place_id=ChIJlc3kMcxRiJIRrPwyCdIn06c";
const WHATSAPP_CONTACTS = [
  { name: "Denis", phone: "5593991606969", displayPhone: "(93) 99160-6969" },
  { name: "Junior", phone: "5593991293000", displayPhone: "(93) 99129-3000" },
];
const TESTIMONIALS = [
  {
    name: "Camila Oliveira",
    image: "/igas01.png",
    avatarScale: 1.5,
    avatarOffsetX: 0,
    avatarOffsetY: 20,
    visitType: "Pernoite",
    rating: 5,
    text: "Amei o lugar, amei a cachoeira, fica bem pertinho da Praia Ponta de Pedra.",
  },
  {
    name: "Eduardo Martins",
    image: "/igas02.png",
    avatarScale: 2.2,
    avatarOffsetX: 0,
    avatarOffsetY: 15,
    visitType: "Lazer",
    rating: 5,
    text: "Tenho certeza que nao vao se arrepender, levei minha esposa e meus filhos, eles amaram, e vai ter outra em.",
  },
  {
    name: "Marcelo Ferreira",
    image: "/igas03.png",
    avatarScale: 2.2,
    avatarOffsetX: 0,
    avatarOffsetY: 12,
    visitType: "Lazer",
    rating: 5,
    text: "A estrutura do balneário convida a relaxar e aproveitar o dia, lugar maravilhoso.",
  },
  {
    name: "Juliana Costa",
    image: "/igas04.png",
    avatarScale: 1.5,
    avatarOffsetX: 0,
    avatarOffsetY: 15,
    visitType: "Família",
    rating: 5,
    text: "Ambiente maravilhoso, gostei muito. super indico.",
  },
  {
    name: "Ricardo Almeida",
    image: "/igas05.png",
    avatarScale: 1.4,
    avatarOffsetX: 0,
    avatarOffsetY: 18,
    visitType: "Pernoite",
    rating: 5,
    text: "Natureza e lazer em um só lugar para aproveitar com quem a gente gosta, parabens aos Donos.",
  },
];

function playHeroVideo(video: HTMLVideoElement) {
  void video.play().catch((error: unknown) => {
    if (
      error instanceof DOMException &&
      ["AbortError", "NotAllowedError"].includes(error.name)
    ) {
      return;
    }
    console.error("Could not autoplay hero video.", error);
  });
}
const GALLERY_ITEMS = [
  {
    type: "video",
    src: "/igasvi.mp4",
    label: "Igarapé",
    className: "gallery-one",
  },
  {
    type: "video",
    src: "/igasvi2.mp4",
    label: "Lazer no Ígas",
    className: "gallery-two",
  },
  {
    type: "video",
    src: "/igasvi3.mp4",
    label: "Ambiente do balneário",
    className: "gallery-three",
  },
  {
    type: "image",
    src: "/igasimg1.jpg",
    label: "Quarto",
    className: "gallery-four",
  },
  {
    type: "image",
    src: "/igasimg2.jpg",
    label: "Mesa de sinuca",
    className: "gallery-five",
  },
  {
    type: "image",
    src: "/igasimg3.jpg",
    label: "TV",
    className: "gallery-six",
  },
  {
    type: "image",
    src: "/igasimg4.jpg",
    label: "Banheiro",
    className: "gallery-seven",
  },
] as const;

function WhatsAppIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.213-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.875 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.626.711.226 1.358.194 1.87.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414-.074-.123-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.999-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.002-5.45 4.438-9.886 9.893-9.886 2.64.001 5.12 1.03 6.99 2.902a9.825 9.825 0 0 1 2.895 6.994c-.003 5.45-4.44 9.886-9.895 9.886m8.413-18.3A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c-.001 2.096.547 4.142 1.588 5.946L.057 24l6.304-1.654a11.882 11.882 0 0 0 5.684 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.48-8.398Z"
      />
    </svg>
  );
}

function endTimeForMode(mode: Mode) {
  const [hour, minute] = mode.defaultStart.split(":").map(Number);
  const endMinutes = hour * 60 + minute + mode.durationMinutes;
  return `${String(Math.floor(endMinutes / 60) % 24).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
}

function formatDateKey(value: string) {
  return `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`;
}

function formatShortDateKey(value: string) {
  return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
}

function formatTime(value: string) {
  const [hour, minute] = value.split(":");
  return `${Number(hour)}:${minute}`;
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function scheduleLabel(
  mode: Mode,
  date: string,
  durationNights = 1,
  shortDate = false,
) {
  const formatDate = shortDate ? formatShortDateKey : formatDateKey;
  if (mode.code === "OVERNIGHT") {
    const [hour, minute] = mode.defaultStart.split(":").map(Number);
    const endMinutes =
      hour * 60 +
      minute +
      getOvernightDurationMinutes(durationNights, mode.defaultStart);
    const endTimeForStay = `${String(Math.floor(endMinutes / 60) % 24).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
    if (!date)
      return `Entrada às ${mode.defaultStart} · saída às ${endTimeForStay} após ${durationNights} ${durationNights === 1 ? "noite" : "noites"}`;
    return `${mode.defaultStart} de ${formatDate(date)} – ${endTimeForStay} de ${formatDate(addDays(date, durationNights))}`;
  }
  const endTime = endTimeForMode(mode);
  if (mode.durationMinutes < 1440) return `${mode.defaultStart} – ${endTime}`;
  if (!date) return `${mode.defaultStart} – ${endTime} do dia seguinte`;
  return `${mode.defaultStart} de ${formatDate(date)} – ${endTime} de ${formatDate(addDays(date, 1))}`;
}

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function modePrice(
  mode: Mode,
  pricing: ReservationPricing | null,
  startDate: string,
  nights = 1,
  applyWeekendRate = true,
) {
  if (!pricing) return "Consultando preços…";
  return money.format(
    calculateReservationPrice(
      pricing,
      mode.code === "OVERNIGHT" ? "OVERNIGHT" : "DAY_USE",
      startDate,
      mode.code === "OVERNIGHT" ? nights : 1,
      applyWeekendRate,
    ),
  );
}

export function PublicBooking() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  })
    .format(new Date())
    .replaceAll("/", "-");
  const heroBackgroundRef = useRef<HTMLDivElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const heroDesktopVideoRef = useRef<HTMLVideoElement>(null);
  const heroDesktopVideoVisibleRef = useRef(false);
  const reservationRequestButtonRef = useRef<HTMLButtonElement>(null);
  const bookingModeRef = useRef<HTMLDivElement>(null);
  const calendarPromotionTriggerRef = useRef<HTMLDivElement>(null);
  const calendarTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const calendarTransitionTimeoutRef = useRef<number | null>(null);
  const calendarSwipeDirectionRef = useRef<-1 | 1 | null>(null);
  const hasTrackedClientVisit = useRef(false);
  const [modes, setModes] = useState<Mode[]>([]);
  const [pricing, setPricing] = useState<ReservationPricing | null>(null);
  const [modeId, setModeId] = useState("");
  const [date, setDate] = useState("");
  const [durationDays, setDurationDays] = useState("");
  const [blockedOvernightSelectionDate, setBlockedOvernightSelectionDate] =
    useState("");
  const [calendarStartMonth] = useState(`${today.slice(0, 7)}-01`);
  const [calendarMonth, setCalendarMonth] = useState(calendarStartMonth);
  const [calendarSlideDirection, setCalendarSlideDirection] = useState<
    -1 | 0 | 1
  >(0);
  const [calendarSwipeOffset, setCalendarSwipeOffset] = useState(0);
  const [isCalendarSwiping, setIsCalendarSwiping] = useState(false);
  const [isCalendarSettling, setIsCalendarSettling] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [activeGalleryIndex, setActiveGalleryIndex] = useState<number | null>(
    null,
  );
  const isGalleryOpen = activeGalleryIndex !== null;
  const galleryCloseButtonRef = useRef<HTMLButtonElement>(null);
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [availability, setAvailability] = useState<{
    period: string;
    occupied: Array<{ startsAt: string; endsAt: string }>;
    error: string;
  }>({ period: "", occupied: [], error: "" });
  const [hasReachedCalendar, setHasReachedCalendar] = useState(false);
  const [dismissedPromotionKeys, setDismissedPromotionKeys] = useState<
    string[]
  >([]);
  const [modeSelectionPrompt, setModeSelectionPrompt] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestContact, setGuestContact] = useState("");
  const [guestCpf, setGuestCpf] = useState("");
  const [guestAddress, setGuestAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
  }, []);

  useEffect(
    () => () => {
      if (calendarTransitionTimeoutRef.current !== null) {
        window.clearTimeout(calendarTransitionTimeoutRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const hero = document.querySelector(".client-hero");
    const video = heroDesktopVideoRef.current;
    if (!hero || !video) return;

    const desktopViewport = window.matchMedia("(min-width: 769px)");
    let isHeroInViewport = false;
    const syncPlayback = () => {
      heroDesktopVideoVisibleRef.current =
        desktopViewport.matches && isHeroInViewport;

      if (!heroDesktopVideoVisibleRef.current) {
        video.pause();
        return;
      }

      playHeroVideo(video);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isHeroInViewport = entry.isIntersecting;
        syncPlayback();
      },
      { threshold: 0 },
    );
    observer.observe(hero);
    desktopViewport.addEventListener("change", syncPlayback);

    return () => {
      observer.disconnect();
      desktopViewport.removeEventListener("change", syncPlayback);
      heroDesktopVideoVisibleRef.current = false;
      video.pause();
    };
  }, []);

  useEffect(() => {
    if (hasTrackedClientVisit.current) return;
    hasTrackedClientVisit.current = true;

    void fetch("/api/public/site-visits", {
      method: "POST",
      cache: "no-store",
      keepalive: true,
    })
      .then(async (response) => {
        if (response.ok) return;
        const result = await response.json();
        throw new Error(
          result.error ?? "Não foi possível registrar a visita ao site.",
        );
      })
      .catch((trackingError: unknown) => {
        console.error(
          "Falha ao registrar visita ao site do cliente:",
          trackingError,
        );
      });
  }, []);

  useEffect(() => {
    if (!isGalleryOpen) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.style.overflow = "hidden";
    galleryCloseButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = "";
      previousFocus?.focus();
    };
  }, [isGalleryOpen]);

  useEffect(() => {
    if (activeGalleryIndex === null) return;

    const handleGalleryKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveGalleryIndex(null);
      if (event.key === "ArrowLeft") {
        setActiveGalleryIndex((index) =>
          index === null
            ? null
            : (index - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length,
        );
      }
      if (event.key === "ArrowRight") {
        setActiveGalleryIndex((index) =>
          index === null ? null : (index + 1) % GALLERY_ITEMS.length,
        );
      }
    };

    window.addEventListener("keydown", handleGalleryKeyDown);
    return () => window.removeEventListener("keydown", handleGalleryKeyDown);
  }, [activeGalleryIndex]);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;

    const mobileViewport = window.matchMedia("(max-width: 768px)");
    let observer: IntersectionObserver | null = null;
    let isVisible = false;

    const syncPlayback = (isVisible: boolean) => {
      if (mobileViewport.matches && isVisible) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        syncPlayback(isVisible);
      },
      { threshold: 0 },
    );
    observer.observe(video);

    const syncViewport = () => syncPlayback(isVisible);
    mobileViewport.addEventListener("change", syncViewport);

    return () => {
      observer?.disconnect();
      mobileViewport.removeEventListener("change", syncViewport);
      video.pause();
    };
  }, []);

  useEffect(() => {
    const videos = document.querySelectorAll<HTMLVideoElement>(
      ".client-gallery-preview",
    );
    if (isGalleryOpen) {
      videos.forEach((video) => video.pause());
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!(entry.target instanceof HTMLVideoElement)) return;
          const video = entry.target;

          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            void video.play().catch((error: unknown) => {
              if (
                error instanceof DOMException &&
                ["AbortError", "NotAllowedError"].includes(error.name)
              )
                return;
              console.error("Could not autoplay gallery video.", error);
            });
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.5 },
    );

    videos.forEach((video) => observer.observe(video));
    return () => {
      observer.disconnect();
      videos.forEach((video) => video.pause());
    };
  }, [isGalleryOpen]);

  useEffect(() => {
    const heroBackground = heroBackgroundRef.current;
    if (!heroBackground) return;

    let frame = 0;
    const updatePosition = () => {
      frame = 0;
      heroBackground.style.transform = `scale(1.06) translateY(${window.scrollY * 0.2}px)`;
    };
    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(updatePosition);
    };

    updatePosition();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, []);

  const calendarBounds = monthBounds(calendarMonth);
  const lastAvailableMonth = changeMonthKey(
    calendarStartMonth,
    PUBLIC_CALENDAR_MONTHS_AHEAD,
  );
  const calendarEnd = changeKey(
    calendarBounds.gridStart,
    calendarBounds.gridDays,
  );
  const availabilityEnd = changeKey(calendarEnd, OVERNIGHT_MAX_NIGHTS);
  const availabilityStart = changeKey(
    calendarBounds.gridStart,
    -OVERNIGHT_MAX_NIGHTS,
  );
  const availabilityPeriod = `${availabilityStart}:${availabilityEnd}`;

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({
      from: availabilityStart,
      to: availabilityEnd,
    });
    void fetch(`/api/public/bookings?${query}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error ?? "Não foi possível consultar a disponibilidade.",
          );
        if (active) {
          setModes(result.modes);
          setPricing(result.pricing);
          setModeId((current) =>
            result.modes.some((mode: Mode) => mode.id === current)
              ? current
              : "",
          );
          setAvailability({
            period: availabilityPeriod,
            occupied: result.occupied ?? [],
            error: "",
          });
        }
      })
      .catch((availabilityError) => {
        if (active) {
          setAvailability({
            period: availabilityPeriod,
            occupied: [],
            error:
              availabilityError instanceof Error
                ? availabilityError.message
                : "Não foi possível consultar a disponibilidade.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [availabilityPeriod, availabilityEnd, availabilityStart]);

  useEffect(() => {
    let active = true;
    const refreshPricing = async () => {
      try {
        const response = await fetch("/api/public/bookings", {
          cache: "no-store",
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            result.error ?? "Não foi possível atualizar os preços.",
          );
        }
        if (active) setPricing(result.pricing);
      } catch (error) {
        console.error("Falha ao atualizar preços públicos:", error);
      }
    };

    const interval = window.setInterval(() => void refreshPricing(), 30_000);
    window.addEventListener("focus", refreshPricing);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshPricing);
    };
  }, []);

  useEffect(() => {
    if (hasReachedCalendar) return;
    const calendar = calendarPromotionTriggerRef.current;
    if (!calendar) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setHasReachedCalendar(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(calendar);
    return () => observer.disconnect();
  }, [hasReachedCalendar]);

  const calendarDays = useMemo(
    () =>
      Array.from({ length: calendarBounds.gridDays }, (_, index) =>
        changeKey(calendarBounds.gridStart, index),
      ),
    [calendarBounds.gridDays, calendarBounds.gridStart],
  );
  const occupied =
    availability.period === availabilityPeriod
      ? availability.occupied
      : NO_OCCUPIED_PERIODS;
  const availabilityLoading = availability.period !== availabilityPeriod;
  const availabilityError =
    availability.period === availabilityPeriod ? availability.error : "";
  const swipeMonth =
    calendarSlideDirection === 0
      ? calendarMonth
      : changeMonthKey(calendarMonth, calendarSlideDirection);
  const swipeMonthBounds = monthBounds(swipeMonth);
  const swipeCalendarDays = Array.from(
    { length: swipeMonthBounds.gridDays },
    (_, index) => changeKey(swipeMonthBounds.gridStart, index),
  );
  const calendarMonthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${calendarMonth}T12:00:00.000Z`));

  const selectedMode = useMemo(
    () => modes.find((mode) => mode.id === modeId),
    [modes, modeId],
  );
  const overnightMode = useMemo(
    () => modes.find((mode) => mode.code === "OVERNIGHT"),
    [modes],
  );
  const dayUseMode = useMemo(
    () => modes.find((mode) => mode.code === "DAY_USE"),
    [modes],
  );
  const pricingDisplayDate = date || calendarMonth;
  const calendarOfferName = pricing
    ? getOfferNameForDate(pricing, calendarMonth)
    : "";
  const applyWeekendRate = Boolean(date);
  const weekendPromotions = (() => {
    if (!pricing || availabilityLoading || availabilityError) return [];
    const configuredPricing = pricing;

    const monthNumber = Number(calendarMonth.slice(5, 7));
    if (!configuredPricing.weekend.months.includes(monthNumber)) return [];
    const monthlyRate = configuredPricing.months.find(
      (rate) => rate.month === monthNumber,
    );
    if (!monthlyRate) return [];

    function getAvailablePromotionDates(mode: Mode) {
      const availableDates = calendarDays.filter((day) => {
        if (day.slice(0, 7) !== calendarMonth.slice(0, 7) || day < today)
          return false;
        return (
          isSpecialRateDate(configuredPricing, day) &&
          isDateAvailableForMode(day, mode, occupied, 1)
        );
      });
      if (availableDates.length === 0) return null;

      const weekdayNames = [
        ...new Set(
          availableDates.map((day) =>
            new Intl.DateTimeFormat("pt-BR", {
              weekday: "long",
              timeZone: "UTC",
            }).format(new Date(`${day}T12:00:00.000Z`)),
          ),
        ),
      ];
      const weekdaySummary =
        weekdayNames.length > 1
          ? `${weekdayNames.slice(0, -1).join(", ")} e ${weekdayNames.at(-1)}`
          : weekdayNames[0];
      const visibleDates = availableDates
        .slice(0, 4)
        .map((day) => day.slice(-2));
      const remainingDates = availableDates.length - visibleDates.length;
      const datesSummary = `${visibleDates.join(", ")}${remainingDates > 0 ? ` e mais ${remainingDates}` : ""}`;

      return {
        weekdaySummary,
        datesSummary,
      };
    }

    const promotions = [];
    if (
      dayUseMode &&
      configuredPricing.weekend.dayUsePrice !== null &&
      configuredPricing.weekend.dayUsePrice < monthlyRate.dayUsePrice
    ) {
      const availability = getAvailablePromotionDates(dayUseMode);
      if (availability) {
        promotions.push({
          modeCode: dayUseMode.code,
          modeName: dayUseMode.name,
          type: "DAY_USE" as const,
          regularPrice: monthlyRate.dayUsePrice,
          price: configuredPricing.weekend.dayUsePrice,
          ...availability,
        });
      }
    }

    if (overnightMode) {
      const firstNightPrice =
        configuredPricing.weekend.overnightNightPrice ??
        monthlyRate.overnightNightPrice;
      const extraNightPrice =
        configuredPricing.weekend.dayUsePrice ?? monthlyRate.dayUsePrice;
      const firstNightDiscount =
        configuredPricing.weekend.overnightNightPrice !== null &&
        firstNightPrice < monthlyRate.overnightNightPrice;
      const extraNightDiscount =
        configuredPricing.weekend.dayUsePrice !== null &&
        extraNightPrice < monthlyRate.dayUsePrice;
      const availability = getAvailablePromotionDates(overnightMode);
      if (availability && (firstNightDiscount || extraNightDiscount)) {
        promotions.push({
          modeCode: overnightMode.code,
          modeName: overnightMode.name,
          type: "OVERNIGHT" as const,
          firstNightRegularPrice: monthlyRate.overnightNightPrice,
          firstNightPrice,
          firstNightDiscount,
          extraNightRegularPrice: monthlyRate.dayUsePrice,
          extraNightPrice,
          extraNightDiscount,
          ...availability,
        });
      }
    }

    return promotions;
  })();
  const showWeekendPromotion = Boolean(
    weekendPromotions.length > 0 &&
    hasReachedCalendar &&
    !dismissedPromotionKeys.includes(calendarMonth),
  );
  function modeDisplayPrice(mode: Mode) {
    if (
      mode.code === "OVERNIGHT" &&
      mode.id === modeId &&
      date &&
      durationDays
    ) {
      const nights = Number(durationDays);
      return `${nights} ${nights === 1 ? "noite" : "noites"} — ${modePrice(mode, pricing, date, nights, true)}`;
    }

    const monthlyPrice = modePrice(mode, pricing, pricingDisplayDate, 1, false);
    return mode.code === "OVERNIGHT"
      ? `A partir de ${monthlyPrice}`
      : monthlyPrice;
  }
  const exampleStartDate = date || pricingDisplayDate;
  const exampleNights = durationDays ? Number(durationDays) : 3;
  const overnightTotal =
    durationDays && pricing
      ? calculateReservationPrice(
          pricing,
          "OVERNIGHT",
          exampleStartDate,
          Number(durationDays),
        )
      : null;
  const overnightDeposit =
    overnightTotal === null ? null : money.format(overnightTotal / 2);
  const stayNightsSummary =
    selectedMode?.code === "OVERNIGHT" && durationDays
      ? `${durationDays} ${Number(durationDays) === 1 ? "noite" : "noites"} — ${modePrice(selectedMode, pricing, exampleStartDate, Number(durationDays), applyWeekendRate)}`
      : `Marque de 1 a ${OVERNIGHT_MAX_NIGHTS} datas consecutivas no calendário`;
  const selectedDateSummary = date
    ? selectedMode?.code === "OVERNIGHT" && durationDays
      ? `Entrada ${formatDateKey(date)} · saída ${formatDateKey(addDays(date, Number(durationDays)))}`
      : formatDateKey(date)
    : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMode || !date) {
      setError("Selecione uma modalidade e uma data.");
      return;
    }
    if (!guestAddress.trim()) {
      setError("Informe seu endereço.");
      return;
    }
    if (!/^\d{10,11}$/.test(guestContact)) {
      setError("Informe um telefone com DDD, usando apenas números.");
      return;
    }
    if (!isValidCpf(guestCpf)) {
      setError("Informe um CPF válido com 11 números.");
      return;
    }
    if (conflict) {
      setError(
        selectedMode.code === "OVERNIGHT"
          ? `Não há disponibilidade para ${durationDays} ${Number(durationDays) === 1 ? "noite" : "noites"} a partir de ${formatDateKey(date)}. Escolha outra data ou reduza a quantidade de noites.`
          : "Esta data não está disponível para a modalidade escolhida. Escolha outra data.",
      );
      return;
    }
    if (availabilityLoading) {
      setError("Aguarde a confirmação da disponibilidade antes de continuar.");
      return;
    }
    if (availabilityError) {
      setError(availabilityError);
      return;
    }
    if (selectedMode.code === "OVERNIGHT" && Number(durationDays) < 1) {
      setError("Selecione pelo menos 1 noite para o pernoite.");
      return;
    }
    if (!pricing) {
      setError(
        "Aguarde o carregamento dos preços antes de confirmar a solicitação.",
      );
      return;
    }
    const overnightDays = durationDays ? Number(durationDays) : 1;

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName,
          guestContact,
          guestCpf: guestCpf.replace(/\D/g, ""),
          guestAddress,
          modeId,
          date,
          durationDays:
            selectedMode.code === "OVERNIGHT" ? overnightDays : undefined,
          notes,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error ?? "Não foi possível solicitar o agendamento.",
        );
      const message = [
        "Olá, ÍGAS! 👋",
        "",
        "Quero finalizar minha solicitação de reserva pelo site:",
        "",
        `👤 Nome: ${guestName.trim()}`,
        `📞 Telefone ou WhatsApp: ${guestContact.trim()}`,
        `🪪 CPF: ${guestCpf.trim()}`,
        `🏡 Modalidade: ${selectedMode.name}`,
        `💰 Valor: ${modePrice(selectedMode, pricing, date, overnightDays)}`,
        ...(selectedMode.code === "OVERNIGHT"
          ? [
              `📅 Check-in: ${formatDateKey(date)} às ${selectedMode.defaultStart}`,
              `🌙 Noites reservadas (${overnightDays}): ${Array.from({ length: overnightDays }, (_, index) => formatDateKey(addDays(date, index))).join(", ")}`,
              `🕒 Check-out: ${formatDateKey(addDays(date, overnightDays))} até ${OVERNIGHT_CHECKOUT_TIME}`,
            ]
          : [
              `📅 Data: ${formatDateKey(date)}`,
              `🕒 Horário: ${scheduleLabel(selectedMode, date, overnightDays)}`,
            ]),
        `📍 Endereço: ${guestAddress.trim()}`,
        ...(notes.trim() ? [`📝 Observações: ${notes.trim()}`] : []),
        "",
        "Aguardo a confirmação. Obrigado(a)! 😊",
      ].join("\n");
      setWhatsappMessage(message);
      setBookingOpen(false);
      setSuccessOpen(true);
      setGuestName("");
      setGuestContact("");
      setGuestCpf("");
      setGuestAddress("");
      setNotes("");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível solicitar o agendamento.",
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleTheme() {
    const next =
      document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
  }

  function scrollToReservationRequest() {
    const button = reservationRequestButtonRef.current;
    if (!button) return;

    const buttonTop = button.getBoundingClientRect().top + window.scrollY;
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const bottomGap = Math.min(56, viewportHeight * 0.1);
    const targetOffset = Math.max(
      0,
      viewportHeight - button.offsetHeight - bottomGap,
    );

    window.scrollTo({
      top: Math.max(0, buttonTop - targetOffset),
      behavior: "auto",
    });
  }

  function openBooking() {
    setError("");
    if (
      !date ||
      !selectedMode ||
      (selectedMode.code === "OVERNIGHT" && !durationDays) ||
      availabilityLoading ||
      availabilityError ||
      !isDateAvailableForMode(
        date,
        selectedMode,
        occupied,
        selectedMode.code === "OVERNIGHT" ? Number(durationDays) : 1,
      )
    ) {
      document
        .getElementById("reserva")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setBookingOpen(true);
  }

  function navigateCalendar(months: number, animate = true) {
    if (calendarTransitionTimeoutRef.current !== null) return;
    const nextMonthKey = changeMonthKey(calendarMonth, months);
    if (
      nextMonthKey < calendarStartMonth ||
      nextMonthKey > lastAvailableMonth
    ) {
      return;
    }
    setCalendarSlideDirection(animate ? (months < 0 ? -1 : 1) : 0);
    const nextBounds = monthBounds(nextMonthKey);
    const nextAvailabilityStart = changeKey(
      nextBounds.gridStart,
      -OVERNIGHT_MAX_NIGHTS,
    );
    const nextAvailabilityEnd = changeKey(
      changeKey(nextBounds.gridStart, nextBounds.gridDays),
      OVERNIGHT_MAX_NIGHTS,
    );
    const keepCheckIn = Boolean(
      date && date >= nextAvailabilityStart && date < nextAvailabilityEnd,
    );
    setCalendarMonth(nextMonthKey);
    setDismissedPromotionKeys([]);
    setBlockedOvernightSelectionDate("");
    if (!keepCheckIn) clearStaySelection();
  }

  function finishCalendarSwipe() {
    if (calendarTransitionTimeoutRef.current === null) return;
    window.clearTimeout(calendarTransitionTimeoutRef.current);
    calendarTransitionTimeoutRef.current = null;
    const direction = calendarSwipeDirectionRef.current;
    calendarSwipeDirectionRef.current = null;
    if (direction === null) return;
    navigateCalendar(direction, false);
    setCalendarSwipeOffset(0);
    setIsCalendarSettling(false);
  }

  function handleCalendarTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (calendarTransitionTimeoutRef.current !== null) return;
    const touch = event.changedTouches[0];
    calendarTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
    calendarSwipeDirectionRef.current = null;
    setCalendarSwipeOffset(0);
    setCalendarSlideDirection(0);
    setIsCalendarSwiping(false);
    setIsCalendarSettling(false);
  }

  function handleCalendarTouchMove(event: TouchEvent<HTMLDivElement>) {
    const start = calendarTouchStartRef.current;
    if (!start) return;
    const touch = event.changedTouches[0];
    const distanceX = touch.clientX - start.x;
    const distanceY = touch.clientY - start.y;
    if (Math.abs(distanceX) <= Math.abs(distanceY) * 1.25) return;

    const direction = distanceX < 0 ? 1 : -1;
    const nextMonthKey = changeMonthKey(calendarMonth, direction);
    if (
      nextMonthKey < calendarStartMonth ||
      nextMonthKey > lastAvailableMonth
    ) {
      setIsCalendarSwiping(false);
      setCalendarSlideDirection(0);
      setCalendarSwipeOffset(0);
      calendarSwipeDirectionRef.current = null;
      return;
    }

    calendarSwipeDirectionRef.current = direction;
    setIsCalendarSwiping(true);
    setCalendarSlideDirection(direction);
    setCalendarSwipeOffset(distanceX);
  }

  function handleCalendarTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = calendarTouchStartRef.current;
    calendarTouchStartRef.current = null;
    if (!start) return;

    const touch = event.changedTouches[0];
    const distanceX = touch.clientX - start.x;
    const distanceY = touch.clientY - start.y;
    if (
      Math.abs(distanceX) < 48 ||
      Math.abs(distanceX) <= Math.abs(distanceY) * 1.25
    ) {
      setIsCalendarSwiping(false);
      setIsCalendarSettling(false);
      setCalendarSwipeOffset(0);
      setCalendarSlideDirection(0);
      calendarSwipeDirectionRef.current = null;
      return;
    }

    const direction = distanceX < 0 ? 1 : -1;
    const nextMonthKey = changeMonthKey(calendarMonth, direction);
    if (
      nextMonthKey < calendarStartMonth ||
      nextMonthKey > lastAvailableMonth
    ) {
      setIsCalendarSwiping(false);
      setIsCalendarSettling(false);
      setCalendarSwipeOffset(0);
      setCalendarSlideDirection(0);
      calendarSwipeDirectionRef.current = null;
      return;
    }

    calendarSwipeDirectionRef.current = direction;
    const panelWidth = event.currentTarget.getBoundingClientRect().width;
    setIsCalendarSwiping(false);
    setIsCalendarSettling(true);
    setCalendarSwipeOffset(-direction * panelWidth);
    calendarTransitionTimeoutRef.current = window.setTimeout(() => {
      finishCalendarSwipe();
    }, 260);
  }

  function selectCalendarDate(day: string) {
    if (!selectedMode) {
      setModeSelectionPrompt(true);
      bookingModeRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      bookingModeRef.current
        ?.querySelector<HTMLInputElement>('input[type="radio"]')
        ?.focus({ preventScroll: true });
      return;
    }

    setBlockedOvernightSelectionDate("");
    if (date && day === date) {
      clearStaySelection();
      return;
    }

    if (selectedMode?.code === "OVERNIGHT" && date && durationDays) {
      const nights = getInclusiveNightCount(date, day);
      if (
        day > date &&
        nights <= OVERNIGHT_MAX_NIGHTS &&
        overnightMode &&
        isDateAvailableForMode(date, overnightMode, occupied, nights)
      ) {
        setDurationDays(String(nights));
        setError("");
        return;
      }
    }

    if (selectedMode?.code === "OVERNIGHT") {
      const nights = date ? getInclusiveNightCount(date, day) : 1;
      if (
        date &&
        day >= date &&
        nights >= 1 &&
        nights <= OVERNIGHT_MAX_NIGHTS &&
        overnightMode &&
        isDateAvailableForMode(date, overnightMode, occupied, nights)
      ) {
        setDurationDays(String(nights));
        setError("");
        return;
      }

      setDate(day);
      setDurationDays("1");
      setError("");
      return;
    }

    setDate(day);
    setDurationDays("");
    setError("");
  }

  function clearStaySelection() {
    setDate("");
    setDurationDays("");
    setBlockedOvernightSelectionDate("");
    setError("");
  }

  function selectMode(nextModeId: string) {
    const nextMode = modes.find((mode) => mode.id === nextModeId);
    setModeId(nextModeId);
    setModeSelectionPrompt(false);
    setBlockedOvernightSelectionDate("");
    setDurationDays(nextMode?.code === "OVERNIGHT" && date ? "1" : "");
    setError("");
    calendarPromotionTriggerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  function shareIgasOnWhatsApp() {
    const pageUrl = "https://igas-puce.vercel.app/reservar";
    const message = `🌿 Conheça o Ígas Balneário!\nConfira os dias disponíveis, nossos preços e planeje sua visita. ✨\n${pageUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  }

  function returnToClientHome() {
    setSuccessOpen(false);
    setBookingOpen(false);
    setModeId(modes[0]?.id ?? "");
    setDate("");
    setDurationDays("");
    setBlockedOvernightSelectionDate("");
    setGuestName("");
    setGuestContact("");
    setGuestCpf("");
    setGuestAddress("");
    setNotes("");
    setError("");
    setWhatsappMessage("");
    setLoading(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const conflict = Boolean(
    date &&
    selectedMode &&
    (!durationDays && selectedMode.code === "OVERNIGHT"
      ? false
      : !isDateAvailableForMode(
          date,
          selectedMode,
          occupied,
          selectedMode.code === "OVERNIGHT" ? Number(durationDays) : 1,
        )),
  );
  const blockedOvernightReasonDate = blockedOvernightSelectionDate
    ? addDays(blockedOvernightSelectionDate, 1)
    : "";
  const blockedOvernightNightCount =
    blockedOvernightSelectionDate &&
    date &&
    selectedMode?.code === "OVERNIGHT" &&
    blockedOvernightSelectionDate > date
      ? getInclusiveNightCount(date, blockedOvernightSelectionDate)
      : 1;
  const blockedOvernightReasonIsOccupied = Boolean(
    blockedOvernightReasonDate &&
    modes.length > 0 &&
    !modes.some((mode) =>
      isDateAvailableForMode(blockedOvernightReasonDate, mode, occupied, 1),
    ),
  );

  useEffect(() => {
    if (!bookingOpen || !conflict) return;

    const timer = window.setTimeout(() => {
      setBookingOpen(false);
      setError("");
      setDate("");
      setDurationDays("");
      document
        .getElementById("reserva")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 10000);

    return () => window.clearTimeout(timer);
  }, [bookingOpen, conflict]);

  return (
    <main className="client-site">
      <nav className="client-nav">
        <div className="client-nav-inner">
          <a
            className="client-brand"
            href="#inicio"
            aria-label="Ígas Balneário"
          >
            <img
              className="client-logo-dark"
              src="/igas-logo-transparent.png"
              alt=""
            />
            <img className="client-logo-light" src="/igaspreto.png" alt="" />
            <span className="client-brand-copy">
              <strong>
                Ígas <em>Balneário</em>
              </strong>
              <small>Seu lazer, nossa prioridade</small>
            </span>
          </a>
          <div className="client-nav-links">
            <a href="#inicio">Início</a>
            <a href="#galeria">Galeria</a>
            <a href="#modalidades">Modalidades</a>
            <a href="#avaliacoes">Avaliações</a>
          </div>
          <div className="client-nav-actions">
            <button
              className="client-theme"
              type="button"
              onClick={toggleTheme}
              aria-label="Alternar tema"
            >
              <span className="client-theme-sun" aria-hidden="true">
                ☀️
              </span>
              <span className="client-theme-moon" aria-hidden="true">
                🌙
              </span>
            </button>
            <button
              className="client-menu"
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </nav>

      {menuOpen && (
        <div className="client-mobile-menu">
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Fechar menu"
          >
            ✕
          </button>
          <a href="#inicio" onClick={() => setMenuOpen(false)}>
            Início
          </a>
          <a href="#galeria" onClick={() => setMenuOpen(false)}>
            Galeria
          </a>
          <a href="#modalidades" onClick={() => setMenuOpen(false)}>
            Modalidades
          </a>
          <a href="#avaliacoes" onClick={() => setMenuOpen(false)}>
            Avaliações
          </a>
        </div>
      )}

      <section className="client-hero" id="inicio">
        <div className="client-hero-bg" ref={heroBackgroundRef} />
        <video
          ref={heroDesktopVideoRef}
          className="client-hero-desktop-video"
          src={HERO_DESKTOP_VIDEO}
          muted
          playsInline
          loop
          preload="none"
          aria-hidden="true"
        />
        <video
          ref={heroVideoRef}
          className="client-hero-mobile-video"
          src="https://xd90tgazad.ufs.sh/f/r9YwIz1ulNCWcrMNLYNIGy9Jqxt1gbS8UVZ24lBcFDsaAoHn"
          muted
          autoPlay
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
        <div className="client-hero-content">
          <span className="client-hero-eyebrow">
            Seu lazer, nossa prioridade
          </span>
          <h1>
            Momentos de lazer
            <br />
            com o <em>melhor conforto</em>
          </h1>
          <p>
            Descubra o Ígas Balneário e viva experiências inesquecíveis em um
            ambiente acolhedor e preparado para toda a família.
          </p>
          <div className="client-hero-actions">
            <button type="button" onClick={openBooking}>
              Reservar agora
            </button>
            <a href="#galeria">Conhecer o balneário</a>
          </div>
        </div>
        <div className="client-hero-stats">
          <div>
            <strong>2</strong>
            <span>Modalidades</span>
          </div>
          <div>
            <strong>100%</strong>
            <span>De lazer</span>
          </div>
          <div>
            <strong>Todos</strong>
            <span>Os públicos</span>
          </div>
          <div>
            <strong>Ígas</strong>
            <span>Balneário</span>
          </div>
        </div>
      </section>

      <section className="client-booking-bar" aria-label="Agendamento rápido">
        <div className="client-booking-content" id="reserva">
          <h2>Reserve seu momento</h2>
          <div className="client-calendar-layout">
            <div className="client-booking-mode" ref={bookingModeRef}>
              <p className="client-mode-instruction" role="status">
                {modeSelectionPrompt && !selectedMode
                  ? "Escolha Day Use ou Pernoite para continuar com a data."
                  : selectedMode
                    ? `${selectedMode.name} selecionada. Agora escolha uma data disponível.`
                    : "Antes de escolher o dia, selecione a modalidade."}
              </p>
              {modes.length > 0 ? (
                <div
                  className="client-mode-choices"
                  role="radiogroup"
                  aria-label="Modalidade"
                >
                  {modes.map((mode) => (
                    <label
                      className={`client-mode-choice${modeId === mode.id ? " is-selected" : ""}`}
                      key={mode.id}
                    >
                      <input
                        type="radio"
                        name="client-booking-mode"
                        value={mode.id}
                        checked={modeId === mode.id}
                        onChange={() => selectMode(mode.id)}
                      />
                      <span className="client-mode-choice-copy">
                        <strong>{mode.name}</strong>
                        <small>{modeDisplayPrice(mode)}</small>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="client-mode-loading" role="status">
                  Carregando modalidades...
                </p>
              )}
            </div>
            <div
              className="client-calendar-panel"
              ref={calendarPromotionTriggerRef}
            >
              <div className="client-calendar-header">
                <button
                  type="button"
                  onClick={() => navigateCalendar(-1)}
                  aria-label="Mês anterior"
                  disabled={calendarMonth <= calendarStartMonth}
                >
                  ‹
                </button>
                <h3
                  key={calendarMonth}
                  className={`client-calendar-month-label ${calendarSlideDirection < 0 ? "slide-previous" : calendarSlideDirection > 0 ? "slide-next" : ""}`}
                >
                  {calendarMonthLabel}
                </h3>
                <button
                  type="button"
                  onClick={() => navigateCalendar(1)}
                  aria-label="Próximo mês"
                  disabled={calendarMonth >= lastAvailableMonth}
                >
                  ›
                </button>
              </div>
              {showWeekendPromotion && (
                <div className="client-calendar-promotion-slot">
                  <aside
                    className="client-calendar-promotion"
                    role="status"
                    aria-live="polite"
                    key={calendarMonth}
                  >
                    <div className="client-calendar-promotion-heading">
                      <div className="client-calendar-promotion-title">
                        <span className="client-calendar-promotion-label">
                          OFERTA ESPECIAL
                        </span>
                        {calendarOfferName && (
                          <strong
                            className="client-calendar-promotion-name"
                            style={{
                              color: pricing
                                ? getOfferColorForDate(pricing, calendarMonth)
                                : "#f5c35f",
                            }}
                          >
                            {calendarOfferName}
                          </strong>
                        )}
                      </div>
                      <button
                        className="client-calendar-promotion-close"
                        type="button"
                        aria-label="Fechar ofertas especiais"
                        onClick={() =>
                          setDismissedPromotionKeys((current) =>
                            current.includes(calendarMonth)
                              ? current
                              : [...current, calendarMonth],
                          )
                        }
                      >
                        <X size={17} />
                      </button>
                    </div>
                    <p className="client-calendar-promotion-copy">
                      Aproveite os dias especiais com disponibilidade neste mês:
                    </p>
                    <div className="client-calendar-promotion-offers">
                      {weekendPromotions.map((promotion) => (
                        <section
                          className="client-calendar-promotion-offer"
                          key={promotion.modeCode}
                        >
                          <div className="client-calendar-promotion-offer-heading">
                            <strong>{promotion.modeName}</strong>
                            <span>{promotion.weekdaySummary}</span>
                          </div>
                          {promotion.type === "DAY_USE" ? (
                            <p className="client-calendar-promotion-price">
                              <del>{money.format(promotion.regularPrice)}</del>
                              <span>por</span>
                              <strong>{money.format(promotion.price)}</strong>
                            </p>
                          ) : (
                            <div className="client-calendar-promotion-night-prices">
                              <p className="client-calendar-promotion-price">
                                <span>1ª noite:</span>
                                {promotion.firstNightDiscount && (
                                  <del>
                                    {money.format(
                                      promotion.firstNightRegularPrice,
                                    )}
                                  </del>
                                )}
                                <strong>
                                  {money.format(promotion.firstNightPrice)}
                                </strong>
                              </p>
                              <p className="client-calendar-promotion-price">
                                <span>Noites adicionais:</span>
                                {promotion.extraNightDiscount && (
                                  <del>
                                    {money.format(
                                      promotion.extraNightRegularPrice,
                                    )}
                                  </del>
                                )}
                                <strong>
                                  {money.format(promotion.extraNightPrice)}
                                </strong>
                                <span>por noite</span>
                              </p>
                            </div>
                          )}
                          <p className="client-calendar-promotion-dates">
                            Datas livres: {promotion.datesSummary} de{" "}
                            {calendarMonthLabel}.
                          </p>
                        </section>
                      ))}
                    </div>
                  </aside>
                </div>
              )}
              <div
                className={`client-checkout-warning-slot${blockedOvernightSelectionDate ? " is-visible" : ""}`}
                aria-hidden={!blockedOvernightSelectionDate}
              >
                <div
                  className="client-checkout-adjacent-warning is-overnight-blocked"
                  role={blockedOvernightSelectionDate ? "status" : undefined}
                  aria-live={
                    blockedOvernightSelectionDate ? "polite" : undefined
                  }
                >
                  <CircleAlert size={17} color="#ff4d4f" aria-hidden="true" />
                  <span>
                    <strong>
                      {blockedOvernightSelectionDate
                        ? blockedOvernightNightCount === 1
                          ? `Dia ${blockedOvernightSelectionDate.slice(-2)} indisponível para 1 pernoite`
                          : `Não é possível reservar ${blockedOvernightNightCount} noites`
                        : ""}
                    </strong>
                    <small>
                      {blockedOvernightSelectionDate
                        ? blockedOvernightReasonIsOccupied
                          ? `O dia ${blockedOvernightReasonDate.slice(-2)} está reservado.`
                          : `Não há disponibilidade para pernoite no dia ${blockedOvernightSelectionDate.slice(-2)}.`
                        : ""}
                    </small>
                  </span>
                </div>
              </div>
              <div
                className={`client-calendar-month-viewport${isCalendarSwiping ? " is-swiping" : ""}${isCalendarSettling ? " is-settling" : ""}`}
                onTouchStart={handleCalendarTouchStart}
                onTouchMove={handleCalendarTouchMove}
                onTouchEnd={handleCalendarTouchEnd}
                onTouchCancel={() => {
                  calendarTouchStartRef.current = null;
                  if (calendarTransitionTimeoutRef.current !== null) {
                    window.clearTimeout(calendarTransitionTimeoutRef.current);
                    calendarTransitionTimeoutRef.current = null;
                  }
                  setIsCalendarSwiping(false);
                  setIsCalendarSettling(false);
                  setCalendarSwipeOffset(0);
                  setCalendarSlideDirection(0);
                  calendarSwipeDirectionRef.current = null;
                }}
              >
                {(isCalendarSwiping || isCalendarSettling) &&
                  calendarSlideDirection !== 0 && (
                    <div
                      className="client-calendar-swipe-page"
                      style={{
                        transform: `translateX(${calendarSlideDirection > 0 ? "100%" : "-100%"}) translateX(${calendarSwipeOffset}px)`,
                      }}
                      onTransitionEnd={(event) => {
                        if (
                          event.target === event.currentTarget &&
                          event.propertyName === "transform" &&
                          isCalendarSettling
                        ) {
                          finishCalendarSwipe();
                        }
                      }}
                      aria-hidden="true"
                    >
                      <div className="client-calendar-weekdays">
                        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
                          (weekday) => (
                            <span key={weekday}>{weekday}</span>
                          ),
                        )}
                      </div>
                      <div className="client-calendar-days">
                        {swipeCalendarDays.map((day) => {
                          const inMonth =
                            day.slice(0, 7) === swipeMonth.slice(0, 7);
                          const past = day < today;
                          const available =
                            !availabilityLoading &&
                            !availabilityError &&
                            modes.some((mode) =>
                              isDateAvailableForMode(day, mode, occupied, 1),
                            );
                          const classes = [
                            "client-calendar-day",
                            !inMonth && "outside-month",
                            day === today && "today",
                            day === date && "selected",
                            past && "past",
                            inMonth &&
                            !past &&
                            !availabilityLoading &&
                            !availabilityError
                              ? available
                                ? "available"
                                : "unavailable"
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ");
                          return (
                            <span className={classes} key={day}>
                              {Number(day.slice(-2))}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                <div
                  key={calendarMonth}
                  className={`client-calendar-month-view ${isCalendarSwiping ? "is-swiping" : ""} ${isCalendarSettling ? "is-settling" : ""} ${calendarSlideDirection < 0 ? "slide-previous" : calendarSlideDirection > 0 ? "slide-next" : ""}`}
                  style={{ transform: `translateX(${calendarSwipeOffset}px)` }}
                >
                  <div className="client-calendar-weekdays" aria-hidden="true">
                    {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
                      (weekday) => (
                        <span key={weekday}>{weekday}</span>
                      ),
                    )}
                  </div>
                  <div className="client-calendar-days">
                    {calendarDays.map((day) => {
                      const inMonth =
                        day.slice(0, 7) === calendarMonth.slice(0, 7);
                      const past = day < today;
                      const selectedStayDays =
                        selectedMode?.code === "OVERNIGHT" && durationDays
                          ? Number(durationDays)
                          : 1;
                      const selectingStay = Boolean(
                        date && selectedMode && overnightMode,
                      );
                      const selectedNightCount = date
                        ? selectedMode?.code === "OVERNIGHT"
                          ? getInclusiveNightCount(date, day)
                          : getCalendarDayDifference(date, day)
                        : 0;
                      const isSelectedCheckoutDay = Boolean(
                        date &&
                        selectedMode?.code === "OVERNIGHT" &&
                        durationDays &&
                        day === addDays(date, selectedStayDays),
                      );
                      const isSelectedStayDay = Boolean(
                        date &&
                        day >= date &&
                        day <
                          addDays(
                            date,
                            selectedMode?.code === "OVERNIGHT" && durationDays
                              ? selectedStayDays
                              : 1,
                          ),
                      );
                      const available = Boolean(
                        selectedMode &&
                        !availabilityLoading &&
                        !availabilityError &&
                        isDateAvailableForMode(day, selectedMode, occupied, 1),
                      );
                      const availableForAnyMode = modes.some(
                        (mode) =>
                          !availabilityLoading &&
                          !availabilityError &&
                          isDateAvailableForMode(day, mode, occupied, 1),
                      );
                      const availableForStart = available;
                      const availableForStayDate = Boolean(
                        selectingStay &&
                        date &&
                        day >= date &&
                        selectedNightCount >=
                          (selectedMode?.code === "OVERNIGHT" ? 1 : 2) &&
                        selectedNightCount <= OVERNIGHT_MAX_NIGHTS &&
                        overnightMode &&
                        !availabilityLoading &&
                        !availabilityError &&
                        isDateAvailableForMode(
                          date,
                          overnightMode,
                          occupied,
                          selectedNightCount,
                        ),
                      );
                      const overnightUnavailableButDayUseAvailable = Boolean(
                        selectedMode?.code === "OVERNIGHT" &&
                        dayUseMode &&
                        !availableForStart &&
                        !availableForStayDate &&
                        !availabilityLoading &&
                        !availabilityError &&
                        isDateAvailableForMode(day, dayUseMode, occupied, 1),
                      );
                      const availableForSelection =
                        availableForStart || availableForStayDate;
                      const availableForDisplay = selectedMode
                        ? availableForSelection
                        : availableForAnyMode;
                      const isBlockedOvernightSelection =
                        day === blockedOvernightSelectionDate;
                      const dayClasses = [
                        "client-calendar-day",
                        !inMonth && "outside-month",
                        day === today && "today",
                        day === date && "selected",
                        isBlockedOvernightSelection &&
                          "overnight-blocked-selected",
                        isSelectedStayDay && day !== date && "selected-stay",
                        isSelectedCheckoutDay && "checkout-candidate",
                        past && "past",
                        modes.length > 0 &&
                        inMonth &&
                        !past &&
                        !availabilityLoading &&
                        !availabilityError
                          ? availableForDisplay ||
                            overnightUnavailableButDayUseAvailable
                            ? "available"
                            : "unavailable"
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ");
                      const status = isSelectedCheckoutDay
                        ? availableForStayDate
                          ? `Saída atual até ${OVERNIGHT_CHECKOUT_TIME}; clique para incluir a noite ${selectedNightCount}`
                          : availableForStart
                            ? "Disponível para uma nova entrada — clique para trocar a data"
                            : `Saída atual até ${OVERNIGHT_CHECKOUT_TIME}`
                        : past
                          ? "Data passada"
                          : !selectedMode
                            ? availabilityLoading
                              ? "Consultando disponibilidade"
                              : availabilityError
                                ? "Disponibilidade indisponível"
                                : availableForAnyMode
                                  ? "Disponível — selecione a modalidade"
                                  : "Indisponível para todas as modalidades"
                            : availabilityLoading
                              ? "Consultando disponibilidade"
                              : availabilityError
                                ? "Disponibilidade indisponível"
                                : date && day > date
                                  ? availableForStayDate
                                    ? selectedMode.code === "OVERNIGHT"
                                      ? selectedNightCount <=
                                        Number(durationDays)
                                        ? `Noite ${selectedNightCount} incluída; clique para encurtar o período até esta noite`
                                        : `Clique para incluir a noite ${selectedNightCount} e sair em ${formatDateKey(addDays(date, selectedNightCount))}`
                                      : `${selectedNightCount} ${selectedNightCount === 1 ? "noite selecionada" : "noites selecionadas"}`
                                    : availableForStart
                                      ? "Disponível para uma nova entrada — clique para trocar a data"
                                      : overnightUnavailableButDayUseAvailable
                                        ? "Disponível para Day Use, indisponível para pernoite"
                                        : "Indisponível para esse período"
                                  : overnightUnavailableButDayUseAvailable
                                    ? isBlockedOvernightSelection
                                      ? "Indisponível para pernoite. Veja o aviso."
                                      : "Disponível para Day Use; clique para ver a disponibilidade de pernoite."
                                    : availableForStart
                                      ? "Disponível"
                                      : "Indisponível";
                      const selectedStayOrdinal = date
                        ? getCalendarDayDifference(date, day) + 1
                        : 0;
                      const dayLabel = isSelectedCheckoutDay
                        ? status
                        : isSelectedStayDay && day !== date
                          ? selectedMode?.code === "OVERNIGHT"
                            ? `Noite ${selectedStayOrdinal} incluída. Clique para encurtar o período até esta noite.`
                            : `Dia ${selectedStayOrdinal} do período selecionado. Clique para remover esta data e as seguintes do período.`
                          : isSelectedStayDay
                            ? "Entrada selecionada. Clique para limpar o período."
                            : status;
                      return (
                        <button
                          className={dayClasses}
                          type="button"
                          key={day}
                          disabled={
                            !inMonth ||
                            past ||
                            availabilityLoading ||
                            Boolean(availabilityError) ||
                            (selectedMode
                              ? !availableForSelection &&
                                !overnightUnavailableButDayUseAvailable
                              : !availableForAnyMode)
                          }
                          aria-label={`${day.slice(-2)}: ${dayLabel}`}
                          aria-pressed={isSelectedStayDay}
                          onClick={() => {
                            if (isBlockedOvernightSelection) {
                              setBlockedOvernightSelectionDate("");
                              return;
                            }
                            if (overnightUnavailableButDayUseAvailable) {
                              setBlockedOvernightSelectionDate(day);
                              return;
                            }
                            selectCalendarDate(day);
                          }}
                          style={
                            isBlockedOvernightSelection
                              ? {
                                  border: "2px solid #ff4d4f",
                                  backgroundColor: "rgba(82, 179, 122, 0.12)",
                                  color: "#77d19b",
                                  outline: "2px solid rgba(255, 77, 79, 0.4)",
                                  outlineOffset: "1px",
                                }
                              : day === date
                                ? {
                                    background: "#c4963a",
                                    borderColor: "#e8be72",
                                    color: "#fff",
                                  }
                                : undefined
                          }
                        >
                          {Number(day.slice(-2))}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="client-calendar-legend">
                <span>
                  <i className="legend-available" />
                  Disponível
                </span>
                <span>
                  <i className="legend-unavailable" />
                  Indisponível
                </span>
                <span>
                  <i className="legend-selected" />
                  Período selecionado
                </span>
              </div>
              {availabilityLoading && (
                <p className="client-calendar-message" role="status">
                  Consultando datas...
                </p>
              )}
              {availabilityError && (
                <p className="client-calendar-error" role="alert">
                  {availabilityError}
                </p>
              )}
              {conflict && date && selectedMode && (
                <p className="client-calendar-error" role="alert">
                  {selectedMode.code === "OVERNIGHT"
                    ? `Não há disponibilidade para ${durationDays} ${Number(durationDays) === 1 ? "noite" : "noites"} a partir de ${formatDateKey(date)}. Escolha outra data ou reduza a quantidade de noites.`
                    : "Esta data não está disponível para a modalidade escolhida. Escolha outra data."}
                </p>
              )}
              <div className="client-calendar-guidance">
                <p role="status">
                  {!selectedMode ? (
                    modes.length > 0 ? (
                      "Confira as datas disponíveis. Selecione a modalidade para habilitar a escolha da data."
                    ) : (
                      "Nenhuma modalidade disponível no momento."
                    )
                  ) : selectedMode.code === "OVERNIGHT" ? (
                    date && durationDays ? (
                      <>
                        {durationDays}{" "}
                        {Number(durationDays) === 1
                          ? "noite selecionada"
                          : "noites selecionadas"}{" "}
                        · Entrada às {formatTime(selectedMode.defaultStart)} em{" "}
                        {formatShortDateKey(date)} · saída em{" "}
                        {formatShortDateKey(
                          addDays(date, Number(durationDays)),
                        )}{" "}
                        até{" "}
                        <span className="client-calendar-checkout-time">
                          {OVERNIGHT_CHECKOUT_TIME}.
                          {!conflict &&
                            !availabilityLoading &&
                            !availabilityError &&
                            !blockedOvernightSelectionDate && (
                              <CircleCheck
                                className="client-calendar-availability-icon"
                                size={16}
                                role="img"
                                aria-label="Datas disponíveis para reserva"
                              />
                            )}
                        </span>
                        {!conflict &&
                          !availabilityLoading &&
                          !availabilityError &&
                          !blockedOvernightSelectionDate && (
                            <span className="client-calendar-availability-label">
                              Datas disponíveis para reserva
                            </span>
                          )}
                      </>
                    ) : (
                      `Selecione a entrada e a data de saída para definir de 1 a ${OVERNIGHT_MAX_NIGHTS} noites. A data de saída não conta como noite.`
                    )
                  ) : date ? (
                    `${formatDateKey(date)} selecionado para Day Use. Clique novamente para desmarcar.`
                  ) : (
                    "Escolha uma data para Day Use. Para pernoitar, selecione a modalidade Pernoite antes de escolher as datas."
                  )}
                </p>
                {date && (
                  <div className="client-calendar-actions">
                    <button
                      className="client-calendar-confirm"
                      type="button"
                      onClick={scrollToReservationRequest}
                      aria-controls="client-reservation-request"
                    >
                      Confirmar Data
                    </button>
                    <button
                      className="client-calendar-reset"
                      type="button"
                      onClick={clearStaySelection}
                    >
                      Limpar Data
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="client-booking-options">
              {selectedMode?.code === "OVERNIGHT" && (
                <>
                  <div className="client-date-selection">
                    <span>Noites da estadia</span>
                    <strong>{stayNightsSummary}</strong>
                  </div>
                  <div className="client-overnight-example" role="note">
                    <strong>Exemplo de pernoite</strong>
                    <span>
                      Cada pernoite equivale a uma data dormida. Segue o modelo
                      conforme as datas selecionadas: {exampleNights}{" "}
                      {exampleNights === 1 ? "pernoite" : "pernoites"} em{" "}
                      {Array.from({ length: exampleNights }, (_, index) =>
                        formatShortDateKey(addDays(exampleStartDate, index)),
                      ).join(", ")}
                      ; saída em{" "}
                      {formatShortDateKey(
                        addDays(exampleStartDate, exampleNights),
                      )}{" "}
                      até {OVERNIGHT_CHECKOUT_TIME}.
                    </span>
                  </div>
                </>
              )}
              <div className="client-date-selection">
                <span>Valor da modalidade</span>
                <strong>
                  {selectedMode?.code === "OVERNIGHT" && !durationDays
                    ? `Selecione as datas no calendário${weekendPromotions.find((item) => item.modeCode === selectedMode.code) ? ` · ${modeDisplayPrice(selectedMode)}` : ""}`
                    : selectedMode
                      ? modePrice(
                          selectedMode,
                          pricing,
                          exampleStartDate,
                          selectedMode.code === "OVERNIGHT"
                            ? Number(durationDays)
                            : 1,
                          applyWeekendRate,
                        )
                      : "Selecione uma modalidade"}
                </strong>
              </div>
              <label>
                Horário previsto
                <input
                  value={
                    selectedMode?.code === "OVERNIGHT" && !durationDays
                      ? "Selecione as datas no calendário"
                      : selectedMode
                        ? scheduleLabel(
                            selectedMode,
                            date,
                            selectedMode.code === "OVERNIGHT"
                              ? Number(durationDays)
                              : 1,
                            true,
                          )
                        : "Carregando..."
                  }
                  readOnly
                />
              </label>
              <div className="client-date-selection">
                <span>
                  {selectedMode?.code === "OVERNIGHT"
                    ? "Período escolhido"
                    : "Data escolhida"}
                </span>
                <strong>
                  {selectedDateSummary || "Selecione uma data disponível"}
                </strong>
              </div>
              <button
                id="client-reservation-request"
                ref={reservationRequestButtonRef}
                type="button"
                onClick={openBooking}
                disabled={
                  !date ||
                  modes.length === 0 ||
                  conflict ||
                  availabilityLoading ||
                  Boolean(availabilityError) ||
                  (selectedMode?.code === "OVERNIGHT" && !durationDays)
                }
              >
                Solicitar reserva
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="client-section client-gallery" id="galeria">
        <div className="client-section-heading">
          <span>Passeio visual</span>
          <h2>
            Um olhar pelo <em>Ígas</em>
          </h2>
          <i />
        </div>
        <div className="client-gallery-grid">
          {GALLERY_ITEMS.map((item, index) => (
            <figure className={item.className} key={item.src + item.className}>
              <button
                className="client-gallery-item"
                type="button"
                onClick={() => setActiveGalleryIndex(index)}
                aria-label={`Abrir ${item.type === "video" ? "vídeo" : "imagem"}: ${item.label}`}
              >
                {item.type === "video" ? (
                  <video
                    className="client-gallery-preview"
                    src={item.src}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={(event) => {
                      event.currentTarget.currentTime = 0;
                    }}
                  />
                ) : (
                  <Image
                    src={item.src}
                    alt={item.label}
                    fill
                    sizes="(max-width: 540px) calc(100vw - 32px), (max-width: 768px) 50vw, 475px"
                    loading="lazy"
                  />
                )}
                <figcaption>{item.label}</figcaption>
              </button>
            </figure>
          ))}
        </div>
      </section>

      {activeGalleryIndex !== null &&
        (() => {
          const item = GALLERY_ITEMS[activeGalleryIndex];
          const showPrevious = () =>
            setActiveGalleryIndex(
              (activeGalleryIndex - 1 + GALLERY_ITEMS.length) %
                GALLERY_ITEMS.length,
            );
          const showNext = () =>
            setActiveGalleryIndex(
              (activeGalleryIndex + 1) % GALLERY_ITEMS.length,
            );

          return (
            <div
              className="client-gallery-lightbox"
              role="dialog"
              aria-modal="true"
              aria-labelledby="gallery-lightbox-label"
              onClick={(event) => {
                if (event.target === event.currentTarget)
                  setActiveGalleryIndex(null);
              }}
            >
              <div className="client-gallery-lightbox-content">
                <div className="client-gallery-lightbox-header">
                  <p id="gallery-lightbox-label">{item.label}</p>
                  <span>
                    {activeGalleryIndex + 1} / {GALLERY_ITEMS.length}
                  </span>
                  <button
                    className="client-gallery-lightbox-close"
                    type="button"
                    onClick={() => setActiveGalleryIndex(null)}
                    aria-label="Fechar visualização"
                    ref={galleryCloseButtonRef}
                  >
                    <X size={22} />
                  </button>
                </div>
                <div className="client-gallery-lightbox-media">
                  <button
                    className="client-gallery-lightbox-nav"
                    type="button"
                    onClick={showPrevious}
                    aria-label="Mídia anterior"
                  >
                    <ChevronLeft size={28} />
                  </button>
                  {item.type === "video" ? (
                    <video
                      key={item.src}
                      src={item.src}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onLoadedMetadata={(event) => {
                        event.currentTarget.currentTime = 0;
                      }}
                      aria-label={item.label}
                    />
                  ) : (
                    <Image
                      src={item.src}
                      alt={item.label}
                      width={960}
                      height={1280}
                      sizes="(max-width: 768px) 85vw, 1000px"
                    />
                  )}
                  <button
                    className="client-gallery-lightbox-nav"
                    type="button"
                    onClick={showNext}
                    aria-label="Próxima mídia"
                  >
                    <ChevronRight size={28} />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      <section className="client-section client-beach" id="ponta-de-pedra">
        <div className="client-section-heading centered">
          <span>Passeio próximo ao Ígas</span>
          <h2>Praia de Ponta de Pedra</h2>
          <i />
          <p className="client-beach-description">
            A poucos quilômetros do Ígas Balneário, a Praia de Ponta de Pedra é
            uma ótima opção para completar o passeio, apreciar a paisagem e
            aproveitar momentos de descanso à beira d’água.
          </p>
        </div>
        <div className="client-beach-grid">
          {[
            [
              "/ponta1.jpeg",
              "Praia com guarda-sóis e mesas à beira d’água",
              "beach-one",
            ],
            ["/ponta3.jpg", "Cadeiras e palhoças na praia", "beach-two"],
            [
              "/ponta4.jpg",
              "Visitantes descansando sob palhoças",
              "beach-three",
            ],
            [
              "/ponta10.jpg",
              "Vista da praia e dos quiosques junto à água",
              "beach-four",
            ],
            [
              "/ponta6.jpg",
              "Vista aérea da praia e dos guarda-sóis",
              "beach-five",
            ],
            ["/ponta7.jpg", "Cadeiras e palhoças à beira d’água", "beach-six"],
            [
              "/ponta9.jpg",
              "Fim de tarde na Praia de Ponta de Pedra",
              "beach-seven",
            ],
          ].map(([src, label, className]) => (
            <figure className={className} key={src}>
              <Image
                src={src}
                alt={label}
                fill
                sizes="(max-width: 768px) calc(100vw - 32px), 1140px"
              />
              <figcaption>{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="client-section client-modes" id="modalidades">
        <div className="client-section-heading centered">
          <span>Opções de lazer</span>
          <h2>Modalidades disponíveis</h2>
          <i />
        </div>
        <div className="client-mode-grid">
          {modes.map((mode) => (
            <article key={mode.id}>
              <Image
                src={
                  mode.code === "OVERNIGHT"
                    ? "/igasdayusepernoite.jpeg"
                    : "/igasdayusee.jpeg"
                }
                alt={mode.name}
                width={1280}
                height={720}
                sizes="(max-width: 768px) calc(100vw - 32px), 560px"
              />
              <div>
                <h3>
                  {mode.code === "DAY_USE"
                    ? "DAY USE — Aproveite o dia no ÍGAS"
                    : mode.code === "OVERNIGHT"
                      ? "DAY USE + PERNOITE"
                      : mode.name}
                </h3>
                <p>
                  <strong>{modeDisplayPrice(mode)}</strong>
                </p>
                {mode.code === "DAY_USE" && (
                  <p className="client-mode-description">
                    O Day Use permite aproveitar nosso espaço privativo durante
                    o período contratado, das {mode.defaultStart} às{" "}
                    {endTimeForMode(mode)}, na data reservada. A reserva é
                    válida somente para o dia escolhido e não inclui pernoite.
                  </p>
                )}
                {mode.code === "OVERNIGHT" && (
                  <p className="client-mode-description">
                    Uma experiência para aproveitar o ÍGAS com mais tempo,
                    conforto e tranquilidade. O pacote Day Use + Pernoite
                    permite aproveitar o espaço a partir das {mode.defaultStart}{" "}
                    da data de entrada, permanecer durante a estadia e sair até
                    às {OVERNIGHT_CHECKOUT_TIME} do dia seguinte à última noite.
                  </p>
                )}
                <div className="client-tags">
                  <span>À partir das {mode.defaultStart}</span>
                  <span>
                    {mode.code === "OVERNIGHT"
                      ? `Saída até ${OVERNIGHT_CHECKOUT_TIME} após a última noite`
                      : mode.durationMinutes >= 1440
                        ? `Saída às ${endTimeForMode(mode)} do dia seguinte`
                        : `Saída às ${endTimeForMode(mode)}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectMode(mode.id);
                    document
                      .getElementById("reserva")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Reservar
                </button>
              </div>
            </article>
          ))}
        </div>
        {modes.some((mode) => mode.code === "OVERNIGHT") && (
          <aside
            className="client-reservation-information"
            aria-label="Informações sobre reservas e capacidade"
          >
            <header>
              <span>Planeje sua visita</span>
              <h3>Informações importantes</h3>
            </header>
            <div className="client-reservation-information-grid">
              <section>
                <h4>Como funcionamos</h4>
                <p>
                  <strong>Espaço exclusivo:</strong> Todo o ambiente é reservado
                  apenas para o seu grupo.
                </p>
                <p>
                  <strong>Sob reserva:</strong> Não trabalhamos com entrada
                  aberta ao público.
                </p>
                <p>
                  <strong>Privacidade total:</strong> Aproveite com
                  tranquilidade, sem dividir o espaço com estranhos.
                </p>
                <h4>Como garantir sua reserva?</h4>
                <p>
                  As reservas devem ser realizadas com antecedência mínima de 48
                  horas.
                </p>
                <p>
                  Para confirmar a data, é necessário o pagamento de 50% do
                  valor total. Os 50% restantes são pagos no check-in.
                </p>
                <p>
                  A reserva será confirmada após a identificação do pagamento do
                  sinal e a confirmação da disponibilidade da data.
                </p>
              </section>
              <section>
                <h4>Capacidade do espaço</h4>
                <strong>Reúna quem você ama.</strong>
                <p>
                  O ÍGAS foi pensado para receber grupos em momentos especiais,
                  com espaço, conforto e privacidade.
                </p>
                <ul>
                  <li>
                    <strong>Day Use:</strong> capacidade de até 30 pessoas.
                  </li>
                  <li>
                    <strong>Day Use + Pernoite:</strong> capacidade conforme
                    acomodação e organização do grupo, respeitando o limite
                    estabelecido para a modalidade contratada.
                  </li>
                </ul>
                <p>Consulte previamente as condições para sua reserva.</p>
              </section>
            </div>
          </aside>
        )}
      </section>

      <section className="client-section client-amenities">
        <div className="client-section-heading centered">
          <span>Estrutura completa</span>
          <h2>Diferenciais do Ígas</h2>
          <i />
        </div>
        <div className="client-amenity-grid">
          {[
            ["🏊", "Área de banho no igarapé"],
            ["🌿", "Contato com a natureza"],
            ["🛏️", "Dois quartos Climatizado"],
            ["📺🔊", "TV e som"],
            ["🎱", "Bilhar"],
            ["🏕️", "Ambiente para pernoite"],
            ["🏠", "Ambiente privativo"],
            ["🚗", "Estacionamento"],
            ["🔥", "Churrasqueira e Cozinha"],
            ["🪢", "Espaço para atar 16 redes"],
            ["📶", "Internet WIFI"],
            ["🍺", "Cervejeira"],
          ].map(([icon, label]) => (
            <div key={label}>
              <b>{icon}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="client-section client-review" id="avaliacoes">
        <div className="client-section-heading centered">
          <span>Avaliações</span>
          <h2>O que dizem nossos clientes</h2>
          <i />
        </div>
        <div className="client-testimonials">
          <p className="client-testimonials-note">
            Experiências compartilhadas por visitantes do Ígas Balneário.
          </p>
          <a
            className="client-google-reviews-link"
            href={GOOGLE_MAPS_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver comentários no Google
          </a>
          <div
            className="client-testimonials-viewport"
            role="region"
            aria-label="Depoimentos de clientes"
            tabIndex={0}
          >
            <div className="client-testimonials-track">
              {[0, 1].map((group) => (
                <div
                  className="client-testimonial-group"
                  key={group}
                  aria-hidden={group === 1}
                >
                  {TESTIMONIALS.map((testimonial, index) => (
                    <article
                      className="client-testimonial-card"
                      key={`${group}-${index}`}
                    >
                      <div className="client-testimonial-author">
                        <span className="client-testimonial-avatar">
                          <Image
                            src={testimonial.image}
                            alt={`Foto de ${testimonial.name}`}
                            fill
                            sizes="42px"
                            style={{
                              transform: `scale(${testimonial.avatarScale}) translate(${testimonial.avatarOffsetX}%, ${testimonial.avatarOffsetY}%)`,
                            }}
                          />
                        </span>
                        <div>
                          <strong>{testimonial.name}</strong>
                          <small>{testimonial.visitType}</small>
                        </div>
                      </div>
                      <div
                        className="client-testimonial-stars"
                        aria-label={`${testimonial.rating} de 5 estrelas`}
                      >
                        {Array.from({ length: 5 }, (_, star) => (
                          <span
                            className={
                              star < testimonial.rating ? "active" : ""
                            }
                            key={star}
                            aria-hidden="true"
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      <p>“{testimonial.text}”</p>
                    </article>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="client-review-share">
          <button type="button" onClick={shareIgasOnWhatsApp}>
            <WhatsAppIcon size={20} />
            Compartilhar o app com amigos
          </button>
        </div>
      </section>

      <section className="client-section client-location" id="localizacao">
        <div className="client-location-content">
          <div className="client-section-heading">
            <h2>Localização</h2>
            <i />
          </div>
          <iframe
            className="client-location-map"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d5174.24834703398!2d-54.91194645226789!3d-2.4780241358125696!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x928851cc31e4cd95%3A0xa7d327d20932fcac!2sBalne%C3%A1rio%20IGAS!5e0!3m2!1spt-BR!2sbr!4v1796598986881!5m2!1spt-BR!2sbr"
            title="Localização do Balneário ÍGAS no Google Maps"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
          <address>
            Ramal dos Macacos – Ponta de Pedras
            <br />
            Santarém / PA – CEP 68109-000
          </address>
          <a
            className="client-location-directions"
            href="https://www.google.com/maps/dir/?api=1&destination=-2.4780241358125696%2C-54.91194645226789"
            target="_blank"
            rel="noopener noreferrer"
          >
            <MapPin size={16} aria-hidden="true" />
            Como chegar
          </a>
        </div>
      </section>

      <footer className="client-footer">
        <strong>♛ BALNEÁRIO ÍGAS</strong>
        <p>Seu lazer, nossa prioridade</p>
        <nav>
          <a href="#inicio">Início</a>
          <a href="#galeria">Galeria</a>
          <a href="#modalidades">Modalidades</a>
          <a href="#avaliacoes">Avaliações</a>
          <a href="#localizacao">Localização</a>
        </nav>
        <small>
          © {new Date().getFullYear()} Ígas Balneário. Todos os direitos
          reservados.
        </small>
      </footer>

      {bookingOpen && (
        <div
          className="client-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <div className="client-modal">
            <button
              className="client-modal-close"
              type="button"
              onClick={() => setBookingOpen(false)}
              aria-label="Fechar"
            >
              ✕
            </button>
            <h2 id="booking-modal-title">Confirmar solicitação</h2>
            <p>
              {selectedMode?.name} —{" "}
              {selectedMode?.code === "OVERNIGHT" && !durationDays
                ? "Selecione as datas no calendário"
                : selectedMode
                  ? modePrice(
                      selectedMode,
                      pricing,
                      exampleStartDate,
                      selectedMode.code === "OVERNIGHT"
                        ? Number(durationDays)
                        : 1,
                      applyWeekendRate,
                    )
                  : ""}
              {" — "}
              {selectedMode?.code === "OVERNIGHT" && !durationDays
                ? "Selecione as datas no calendário"
                : selectedMode
                  ? scheduleLabel(
                      selectedMode,
                      date,
                      selectedMode.code === "OVERNIGHT"
                        ? Number(durationDays)
                        : 1,
                      true,
                    )
                  : ""}
            </p>
            <form className="public-booking-form" onSubmit={submit}>
              <label>
                Nome completo
                <input
                  value={guestName}
                  onChange={(event) =>
                    setGuestName(uppercaseName(event.target.value))
                  }
                  required
                  maxLength={120}
                />
              </label>
              <label>
                Telefone ou WhatsApp <span>(somente números com DDD)</span>
                <input
                  type="tel"
                  value={guestContact}
                  onChange={(event) =>
                    setGuestContact(
                      event.target.value.replace(/\D/g, "").slice(0, 11),
                    )
                  }
                  inputMode="numeric"
                  pattern="[0-9]{10,11}"
                  required
                  maxLength={11}
                  minLength={10}
                  title="Digite apenas os 10 ou 11 números do telefone, incluindo o DDD."
                />
              </label>
              <div className="public-form-grid">
                <label>
                  CPF
                  <input
                    type="text"
                    value={guestCpf}
                    onChange={(event) =>
                      setGuestCpf(formatCpf(event.target.value))
                    }
                    placeholder="000.000.000-00"
                    required
                    inputMode="numeric"
                    maxLength={14}
                    title="Digite os 11 números do CPF."
                  />
                </label>
                <label>
                  Modalidade
                  <select
                    value={modeId}
                    onChange={(event) => selectMode(event.target.value)}
                    required
                  >
                    {modes.map((mode) => (
                      <option value={mode.id} key={mode.id}>
                        {mode.code === "OVERNIGHT"
                          ? mode.name
                          : `${mode.name} — ${modeDisplayPrice(mode)}`}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {selectedMode?.code === "OVERNIGHT" && (
                <>
                  <div className="client-date-selection">
                    <span>Noites da estadia</span>
                    <strong>{stayNightsSummary}</strong>
                  </div>
                  <p className="client-deposit-note">
                    {overnightTotal !== null && overnightDeposit ? (
                      <>
                        <CircleAlert
                          className="client-deposit-alert"
                          size={15}
                          aria-hidden="true"
                        />
                        <span>
                          Sinal (<strong>50%</strong>) para confirmar:{" "}
                          <strong>{overnightDeposit}</strong>. Restante no
                          check-in: <strong>{overnightDeposit}</strong>.
                        </span>
                      </>
                    ) : (
                      <>
                        <CircleAlert
                          className="client-deposit-alert"
                          size={15}
                          aria-hidden="true"
                        />
                        <span>
                          Sinal de <strong>50%</strong> para confirmar; restante
                          no check-in.
                        </span>
                      </>
                    )}
                  </p>
                </>
              )}
              <div className="client-date-selection">
                <span>
                  {selectedMode?.code === "OVERNIGHT"
                    ? "Período escolhido"
                    : "Data escolhida"}
                </span>
                <strong>
                  {selectedDateSummary || "Selecione uma data no calendário"}
                </strong>
              </div>
              {conflict && date && selectedMode && (
                <p className="client-form-error" role="alert">
                  {selectedMode.code === "OVERNIGHT"
                    ? `Não há disponibilidade para ${durationDays} ${Number(durationDays) === 1 ? "noite" : "noites"} a partir de ${formatDateKey(date)}. Escolha outra data ou reduza a quantidade de noites.`
                    : "Esta data não está disponível para a modalidade escolhida. Escolha outra data."}
                </p>
              )}
              <label>
                Endereço
                <input
                  value={guestAddress}
                  onChange={(event) => setGuestAddress(event.target.value)}
                  required
                  maxLength={300}
                />
              </label>
              <label>
                Observações <span>(opcional)</span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  maxLength={2000}
                  rows={3}
                />
              </label>
              {error && <p className="client-form-error">{error}</p>}
              <button
                className="client-modal-submit"
                type="submit"
                disabled={
                  loading ||
                  modes.length === 0 ||
                  !date ||
                  !guestAddress.trim() ||
                  conflict ||
                  (selectedMode?.code === "OVERNIGHT" && !durationDays)
                }
              >
                {loading ? "Enviando..." : "Confirmar reserva ✦"}
              </button>
            </form>
          </div>
        </div>
      )}

      {successOpen && (
        <div className="client-success-overlay" role="dialog" aria-modal="true">
          <div>
            <span>✨</span>
            <h2>Solicitação enviada</h2>
            <p>
              <strong>Obrigatório enviar mensagem!</strong>
            </p>
            <p>
              Para finalizar sua reserva, escolha com quem deseja enviar as
              últimas informações!
            </p>
            <div className="client-whatsapp-contacts">
              {WHATSAPP_CONTACTS.map((contact) => (
                <a
                  className="client-whatsapp-contact"
                  href={`https://wa.me/${contact.phone}?text=${encodeURIComponent(whatsappMessage)}`}
                  key={contact.name}
                  target="_blank"
                  rel="noreferrer"
                  onClick={returnToClientHome}
                >
                  <span
                    className="client-whatsapp-contact-icon"
                    aria-hidden="true"
                  >
                    <WhatsAppIcon size={23} />
                  </span>
                  <span className="client-whatsapp-contact-info">
                    <strong>{contact.name}</strong>
                    <small>{contact.displayPhone}</small>
                  </span>
                  <span className="client-whatsapp-contact-action">
                    Conversar <span aria-hidden="true">↗</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
