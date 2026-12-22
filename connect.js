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
    const target = new URL(language + "/connect/" + location.hash, root);
    const safe = window.VYB_CONNECT_HELPERS?.campaign(location.search) || {};
    for (const [key,value] of Object.entries(safe)) target.searchParams.set(key,value);
    location.replace(target);
    return;
  }

  try {
    localStorage.setItem(preferenceKey, page.lang);
  } catch {
    // The linked language pages also work when storage is unavailable.
  }
  const campaign = window.VYB_CONNECT_HELPERS?.campaign(location.search) || {};
  document.querySelectorAll('a.connect-language').forEach(link => {
    const target = new URL(link.href);
    for (const [key,value] of Object.entries(campaign)) target.searchParams.set(key,value);
    link.href = target.href;
  });

  const mobileAction = document.querySelector('.connect-mobile-cta');
  const contact = document.getElementById('contacto');
  if (mobileAction && contact && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      mobileAction.hidden = entries[0].isIntersecting;
    }).observe(contact);
  }

  const dialog = document.getElementById('connect-gallery-dialog');
  const links = [...document.querySelectorAll('[data-connect-image]')];
  if (dialog && typeof dialog.showModal === 'function' && links.length) {
    const image = dialog.querySelector('img');
    const caption = dialog.querySelector('[data-gallery-caption]');
    let active = 0, trigger;
    function show(index) {
      active = (index + links.length) % links.length;
      const link = links[active];
      const thumb = link.querySelector('img');
      image.src = link.href;
      image.alt = thumb.alt;
      caption.textContent = link.closest('figure').querySelector('figcaption').textContent + ' ('+(active+1)+'/'+links.length+')';
    }
    links.forEach((link,index) => link.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      show(index);
      dialog.showModal();
    }));
    dialog.querySelector('[data-gallery-close]').addEventListener('click',()=>dialog.close());
    dialog.querySelector('[data-gallery-prev]').addEventListener('click',()=>show(active-1));
    dialog.querySelector('[data-gallery-next]').addEventListener('click',()=>show(active+1));
    dialog.addEventListener('keydown',event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(active+(event.key==='ArrowLeft'?-1:1));
      }
    });
    dialog.addEventListener('close',()=>trigger?.focus());
  }
})();
