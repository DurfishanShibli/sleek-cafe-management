# Sleek Café Management

A mobile app for running PS5 stations at a gaming café. Players scan a QR code to start a timer, and staff can see and stop every session from their own device.

**Status:** first version built and tested against a live Supabase project. Next is a test on two phones.

## The app

One app with two views, for a single café.

**Play (customers)**
- Enter a nickname and scan the station's QR code to start a session
- See the station, elapsed time and cost so far, and end the session
- Return to the running timer after restarting the app

**Manage (staff)**
- See every station as Available or In use, with the player, elapsed time and cost so far
- Start a session for a walk-in, or end any active session and see the total
- Add stations, and show or print the QR code for each one
- Set a separate hourly rate for each station. The rate is locked while someone is playing on it

Rates are whole rupees per hour, charged by the second and rounded to the nearest rupee. A finished session keeps the rate it was played at.

Taking payments, reservations, SMS login and console control are not part of the first version.

## Run it

You need Node 22.13 or newer and the Expo Go app on a phone.

```sh
npm install
cp .env.example .env.local   # then fill in the two Supabase values
npm start                    # scan the code with your phone
```

## Set up Supabase

You need the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and an empty Supabase project. Do this once.

1. Link the project, then create the tables, the four stations and the sign-in settings:

   ```sh
   supabase login
   supabase link --project-ref <project-ref>
   supabase db push --remote --include-seed
   supabase config push
   ```

2. Put the project URL and **publishable** key in `.env.local`. Both are in the project's API settings.

3. Create `.secrets/supabase.env` for the staff account. Git ignores this folder. The secret key gives full access to the database, so never put it in the app or in `.env.local`.

   ```sh
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_SECRET_KEY=<secret key>
   STAFF_EMAIL=<email staff will sign in with>
   STAFF_PASSWORD=<a strong password>
   ```

4. Run `npm run create-staff`. Run it again at any time to reset the password.

## Station QR codes

To print the first four, open [qr-codes/print.html](qr-codes/print.html) in a browser. For stations added later, open the station's settings under **Manage** and choose **Print QR code**.

## Development

| Command | What it does |
|---|---|
| `npm test` | App tests, then database tests in an in-memory Postgres |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |

Work happens in small branches off `main` that are merged as soon as the checks pass, then deleted.

## Tech stack

- React Native with Expo and TypeScript
- Supabase for the database, sign-in and live updates
