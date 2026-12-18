// Change the text here. Set heroImage to "/hero.jpg" after you put hero.jpg
// into the frontend/public folder.
export const SITE = {
  name: "Ella Beauty",
  tagline: "Your next look starts here.",
  intro:
    "Browse our services and stylists, then pick a time that suits you. Booking takes less than a minute.",
  heroImage:"/images/hero.jpg",
};

export function formatPrice(amount) {
  return `RWF ${Number(amount).toLocaleString("en-US")}`;
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  if (!rest) return `${hours} h`;
  return `${hours} h ${rest} min`;
}
