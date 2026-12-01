/** Development defaults. The production build swaps this file for environment.prod.ts (see angular.json). */
export const environment = {
  production: false,
  // Empty on purpose: local sign-ups are simulated and never reach the real Formspree list.
  // Point this at a separate test form to exercise the real request locally.
  waitlistEndpoint: ''
};
