/* The colour the wardrobe was painted, put on before anything shows. Loaded on its own at the top of the page, so no other colour flashes first. */
try { const t = JSON.parse(localStorage.getItem("almira-now")).theme; if (/^[a-z]{3,12}$/.test(t)) document.documentElement.dataset.theme = t; } catch (e) { }
