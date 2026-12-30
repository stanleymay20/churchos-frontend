/** Build-time settings. Every service is optional: when one is missing the app says so
 *  instead of calling localhost or showing invented data. */
const read = (value?: string) => (value || '').trim();

export const API_URL = read(process.env.REACT_APP_API_URL).replace(/\/+$/, '');
export const FIREBASE = {
  apiKey: read(process.env.REACT_APP_FIREBASE_API_KEY),
  authDomain: read(process.env.REACT_APP_FIREBASE_AUTH_DOMAIN),
  projectId: read(process.env.REACT_APP_FIREBASE_PROJECT_ID),
  appId: read(process.env.REACT_APP_FIREBASE_APP_ID),
};
export const apiConfigured = /^https?:\/\//.test(API_URL);
export const signInConfigured = apiConfigured && Object.values(FIREBASE).every(Boolean);
