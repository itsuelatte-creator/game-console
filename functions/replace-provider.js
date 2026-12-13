const googleProvider = "google.com";

async function lookup(find) {
  try {
    return await find();
  } catch (error) {
    if (error.code === "auth/user-not-found") return null;
    throw error;
  }
}

export async function replaceProvider({ auth, uid, currentSubject, identity, error }) {
  if (identity.sub === currentSubject) return { changed: false };

  const [providerOwner, emailOwner] = await Promise.all([
    lookup(() => auth.getUserByProviderUid(googleProvider, identity.sub)),
    lookup(() => auth.getUserByEmail(identity.email))
  ]);
  const conflict = () => error("already-exists", "This Google account is connected to another user.");
  if ([providerOwner, emailOwner].some(owner => owner && owner.uid !== uid)) throw conflict();

  try {
    // Submit the old provider removal and new provider link in one Auth update.
    const updated = await auth.updateUser(uid, {
      email: identity.email,
      emailVerified: true,
      providersToUnlink: [googleProvider],
      providerToLink: { providerId: googleProvider, uid: identity.sub, email: identity.email }
    });
    if (updated.providerData.find(entry => entry.providerId === googleProvider)?.uid !== identity.sub) {
      throw error("internal", "The provider update could not be confirmed.");
    }
  } catch (cause) {
    if (["auth/email-already-exists", "auth/credential-already-in-use", "auth/provider-already-linked"].includes(cause.code)) {
      throw conflict();
    }
    throw cause;
  }

  await auth.revokeRefreshTokens(uid);
  return { changed: true };
}
