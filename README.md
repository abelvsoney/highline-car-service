# Highline Luxury Car Service

[Open the live site](https://abelvsoney.github.io/highline-car-service/)

A React and TypeScript frontend for exploring chauffeured travel and trying an editable reservation. The planner and inquiry form work locally. Use sample information.

## Run locally

Use Node.js 24 and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the address Vite prints, normally [localhost:5173](http://localhost:5173). No keys, server account or environment file are needed.

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Strict TypeScript for the app and unit tests |
| `npm run lint` | ESLint, TypeScript rules and React Hooks |
| `npm test` | Vitest checks for dates, input validation, trip transitions, capacity and fares |
| `npm run build` | Type check and produce a static site in `dist/` |
| `npm run build:pages` | Build for the GitHub Pages project URL with direct route entries |
| `npm run preview` | Serve the most recent build, normally at [localhost:4173](http://localhost:4173) |
| `npm run test:e2e` | Run the Playwright browser suite against the latest build using a temporary, local Vite preview |

In PowerShell, use `npm.cmd` if the local execution policy blocks `npm.ps1`.

Run `npm run build` before `npm run test:e2e`. Browser checks use reduced motion by default. Set the environment variable `TEST_MOTION` to `on` to run them with animations enabled. The tests use installed Google Chrome by default. To use Playwright Chromium, run `npx playwright install chromium` and set `BROWSER_CHANNEL=chromium` in your shell. Navigation requests in the tests receive the exact built HTML to avoid local HTTP injection. Scripts, images, fonts and styles load through Vite preview. Check a direct deep link separately when testing a host.

## Explore before booking

- On the homepage, expand **Trip details** to add checked bags and choose a vehicle that fits. Airport and cruise routes also reveal a flight number or ship field. Continue to review these preferences in the reservation.
- On **Service areas**, choose one of six stops, reverse the route, then compare sample fares or open the planner. The SVG map is schematic. Place suggestions, mileage and travel times come from local data.
- **Rates** compares one-way, round-trip and hourly estimates. Selecting an eligible class carries the route and vehicle into the reservation. The estimate excludes extras and gratuity. The group inquiry opens an editable message for larger parties.
- **Fleet** links to an exterior and interior gallery for each class. On `/fleet/compare`, switch between interior and exterior photos for two or three classes, compare capacity and fares, then select a vehicle to carry it into the planner.
- Airport and cruise service pages include pickup guides. Desktop and mobile navigation support separate links and expandable menus. Escape closes the active menu.

## Passenger account

Open **Sign in** using the account icon beside Book Now or the mobile menu. **Use sample account** opens a fictional passenger with upcoming, completed and cancelled rides. The same sample credentials appear on the sign-in page. Guest checkout stays available.

1. Open the next ride to inspect the vehicle, itinerary and itemized fare. Try rescheduling, confirming or backing out of a cancellation, and booking again with fresh dates.
2. Edit **Saved places**, then type a label like Home in a pickup or destination field. Edit **Profile** and choose **Use my details** at Passenger to copy your preferences.
3. Complete the checkout and open **My bookings** from the confirmation. The new trip appears with the same reference. Sign out to clear the account and trip draft.
4. Try **Create account** with fictional data to start with an empty account. **Forgot password?** opens a reset preview. There is no authentication server, password storage or email delivery. A temporary account cannot be reopened after signing out or refreshing.

The only optional browser storage is a single flag, `highline.sample=yes`. Remember me reopens a fresh fictional account. It cannot restore edits, new trips or credentials.

## Try the booking

1. On Home, choose Seattle-Tacoma International Airport and Bellevue. Use a future Pacific date, four passengers and **Round trip**. Enter a later return time. Continue to check the airport direction, add a fictional flight number and set three bags.
2. The sedan is too small. Choose the SUV for $297.00 round trip. Add meet & greet, one child seat and one extra outbound stop. Give the stop an address. Selecting 15% gratuity brings the estimate to **$410.55**.
3. Choose **Use sample details**, then review the journey, vehicle, extras and passenger. Edit any section. Try seven passengers to see the vehicle requirement change. Select a compatible vehicle to return to review.
4. Continue to payment. The visual card shows the passenger’s name and a fixed masked number. **Complete itinerary** validates the draft, then opens a printable itinerary with the selected vehicle, pickup times, stops, passenger details and fare breakdown. Use **Book Another Ride** to start over.
5. For an hourly trip, use quarter-hour increments from 0.25 to 24 hours. The itinerary can include stops. Airport and cruise transfers support either direction. Round trips reverse the two endpoints and use the same party and vehicle.

### Multi-city trips and luggage

Multi-city trips have at least two independently scheduled rides. The first destination suggests the next pickup, which can be changed. Enter increasing Pacific pickup times. Each ride has its own base charge and mileage allowance. Passengers, luggage and vehicle class apply to all rides. Terminal-specific details, meet & greet and extra stops apply to the first ride in a multi-city trip.

A checked bag uses one sample luggage space. Carry-ons use one space per pair, rounded up. Each selected oversized category counts as one piece using two spaces. Personal items are listed separately. Enter extra pieces and dimensions in the notes. These assumptions support comparison only.

## How fares work

All rates, route lengths and durations are fictional examples. The UI computes the estimate from current selections. Before vehicle selection it shows the starting price for the first compatible class when there is enough route information.

| Class | First 15 miles per transfer | Additional mile | Hourly |
| --- | ---: | ---: | ---: |
| Executive Sedan | $95 | $3.50 | $110 |
| Luxury SUV | $135 | $4.50 | $145 |
| Executive Van | $195 | $6 | $195 |

Each return leg has its own base fare and mileage allowance. Hourly service uses hours times the hourly rate. A meet & greet costs $25 at the first eligible terminal pickup, including a return pickup. Child seats are $15 each per booking, up to three and no more than the passenger count. A one-way transfer and each leg of a round trip allow up to three extra stops at $20 each. Stops are flat additions and do not reroute the distance estimate. Gratuity defaults to zero. Choose 10%, 15% or 20% of fare plus extras, or enter a custom USD amount up to $9,999.99. There are no simulated taxes or mandatory fees.

In the SUV example, each leg is $135 plus three miles at $4.50. Extras add $60 to the $297 fare. 15% of $357 is $53.55. All amounts are calculated in cents, percentage tips round once to the nearest cent and `Intl.NumberFormat` formats USD.

## Implementation and data

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` and `src/pages/` | BrowserRouter, public pages, service slugs, reservation stage routes, shared layout and focus management |
| `src/components/` | Shared fields, fleet tabs, responsive images, service lists, metadata and FAQs |
| `src/data/content.ts` | Edit vehicle models, capacity, services and sample business content here |
| `src/data/locations.ts` | Local suggestions, aliases and route pairs keyed by place IDs. Each tuple contains miles and minutes. Unlisted pairs use a labeled 15-mile, 30-minute demo fallback |
| `src/account/` and `src/pages/Account.tsx` | Passenger screens, fictional sample data, session state and saved rides |
| `src/booking/Booking.tsx` and `model.ts` | React Context, in-memory controlled draft, dependent field cleanup and vehicle eligibility |
| `src/booking/pricing.ts` | Change rates in USD cents, limits and extra charges here. Keep explanatory copy and expected test values in sync |
| `src/booking/validation.ts` | Required fields, route comparisons, wall-clock checks, duration, stops, gratuity and passenger validation |
| `src/booking/` views | Journey, location combobox, vehicle and passenger forms, extras, itemized estimate, review, payment and printable confirmation |
| `src/styles/` | Brand tokens, component layouts, responsive and print rules |
| `tests/` | Pure function tests with a supplied clock and browser scenarios using fictional data |

The white navigation and navy opening spread give the original gold emblem room beside the Playfair Display headline. Montserrat carries labels, controls and body copy. The planner separates the route from timing and capacity. Photography follows the planner so text and controls keep consistent contrast. The journey summary shows the selected service and switches to the chosen vehicle as soon as the passenger picks one. The compact header uses the supplied gold emblem up to 580 px. Wider layouts show the horizontal Highline logo. Both keep the booking action visible. The fleet uses tabs, and the reservation uses native radio inputs for a single required choice. The map draws the selected route from pickup to destination, including when the route is reversed. Short transitions highlight changes to vehicle details, dates, times and fares. Supporting browsers reveal editorial photographs and gold rules as they enter the viewport. The site respects reduced motion and keeps all controls available without animation.

All images and fonts are local. See [asset credits](ASSET_CREDITS.md) for sources, licenses and limitations.

## Using the controls

- Choose a location from the local results or type an address. Recognized airports and cruise terminals reveal the corresponding journey fields. You can change the service explicitly or use **Use a different address** in the terminal picker.
- The calendar opens on the chosen day or the first eligible Pacific date. Use Today, Tomorrow or the month heading to jump. Arrow keys move by day or week, Home and End move within a week, Page Up and Page Down change the month, and Shift with either changes the year. Enter selects a day. Escape cancels.
- Set the hour, minutes and AM or PM, then use **Set time**. Quarter-hour buttons are shortcuts. Enter any exact minute using the keyboard. A new time on the same day suggests a future slot. The summary uses the same 12-hour clock in Pacific Time.
- Use + and −, the arrow keys or direct entry for passengers, luggage and hourly duration. The first suitable vehicle is recommended, with incompatible classes listed last. If a review edit invalidates the current choice, the form explains the new capacity requirement.
- The journey summary keeps the selected vehicle, fare items and total together. On shorter screens it scrolls with the page until the total is visible. On mobile, tap the fare bar to expand or collapse the details.
- The first mobile action follows the journey fields. Later steps keep the action and selected fare in view, returning the action to normal document flow during text entry. The unpriced summary is compact until an estimate is available.
- `src/components/FieldMenu.tsx` anchors fixed choices and address suggestions to the same field layout. Both open upward when space is limited below the input. `src/components/Pickers.tsx` retains dedicated dialogs for the custom calendar and time controls. `src/booking/dates.ts` keeps day calculations and clock conversions separate from Pacific validation. `tests/controls.test.ts` covers date boundaries, clock handling and terminal recognition.

## Validation and demo boundaries

- The planner accepts free text and offers local suggestions. Search with a place name or alias, use arrows and Enter to select, or Escape to keep text. No geocoding, map or traffic service is involved.
- Dates use America/Los_Angeles. Each wall time is checked against both contemporary Pacific offsets. Spring gaps and repeated autumn hours require a different time. Return pickup must follow outbound pickup. The example does not check a real vehicle schedule or turnaround time.
- Each step has a route under `/reservation`. Back and Forward use browser history. Guards check the furthest reached step and its prerequisites. A fresh deep link to payment or confirmation restarts at Journey. Edit returns to review or the first step needing attention. Changing the trip type clears inapplicable values.
- The draft persists across client-side navigation. Selecting a fare or starting a route from the map creates a fresh itinerary. Rates also lets a rider resume a scheduled draft without applying a new quote. Refresh and explicit reset clear it. Completion replaces it with an in-memory receipt for the confirmation view. No URLs contain passenger data. The app makes no form requests and keeps passenger data in React state only. A browser can offer autofill or retain a user-initiated printout. Use fictional details only.
- The call links use a fictional Seattle number, (206) 555-0123. Replace `reservationsPhone` in `src/data/content.ts` with an approved US number before release. The journey reference is generated locally and cannot retrieve a booking.
- No backend, live pricing, availability, coverage check, real authentication, tracking, actual reservation, payment integration, email or inquiry delivery is included. The fixed card has no editable fields. The demonstration always succeeds for valid input. Service descriptions, vehicle specifications, imagery, policies and fares need operator approval before commercial use.

## Static hosting

The public site uses GitHub Pages at `/highline-car-service/`. Run `npm run build:pages` and `npm run preview -- --mode pages` to check that path locally. The Pages build includes an HTML entry for each supported route, a branded 404 fallback and a `.nojekyll` file. Refreshing a reservation URL still resets the in-memory draft.

Source lives on `main`. To update the live site, publish only the contents of the Pages build in `dist/`, including `.nojekyll`, to the root of the `gh-pages` branch. Pushing source alone does not update the site.

For a future Netlify deployment at the domain root, choose Node 24, build with `npm run build` and set the publish directory to `dist`. Vite copies `public/_redirects` into that directory. Its `/* /index.html 200` rewrite lets the client router handle direct visits such as `/services/cruise-transfers`. On another host, serve existing static files first and rewrite remaining navigation requests to `/index.html`. Test a deep-link refresh and an unknown slug. The client fallback is a branded page with a successful HTTP response. True HTTP 404 status and route-specific initial HTML would require server or prerender support.

Only publish the contents of the production output. Never expose a development server or the working directory as the site.
