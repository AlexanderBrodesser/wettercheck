// Dark Mode ein- und ausschalten, Einstellung bleibt im localStorage
function dunkelSetzen(an) {
  document.body.classList.toggle('dunkel', an);
  const btn = document.getElementById('dunkel-btn');
  if (btn) btn.textContent = an ? 'White Mode' : 'Dark Mode';
  try { localStorage.setItem('dunkel', an); } catch (e) {}
}

const dunkelUmschalten = () => dunkelSetzen(!document.body.classList.contains('dunkel'));

try { dunkelSetzen(localStorage.getItem('dunkel') == 'true'); } catch (e) { dunkelSetzen(false); }
