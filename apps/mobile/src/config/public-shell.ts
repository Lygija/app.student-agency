/** The public preview is the actual Expo UI with backend-dependent functionality closed.
 *  Mock mode remains only for development/tests and existing design workflows. */
export const isPublicShell = process.env.EXPO_PUBLIC_APP_MODE === 'public-shell';
