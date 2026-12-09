/* Keeps voice messages and embeds (YouTube/Spotify/etc.) alive across message list refreshes.
 * Moving or removing an <iframe>/<audio> from the DOM reloads/stops it, so instead of replacing
 * #msgs.innerHTML we reconcile: a message whose body is unchanged keeps its ORIGINAL DOM node
 * (media is never detached); only its surrounding chrome (reactions, seen, classes) is refreshed.
 */
(function (w) {
  'use strict';
  const MEDIA = 'audio, video, iframe';
  const sigOf = m => String(m && m.body != null ? m.body : '');

  function apply(host, html, messages) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const byId = new Map((messages || []).map(m => [String(m.id), m]));
    const oldById = new Map();
    host.querySelectorAll(':scope > .msg[data-mid]').forEach(n => {
      oldById.set(n.dataset.mid, n);   // every message: unchanged bodies keep their live .txt (images/GIFs/players never re-created)
    });

    const desired = [];
    [...tpl.content.childNodes].forEach(n => {
      if (n.nodeType === 1 && n.classList.contains('msg') && n.dataset.mid) {
        const id = n.dataset.mid, old = oldById.get(id), m = byId.get(id);
        const sig = sigOf(m);
        if (old && m && old.dataset.vxSig === sig && old.querySelector(':scope > .body > .txt') && n.querySelector(':scope > .body > .txt')) {
          // Keep the live .body/.txt nodes in place; refresh everything around them.
          old.className = n.className;
          const ob = old.querySelector(':scope > .body'), nb = n.querySelector(':scope > .body');
          adoptAround(old, ob, n, nb);
          adoptAround(ob, ob.querySelector(':scope > .txt'), nb, nb.querySelector(':scope > .txt'));
          desired.push(old);
          return;
        }
        n.dataset.vxSig = sig;
      }
      desired.push(n);
    });
    return reconcile(host, desired);
  }
  // Replace everything in oldParent except oldAnchor with newParent's children (before/after newAnchor),
  // without ever detaching oldAnchor (so a player inside it is never reloaded).
  function adoptAround(oldParent, oldAnchor, newParent, newAnchor) {
    const kids = [...newParent.childNodes], at = kids.indexOf(newAnchor);
    [...oldParent.childNodes].forEach(c => { if (c !== oldAnchor) c.remove(); });
    kids.slice(0, at).forEach(c => oldParent.insertBefore(c, oldAnchor));
    kids.slice(at + 1).forEach(c => oldParent.appendChild(c));
  }
  function reconcile(host, desired) {
    const keep = new Set(desired);
    [...host.childNodes].forEach(c => { if (!keep.has(c)) c.remove(); });
    desired.forEach((node, i) => {
      if (host.childNodes[i] !== node) host.insertBefore(node, host.childNodes[i] || null);
    });
  }
  w.VXMediaDOM = { apply };
})(window);
