/* Darstellung vor dem ersten Zeichnen setzen – kein Aufblitzen.
   Liegt in einer eigenen Datei, damit die Inhaltsrichtlinie oben in
   index.html kein „unsafe-inline“ für Skripte erlauben muss. */
(function () {
  try {
    var m = JSON.parse(localStorage.getItem('sparblick1_meta') || '{}');
    document.documentElement.setAttribute('data-theme',
      m.theme === 'light' || m.theme === 'dark' ? m.theme : 'auto');
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'auto');
  }
})();
