export const OVERNIGHT_CHECKOUT_TIME = "20:00";
export const OVERNIGHT_MAX_NIGHTS = 5;

export function getOvernightDurationMinutes(nights: number, startTime = "08:00") {
  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [checkoutHour, checkoutMinute] = OVERNIGHT_CHECKOUT_TIME.split(":").map(Number);
  const minutesUntilCheckout = checkoutHour * 60 + checkoutMinute - (startHour * 60 + startMinute);
  return nights * 1440 + minutesUntilCheckout;
}
