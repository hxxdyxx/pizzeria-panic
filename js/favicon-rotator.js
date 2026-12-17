/**
 * HSC Favicon Rotator
 * Cycles through 8 branded SVG favicons in the browser tab.
 * Drop a single <script src="/js/favicon-rotator.js"></script> in any HSC property.
 */
(function () {
  'use strict';

  // HSC palette
  var RED    = '#D64541';
  var BEIGE  = '#F8E5C2';
  var CREAM  = '#FAF8F5';
  var GREEN  = '#2E8B57';
  var DARK   = '#2C2C2C';

  var FAVICONS = [
    // 1: Classic pizza slice (red body, beige crust)
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<path d="M6,11 L16,30 L26,11 Q16,2 6,11Z" fill="' + RED + '"/>' +
      '<path d="M6,11 Q16,2 26,11 Q23,16 16,14 Q9,16 6,11Z" fill="' + BEIGE + '"/>' +
    '</svg>',

    // 2: Pepperoni slice (cream cheese, red dots)
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<path d="M6,11 L16,30 L26,11 Q16,2 6,11Z" fill="' + CREAM + '"/>' +
      '<path d="M6,11 Q16,2 26,11 Q23,16 16,14 Q9,16 6,11Z" fill="' + BEIGE + '"/>' +
      '<circle cx="13" cy="18" r="2.2" fill="' + RED + '"/>' +
      '<circle cx="19.5" cy="17.5" r="2.2" fill="' + RED + '"/>' +
      '<circle cx="16" cy="23.5" r="2.2" fill="' + RED + '"/>' +
    '</svg>',

    // 3: Fire slice (red body + orange flame)
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<path d="M6,11 L16,30 L26,11 Q16,2 6,11Z" fill="' + RED + '"/>' +
      '<path d="M6,11 Q16,2 26,11 Q23,16 16,14 Q9,16 6,11Z" fill="' + BEIGE + '"/>' +
      '<path d="M14,9 Q11,5 13.5,2 Q16,5 15,7 Q17.5,4 19,6 Q17,3 20.5,2 Q22,6 18.5,10 Q17,8 14,9Z" fill="#FF6B1A"/>' +
    '</svg>',

    // 4: Basil slice (red body + green leaf)
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<path d="M6,11 L16,30 L26,11 Q16,2 6,11Z" fill="' + RED + '"/>' +
      '<path d="M6,11 Q16,2 26,11 Q23,16 16,14 Q9,16 6,11Z" fill="' + BEIGE + '"/>' +
      '<path d="M13,18 Q11,13 16,13 Q21,13 19,18 Q16.5,15.5 13,18Z" fill="' + GREEN + '"/>' +
      '<line x1="16" y1="13" x2="16" y2="18" stroke="' + GREEN + '" stroke-width="0.7"/>' +
    '</svg>',

    // 5: "1" monogram on red circle
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<circle cx="16" cy="16" r="15" fill="' + RED + '"/>' +
      '<text x="16" y="21" font-family="Arial,sans-serif" font-weight="900" font-size="17" fill="' + CREAM + '" text-anchor="middle">1</text>' +
      '<text x="16" y="27" font-family="Arial,sans-serif" font-weight="700" font-size="6" fill="' + BEIGE + '" text-anchor="middle" letter-spacing="1">HS</text>' +
    '</svg>',

    // 6: Chef hat on dark circle
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<circle cx="16" cy="16" r="15" fill="' + DARK + '"/>' +
      '<rect x="9" y="20" width="14" height="4" rx="1.5" fill="' + CREAM + '"/>' +
      '<path d="M11,20 L11,16 Q11,10 16,10 Q21,10 21,16 L21,20 Z" fill="' + CREAM + '"/>' +
      '<circle cx="16" cy="11" r="4.5" fill="' + CREAM + '"/>' +
    '</svg>',

    // 7: Hot sauce bottle on beige
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<circle cx="16" cy="16" r="15" fill="' + BEIGE + '"/>' +
      '<path d="M14,6 L14,9.5 Q11,10.5 10,14 L10,24 Q10,26 12,27 L20,27 Q22,26 22,24 L22,14 Q21,10.5 18,9.5 L18,6 Z" fill="' + RED + '"/>' +
      '<rect x="13" y="6" width="6" height="2" rx="1" fill="' + RED + '"/>' +
      '<rect x="11.5" y="16" width="9" height="5.5" rx="1" fill="' + CREAM + '" opacity="0.5"/>' +
    '</svg>',

    // 8: Pizza box top-down view
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<rect x="2" y="4" width="28" height="24" rx="2.5" fill="' + BEIGE + '"/>' +
      '<rect x="2" y="4" width="28" height="24" rx="2.5" fill="none" stroke="' + DARK + '" stroke-width="1.2"/>' +
      '<line x1="2" y1="16" x2="30" y2="16" stroke="' + DARK + '" stroke-width="0.6"/>' +
      '<circle cx="16" cy="21" r="7.5" fill="' + RED + '"/>' +
      '<line x1="8.5" y1="21" x2="23.5" y2="21" stroke="' + BEIGE + '" stroke-width="0.7"/>' +
      '<line x1="16" y1="13.5" x2="16" y2="28.5" stroke="' + BEIGE + '" stroke-width="0.7"/>' +
    '</svg>'
  ];

  var INTERVAL_MS = 8000;
  var currentIndex = 0;
  var linkEl = null;

  function svgToDataUri(svg) {
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  function getFaviconLink() {
    if (!linkEl) {
      linkEl = document.querySelector('link[rel~="icon"][type="image/svg+xml"]');
      if (!linkEl) {
        linkEl = document.createElement('link');
        linkEl.rel = 'icon';
        linkEl.type = 'image/svg+xml';
        document.head.appendChild(linkEl);
      }
    }
    return linkEl;
  }

  function setFavicon(index) {
    var link = getFaviconLink();
    link.href = svgToDataUri(FAVICONS[index % FAVICONS.length]);
  }

  function next() {
    currentIndex = (currentIndex + 1) % FAVICONS.length;
    setFavicon(currentIndex);
  }

  function init() {
    // Start at a random position so each load feels fresh
    currentIndex = Math.floor(Math.random() * FAVICONS.length);
    setFavicon(currentIndex);
    setInterval(next, INTERVAL_MS);

    // When tab regains focus, jump to a new random favicon for variety
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        currentIndex = (currentIndex + 2) % FAVICONS.length;
        setFavicon(currentIndex);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
