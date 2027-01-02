// Gets one skill file, adds the maker's credit and packs it as a ZIP in the visitor's browser. Also reads a skill out of a ZIP.
window.vmSkill = (function () {
  // Makes a ZIP in the browser from the exact file version that was checked
  var TB = null; function crc(u) { if (!TB) { TB = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TB[n] = c >>> 0; } } var r = -1; for (var i = 0; i < u.length; i++) r = TB[(r ^ u[i]) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], dir = [], at = 0;
    files.forEach(function (f) {
      var n = enc.encode(f[0]), u = f[1], h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), k = crc(u);
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x5c21, true); h.setUint32(14, k, true); h.setUint32(18, u.length, true); h.setUint32(22, u.length, true); h.setUint16(26, n.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x5c21, true); c.setUint32(16, k, true); c.setUint32(20, u.length, true); c.setUint32(24, u.length, true); c.setUint16(28, n.length, true); c.setUint32(42, at, true);
      parts.push(h.buffer, n, u); dir.push(c.buffer, n); at += 30 + n.length + u.length;
    });
    var size = dir.reduce(function (s, b) { return s + b.byteLength; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob(parts.concat(dir, [e.buffer]), { type: 'application/zip' });
  }
  function clean(t, n) { return t.replace(/^\ufeff?\s*---\s*\r?\n[\s\S]*?\n---/, function (h) { return /^name:/m.test(h) ? h.replace(/^name:.*$/m, 'name: ' + n) : h.replace(/---\s*\r?\n/, '---\nname: ' + n + '\n'); }); }
  function save(s, btn, label) {
    var old = label.textContent; label.textContent = 'Getting it…'; btn.disabled = true;
    return fetch(s.raw).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      var note = s.name + '\nMade by: ' + s.maker + '\nOriginal: ' + s.src + '\nLicence: ' + s.lic + ' (full text in the original project)\nChange made here: the name line, so Claude accepts the file\nFound with Vellmarch: https://vellmarch.com/claude-skills\n', T = new TextEncoder(), a = document.createElement('a');
      a.href = URL.createObjectURL(zip([[s.slug + '/SKILL.md', T.encode(clean(t, s.slug))], [s.slug + '/SOURCE.txt', T.encode(note)]])); a.download = s.slug + '.zip'; document.body.appendChild(a); a.click(); a.remove(); label.textContent = 'Saved'; btn.disabled = false;
      setTimeout(function () { URL.revokeObjectURL(a.href); label.textContent = old; }, 2500);
    }).catch(function () { btn.disabled = false; label.textContent = old; window.open(s.src, '_blank', 'noopener'); });
  }
  // The SKILL.md text, straight from the maker or from our own ZIP
  function read(s) {
    return fetch(s.raw).then(function (r) { if (!r.ok) throw 0; return s.kind === 'h' ? r.arrayBuffer() : r.text(); }).then(function (b) {
      if (typeof b === 'string') return b;
      var v = new DataView(b), e = b.byteLength - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
      for (var p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); n--;) {
        var l = v.getUint16(p + 28, true), f = new TextDecoder().decode(new Uint8Array(b, p + 46, l));
        if (/(^|\/)SKILL\.md$/i.test(f)) { var o = v.getUint32(p + 42, true), z = v.getUint32(p + 20, true), at = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), u = new Uint8Array(b, at, z); return v.getUint16(p + 10, true) ? new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(u); }
        p += 46 + l + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      }
      throw 0;
    });
  }
  return { save: save, read: read };
})();
