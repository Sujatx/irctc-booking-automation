// IRCTC greets every visit with "pick your language". Blocked: answered English and thrown out of the page.
// Runs at document_start, so it is already watching when IRCTC draws the thing.
new MutationObserver(() => {
  // The "English" button is how we know it is this popup and not one that matters.
  const b = [...document.querySelectorAll('app-header .ui-dialog button')].find((x) => x.textContent.trim() === 'English');
  if (!b) return;
  const popup = b.closest('.ui-dialog-mask'); // grab it first: the click unplugs the button from it
  b.click(); // so IRCTC knows it was answered
  popup?.remove(); // the whole thing: .ui-dialog-content, its frame and the blur behind it
}).observe(document, { childList: true, subtree: true });
