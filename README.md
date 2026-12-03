# Mark Travel Mate

**Your Journey, Simplified.**

A responsive, browser-based prototype for Mark Travel Mate, based on the earlier Travel Mate booking experience and expanded into a multi-operator bus travel marketplace.

## Included workflows

### Customer / passenger accounts
- Create a customer account and sign in.
- Search available trips by departure, destination and date.
- Compare approved operators, vehicles, departure times, fares and remaining seats.
- Make a demonstration reservation and view upcoming, past and cancelled booking tabs.

### Driver accounts and vetting
- Register a dedicated driver account.
- Submit licence number and expiry date, a licence file, vehicle plate, make, model, year, colour, passenger capacity and a vehicle photo.
- Remain in **Pending** status until an administrator reviews and approves or rejects the application.
- View verification status and any trips assigned by an operator after approval.

### Bus company / transport operator accounts
- Register a company with business name, registration number, contact details, address and company registration document.
- Remain in **Pending** status until an administrator approves the company.
- After approval, register multiple buses with plate, make, model, year, colour, capacity, seating configuration, vehicle photo and supporting vehicle document.
- Each newly added bus has its own pending review before it can be used on published trips.
- Publish trips using an approved bus, select departure/destination/date/times/fare, and optionally assign an approved driver.
- Review the company's scheduled services, fleet and passenger bookings.

### Super administrator
- Sign in through the administrator account (there is no public admin registration option).
- Review, approve or reject transport company applications, driver applications and fleet vehicles.
- View users, fleet, trips and passenger reservations.

## Open the application

This first delivery is a **static, front-end prototype** and does not require a build step. The stylesheet loads Manrope and DM Sans from Google Fonts when an internet connection is available; system sans-serif fallbacks are used when it is not.

1. Extract the ZIP archive.
2. Open the `Mark-Travel-Mate` folder.
3. Start a local server from that folder:

   ```bash
   python -m http.server 8000
   ```

4. Open `http://localhost:8000` in a modern browser.

You can also open `index.html` directly, but using a local server is recommended for browser security features.

## Demonstration administrator account

Use these details to inspect the approval dashboard:

- **Email:** `admin@marktravelmate.demo`
- **Password:** `MarkDemo2026!`

This is a local demonstration account only. It is not suitable for a live public deployment. A production platform must create administrator accounts securely on the server and must not ship shared administrator credentials in front-end code.

## Demonstration data and persistence

- The prototype starts with two example transport operators, two example buses and several sample departures.
- New accounts, applications, fleet records, trips and bookings are saved in the browser's `localStorage` on the current device/browser.
- Data is not synchronised between devices, browsers or users. Clearing the browser's site data will remove the demonstration workspace.
- To reset the prototype to its initial sample data, open the browser developer console and run:

  ```js
  localStorage.removeItem('markTravelMate.demo.v1');
  location.reload();
  ```

## Important limitations before public launch

This version demonstrates the workflows and screens; it is **not yet a production booking platform**.

- **Authentication and authorisation:** account records are held in browser storage. SHA-256 is used only to avoid displaying plain-text passwords in the local demo; this is not a substitute for server-side password hashing, secure sessions, MFA for administrators or access-control enforcement.
- **Personal and vehicle documents:** the app records selected file names for demonstration only. The documents themselves are not uploaded, transmitted or securely stored. A live release needs private server-side/object storage, access controls, malware scanning, retention rules and audit trails.
- **Vetting:** approval buttons demonstrate the workflow. They do not verify a driver's licence, company registration or vehicle documents with an official authority.
- **Bookings and payments:** a demo reservation is stored locally. No payment is processed, no money is collected and no real ticket is issued. Payment-provider integration, server-side booking locks, refunds and notifications are still required.
- **Availability:** seat counts are calculated from this browser's local demo records. They are not shared or protected against concurrent reservations by different customers.
- **GPS and notifications:** live vehicle tracking, SMS, WhatsApp and email notifications are not connected.
- **Operational/legal readiness:** before launch, confirm fares, routes, schedules, company/driver eligibility, insurance and vehicle compliance requirements, privacy notices, terms, support procedures and dispute/refund policies.

## Publish a static preview on GitHub Pages

1. Create a GitHub repository, for example `mark-travel-mate`.
2. Upload the contents of this folder to the repository root (make sure `index.html` stays at the root).
3. In GitHub, open **Settings → Pages**.
4. Select **Deploy from a branch**, choose `main` and `/(root)`, then save.
5. Open the Pages URL shown by GitHub and test on desktop and mobile.

GitHub Pages can host this front-end preview. It cannot host the Node.js API, private document storage, database or production authentication required for a real multi-user service.

## Project files

```text
Mark-Travel-Mate/
├── index.html
├── styles.css
├── app.js
├── README.md
├── .nojekyll
└── assets/
    └── mark-travel-mate-logo.png
```

## Branding

The included logo/banner uses the approved Mark Travel Mate gold-and-black direction and the tagline **YOUR JOURNEY, SIMPLIFIED.** The design uses responsive layouts for desktop and mobile, with the original Home / Book / Trips / Profile navigation concept retained for passengers.
