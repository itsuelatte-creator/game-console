import { app } from "./firebase-config.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";

const functions = getFunctions(app, "asia-northeast3");
const begin = httpsCallable(functions, "beginGoogleAccountChange");
const finish = httpsCallable(functions, "finishGoogleAccountChange");
let googleLibrary;

function loadGoogleLibrary() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  googleLibrary ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      googleLibrary = undefined;
      script.remove();
      reject(new Error("Google sign-in could not be loaded"));
    };
    document.head.append(script);
  });
  return googleLibrary;
}

export async function showReplacementAccountPicker(container, { isActive, onSubmitting, onSelected, onError }) {
  const [{ data }, google] = await Promise.all([begin(), loadGoogleLibrary()]);
  if (!isActive()) return;
  google.initialize({
    client_id: data.clientId,
    nonce: data.nonce,
    auto_select: false,
    callback: async ({ credential }) => {
      if (!isActive()) return;
      onSubmitting();
      container.replaceChildren();
      try {
        const response = await finish({ credential });
        await onSelected(response.data.changed);
      } catch (error) {
        onError(error);
      }
    }
  });
  google.renderButton(container, { type: "standard", theme: "outline", text: "continue_with" });
}
