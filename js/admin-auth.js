import { auth, db } from "./firebase-config.js";

export const adminDb = db;

export async function getAdmin() {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user?.providerData.some(provider =>
    provider.providerId === "google.com" && provider.email === "itsuelatte@gmail.com"
  )) return null;

  const { claims } = await user.getIdTokenResult();
  return claims.email === "itsuelatte@gmail.com" && claims.email_verified === true &&
    claims.firebase?.identities?.["google.com"]?.length && auth.currentUser === user
    ? user : null;
}

export async function hasAdminSession() {
  return Boolean(await getAdmin());
}
