/* Small original, two-colour pixel glyphs, snapped to a shared 16px grid. */
const Glyph = (() => {
 const shapes={
 window:'M1 1h14v13h1v1H0v-1h1z M3 3v4h4V3z M9 3v4h4V3z M3 9v4h4V9z M9 9v4h4V9z', monitor:'M1 1h14v10H9v2h3v2H4v-2h3v-2H1z M3 3v6h10V3z', play:'M4 2h2v2h3v2h3v1h2v2h-2v1H9v2H6v2H4z',
 volume:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1z M10 5h2v6h-2z M13 2h2v3h1v6h-1v3h-2v-3h1V5h-1z', mute:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1z M10 5h2v2h1V5h2v2h-1v2h1v2h-2V9h-1v2h-2V9h1V7h-1z',
 expand:'M1 1h5v2H3v3H1z M10 1h5v5h-2V3h-3z M1 10h2v3h3v2H1z M13 10h2v5h-5v-2h3z',
 disk:'M2 1h10l2 2v12H2z M5 2v4h6V2z M4 9v5h8V9z M8 3h2v2H8z',
 trophy:'M4 2h8v1h3v4h-1v2h-3v1H9v2h3v2H4v-2h3v-2H5V9H2V7H1V3h3z M3 4v3h1V4z M12 4v3h1V4z',
 file:'M3 1h7v2h2v2h2v10H3z M5 3v10h7V6H9V3z M6 8h5v1H6z M6 10h4v1H6z',
 key:'M2 2h6v1h1v1h1v3h5v3h-2v2h-2v-2H9V9H8v1H2V9H1V3h1z M3 4v3h4V4z',
 time:'M5 1h6v1h2v2h1v2h1v4h-1v2h-1v2h-2v1H5v-1H3v-2H2v-2H1V6h1V4h1V2h2z M5 3v1H4v2H3v4h1v2h2v1h4v-1h2v-2h1V6h-1V4h-2V3z M7 4h2v4h2v2H7z',
 person:'M6 1h4v1h1v4h-1v1H6V6H5V2h1z M5 9h6v1h2v1h1v4H2v-4h1v-1h2z',
 target:'M2 2h12v12H2z M4 4v8h8V4z M6 6h4v4H6z', mail:'M1 3h14v10H1z M3 5v1h2v1h2v1h2V7h2V6h2V5z M3 8v3h10V8h-2v1H9v1H7V9H5V8z',
 cash:'M1 3h14v10H1z M3 6v4h2v1h6v-1h2V6h-2V5H5v1z M7 6h2v4H7z', chart:'M1 13h14v2H1z M2 8h3v4H2z M7 5h3v7H7z M12 1h3v11h-3z',
 news:'M2 2h11v3h2v9H2z M4 4v3h7V4z M4 9v1h3V9z M8 9v1h3V9z M4 11v1h7v-1z', chip:'M4 3h8v1h1v8h-1v1H4v-1H3V4h1z M5 5v6h6V5z M6 6h4v4H6z M5 0h2v3H5z M9 0h2v3H9z M5 13h2v3H5z M9 13h2v3H9z M0 5h3v2H0z M0 9h3v2H0z M13 5h3v2h-3z M13 9h3v2h-3z',
 x:'M2 2h2v2h2v2h4V4h2V2h2v2h-2v2h-2v4h2v2h2v2h-2v-2h-2v-2H6v2H4v2H2v-2h2v-2h2V6H4V4H2z', back:'M7 2h3v2H8v2H6v1h9v2H6v1h2v2h2v2H7v-2H5v-2H3V9H1V7h2V6h2V4h2z',
 check:'M1 8h3v2h2V8h2V6h2V4h2V2h3v3h-2v2h-2v2H9v2H7v2H4v-2H2v-1H1z', lock:'M5 1h6v1h1v4h2v9H2V6h2V2h1z M6 3v3h4V3z M7 9v3h2V9z',
 bell:'M7 1h2v1h2v2h1v5h1v2h2v2H1v-2h2V9h1V4h1V2h2z M6 14h4v2H6z', folder:'M1 3h6v2h8v9H1z M3 7v5h10V7z', flag:'M2 1h2v1h4v1h6v7H9V9H4v6H2z',
 home:'M7 1h2v2h2v2h2v2h2v2h-2v6H3V9H1V7h2V5h2V3h2z M6 9v4h3V9z', grid:'M2 2h5v5H2z M9 2h5v5H9z M2 9h5v5H2z M9 9h5v5H9z',
 controls:'M5 1h2v4H5z M3 5h6v3H3z M5 8h2v7H5z M10 1h2v7h-2z M8 8h6v3H8z M10 11h2v4h-2z',
 pointer:'M3 1h2v2h2v2h2v2h2v2h2v2H9v1h1v2H8v-2H7v-1H6v2H4v1H3z', arrow:'M4 3h3v2h2v2h2v2H9v2H7v2H4v-2h2V9h2V7H6V5H4z',
 coffee:'M2 5h9v1h3v5h-3v1h-1v1H4v-1H3v-1H2z M11 8v1h1V8z M1 14h12v1H1z M4 1h1v3H4z M7 0h1v3H7z',
 terminal:'M1 2h14v12H1z M3 4v8h10V4z M4 5h2v1h1v1h1v1H7v1H6v1H4V9h1V8h1V7H5V6H4z M8 10h3v1H8z'
 };
 return (name,size=18)=>'<svg class="glyph" width="'+size+'" height="'+size+'" viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path d="'+(shapes[name]??shapes.chip)+'"/></svg>';
})();
