// Set the incoming view-transition snapshot before deferred modules fetch their imports.
{
  const nav = document.querySelector('.mast nav')
  const hash = location.hash || '#sim'
  const tab = nav.querySelector('[aria-current]') ||
    Array.from(nav.querySelectorAll('a')).find(link => link.pathname === location.pathname && link.hash === hash)
  const cursor = document.getElementById('railCursor')
  cursor.hidden = !tab
  if (tab) {
    tab.setAttribute('aria-current', 'page')
    cursor.style.transform = 'translateX(' + tab.offsetLeft + 'px) scaleX(' + tab.offsetWidth + ')'
  }
}
