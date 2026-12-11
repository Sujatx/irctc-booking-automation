// Whispers your password to content.js and nobody else. Make env.json web-accessible and IRCTC's page can read it. Don't be that guy.
chrome.runtime.onMessage.addListener((msg, _, reply) => {
  if (msg !== 'env') return;
  fetch(chrome.runtime.getURL('env.json')).then((r) => r.json()).then(reply, () => reply(null));
  return true;
});
