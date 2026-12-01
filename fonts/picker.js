// منتقي الخط: يحفظ الاختيار في المتصفح فقط (localStorage) ويطبّقه على --font
(function () {
  var FONTS = [
    ['أميري', "'Amiri','Noto Naskh Arabic',serif"],
    ['أميري قرآن', "'Amiri Quran','Amiri',serif"],
    ['نوتو نسخ', "'Noto Naskh Arabic',serif"],
    ['خط النظام', "system-ui,'Segoe UI',Tahoma,sans-serif"]
  ];
  var sel = document.getElementById('fontpick'); if (!sel) return;
  sel.innerHTML = FONTS.map(function (f, i) { return '<option value="' + i + '">' + f[0] + '</option>'; }).join('');
  var apply = function (i) { document.documentElement.style.setProperty('--font', FONTS[i][1]); };
  var saved = 0; try { saved = +localStorage.getItem('arabic-tools-font') || 0; } catch (e) {}
  var q = new URLSearchParams(location.search).get('font'); if (q !== null) saved = +q || 0;
  sel.value = saved; apply(saved);
  sel.onchange = function () { apply(+sel.value); try { localStorage.setItem('arabic-tools-font', sel.value); } catch (e) {} };
})();
