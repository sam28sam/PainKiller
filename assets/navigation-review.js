(() => {
  const button = document.getElementById('pk-menu-button');
  const menu = document.getElementById('pk-site-navigation');
  document.body.classList.add('pk-nav-ready');
  if (button && menu) {
    const setOpen = open => {
      menu.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      button.querySelector('.pk-menu-label').textContent = open ? 'Close' : 'Menu';
    };
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); button.focus(); } });
    document.addEventListener('click', e => { if (!e.target.closest('.pk-site-header')) setOpen(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 900) setOpen(false); });
  }
})();
