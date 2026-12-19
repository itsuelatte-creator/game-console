export const gameTitleKey = id => "game-name-" + id;
export const displayGameTitle = (flags,id,fallback) => flags?.get(gameTitleKey(id))?.trim() || fallback;
export const visibilityCollection = "arcadeGameVisibility";
export const categoryOrderKey = "home-category-order";
export const christmasEditionKey = "home-christmas-edition";
export const homeThemeKey = "home-season-theme";
export const newRegistrationTimeKey = id => id + ":registeredAt";

export function gameVisibilityFields(id, data) {
  if(id.startsWith("game-name-"))return [[id,data.title]];
  const value = id === christmasEditionKey ? { published: data.published === true, games: data.games ?? [] } : id === categoryOrderKey ? data.order : id === homeThemeKey ? data.theme : data.published;
  const fields = [[id, value]];
  if (data.published && data.registeredAt) fields.push([newRegistrationTimeKey(id), data.registeredAt]);
  return fields;
}

export async function readPublicGameVisibility(signal) {
  const url = new URL("https://firestore.googleapis.com/v1/projects/honeygame/databases/(default)/documents/" + visibilityCollection);
  url.searchParams.set("pageSize", "100");
  const flags = new Map();
  let pageToken;
  do {
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const response = await fetch(url, { signal, cache: "no-store" });
    if (!response.ok) throw new Error("Game visibility request failed: " + response.status);
    const page = await response.json();
    for (const { name, fields = {} } of page.documents ?? []) {
      const id = name.split("/").at(-1);
      const timestamp = fields.registeredAt?.timestampValue;
      const data = {
        title: fields.title?.stringValue,
        published: fields.published?.booleanValue,
        order: fields.order?.arrayValue?.values?.map(entry => entry.stringValue),
        theme: fields.theme?.stringValue,
        games: fields.games?.arrayValue?.values?.map(entry => entry.stringValue),
        registeredAt: timestamp ? {
          seconds: Math.floor(Date.parse(timestamp) / 1000),
          nanoseconds: Number((timestamp.match(/\.(\d+)Z$/)?.[1] ?? "").padEnd(9, "0"))
        } : undefined
      };
      for (const [key, value] of gameVisibilityFields(id, data)) flags.set(key, value);
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  return flags;
}
