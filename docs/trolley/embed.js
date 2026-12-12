// NOTICE: Written by an LLM-based coding system (Claude), following timer/embed.js.
//
// When the builder is embedded in an iframe (the Week 2 slides), mark the page
// so the CSS can tighten the layout, and point "Open in new tab" at whatever
// copy is framed. Runs in <head> so the layout never flashes.
if (window.self !== window.top) {
  document.documentElement.classList.add('embedded');
  document.addEventListener('DOMContentLoaded', function () {
    var link = document.getElementById('openStandalone');
    if (link) link.href = window.location.href.split('#')[0];
  });
}
