# Sleek Café Management

A mobile app for running PS5 stations at a gaming café. Players scan a QR code to start a timer, and staff can see and stop every session from their own device.

**Status:** planning. The app has not been built yet.

## Planned for the first version

One app with two views, for a single café.

**Play (customers)**
- Enter a nickname and scan the station's QR code to start a session
- See the station and elapsed time, and end the session
- Return to the running timer after restarting the app

**Manage (staff)**
- See every station as Available or In use, with the player and elapsed time
- Start a session for a walk-in, or end any active session

Payments, pricing, reservations, SMS login and console control are not part of the first version.

## Tech stack

- React Native with Expo and TypeScript
- Supabase for the database, sign-in and live updates
