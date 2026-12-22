(() => {
  const page = document.documentElement;
  const preferenceKey = "vyb-language";
  if (page.hasAttribute("data-connect-redirect")) {
    let language = "en";
    try {
      if (localStorage.getItem(preferenceKey) === "es") language = "es";
    } catch {
      // The visitor can still use the explicit language links.
    }
    const root = new URL(document.currentScript.src);
    location.replace(new URL(language + "/connect/" + location.hash, root));
    return;
  }

  try {
    localStorage.setItem(preferenceKey, page.lang);
  } catch {
    // The linked language pages also work when storage is unavailable.
  }
})();
