// Kontaktformular: öffnet das E-Mail-Programm mit der fertigen Nachricht
function nachrichtSenden() {
  const wert = id => document.getElementById(id).value;
  window.location.href = 'mailto:alexander.brodesser@tfs-haslach.at,lukas.gruber@tfs-haslach.at'
    + '?subject=' + encodeURIComponent(wert('betreff'))
    + '&body=' + encodeURIComponent(wert('nachricht') + '\n\nViele Grüße\n' + wert('name'));
}
