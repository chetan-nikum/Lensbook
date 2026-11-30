# Lensbook – Photography Booking Platform (Next.js)

Problem statement 27: *Book photographers for events.*

## Features (from the description)
| Feature | Route | File |
|---|---|---|
| Portfolio gallery (filter + lightbox) | `/portfolio` | `components/PortfolioGallery.js` |
| Booking calendar (busy dates blocked) | `/book` | `components/Calendar.js`, `components/BookingForm.js` |
| Package comparison | `/packages` | `app/packages/page.js` |
| Payment dashboard (advance / balance) | `/dashboard` | `components/PaymentDashboard.js` |

## Run it
```bash
npm install
npm run dev     # http://localhost:3000
```
Production check: `npm run build && npm start`.

## How it works
- Next.js App Router, plain JavaScript, no database, no extra libraries.
- Bookings and payments are saved in the browser's `localStorage` (`lib/store.js`), so data stays after refresh. "Restore sample data" on the dashboard resets it.
- Payments are simulated: choosing UPI/Card/Net banking just records the payment.
- Photos are CSS-drawn placeholders (`components/Frame.js`). To use real images, put files in `/public` and swap `<Frame>` for `next/image`.
- Packages, photographers and busy dates live in `lib/data.js`. Edit them there.

## Ideas to extend
Add a real backend (Next.js route handlers + MongoDB/PostgreSQL), login, Razorpay checkout, email confirmations.
