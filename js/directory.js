/* BizTrack public directory: renders companies and products from data/directory.json */
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function companyName(c) { return c.byline ? c.name + ' ' + c.byline : c.name; }
  function mapsUrl(loc) {
    if (loc && loc.mapsUrl) return loc.mapsUrl;
    if (loc && loc.latitude != null && loc.longitude != null) return 'https://www.google.com/maps?q=' + loc.latitude + ',' + loc.longitude;
    return null;
  }
  function productsFor(data, id) { return data.products.filter(function (p) { return p.company === id; }); }
  function companyById(data, id) { return data.companies.filter(function (c) { return c.id === id; })[0]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function proofPills(p) {
    var photos = (p.photos || []).length, videos = (p.videos || []).length, loc = mapsUrl(p.location);
    var out = [];
    if (photos) out.push('<span class="proof-pill">' + plural(photos, 'photo', 'photos') + '</span>');
    if (videos) out.push('<span class="proof-pill">' + plural(videos, 'video', 'videos') + '</span>');
    if (loc) out.push('<span class="proof-pill">GPS location submitted</span>');
    if (p.xrplTx) out.push('<span class="proof-pill">On the XRP Ledger</span>');
    return out.length ? '<div class="proof-line">' + out.join('') + '</div>' : '';
  }

  function fmtDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
    if (!m) return d || '';
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return months[parseInt(m[2], 10) - 1] + ' ' + parseInt(m[3], 10) + ', ' + m[1];
  }

  function nl2br(t) { return esc(t).replace(/\r?\n/g, '<br>'); }

  var NUTRI_LABELS = [
    ['servingSize', 'Serving size', ''], ['servingsPerContainer', 'Servings per container', ''],
    ['calories', 'Calories', ''], ['totalFat', 'Total fat', 'g'], ['saturatedFat', 'Saturated fat', 'g'],
    ['transFat', 'Trans fat', 'g'], ['cholesterol', 'Cholesterol', 'mg'], ['sodium', 'Sodium', 'mg'],
    ['totalCarbs', 'Total carbohydrate', 'g'], ['fiber', 'Dietary fiber', 'g'], ['sugars', 'Total sugars', 'g'],
    ['addedSugars', 'Added sugars', 'g'], ['protein', 'Protein', 'g'], ['vitaminD', 'Vitamin D', ''],
    ['calcium', 'Calcium', ''], ['iron', 'Iron', ''], ['potassium', 'Potassium', '']
  ];

  function detailsBlock(p) {
    var n = p.nutrition || {};
    var notes = p.notes ? String(p.notes) : '';
    var ingredients = n.ingredients ? String(n.ingredients) : '';
    var facts = NUTRI_LABELS.filter(function (f) { return n[f[0]] !== undefined && n[f[0]] !== ''; });
    if (!notes && !ingredients && !facts.length) return '';
    var body = '';
    if (notes) body += '<p class="d-label">Maker’s note</p><p class="d-text">' + nl2br(notes) + '</p>';
    if (ingredients && ingredients.trim() !== notes.trim()) body += '<p class="d-label">Ingredients</p><p class="d-text">' + esc(ingredients) + '</p>';
    if (facts.length) {
      body += '<p class="d-label">Nutrition facts</p><table class="nf-table"><tbody>' + facts.map(function (f) {
        return '<tr><th scope="row">' + f[1] + '</th><td>' + esc(n[f[0]]) + f[2] + '</td></tr>';
      }).join('') + '</tbody></table>';
    }
    var label = facts.length ? 'Notes, ingredients &amp; nutrition' : (ingredients ? 'Maker’s note &amp; ingredients' : 'Maker’s note');
    return '<details class="p-details"><summary>' + label + '</summary><div class="p-details-body">' + body + '</div></details>';
  }

  function isBatch(p) { return p.type === 'batch'; }
  function typeTag(p) {
    return '<span class="type-tag ' + (isBatch(p) ? 'is-batch' : 'is-solo') + '">' + (isBatch(p) ? 'Batch' : 'Solo') + '</span>';
  }
  function batchItems(p) {
    if (!isBatch(p)) return '';
    var items = p.items || [];
    var list = items.map(function (it, i) {
      var extra = [];
      if (it.sku) extra.push('SKU ' + esc(it.sku));
      return '<li><span class="bi-num">' + (i + 1) + '.</span> ' +
        (it.verifyId ? '<a href="verify.html?id=' + encodeURIComponent(it.verifyId) + '">' + esc(it.name || p.name) + '</a>' : esc(it.name || p.name)) +
        (extra.length ? ' <span class="bi-meta">' + extra.join(' · ') + '</span>' : '') + '</li>';
    }).join('');
    return '<details class="p-details batch-items"><summary>' + plural(items.length, 'item', 'items') + ' in this batch</summary>' +
      '<ol class="bi-list">' + (list || '<li>No items listed.</li>') + '</ol></details>';
  }
  function submissionBreakdown(list) {
    var b = list.filter(isBatch).length, solo = list.length - b;
    return list.length ? solo + ' solo · ' + b + ' batch' + (b === 1 ? '' : 'es') : '';
  }

  function companyCard(data, c) {
    var n = productsFor(data, c.id).length;
    return '<a class="card company-card" href="company.html?c=' + encodeURIComponent(c.id) + '">' +
      '<div class="co-head"><img class="co-logo" src="' + esc(c.logo) + '" alt="' + esc(c.name) + ' logo" width="64" height="64" loading="lazy">' +
      '<div><div class="co-name">' + esc(companyName(c)) + '</div><div class="co-type">' + esc(c.type || '') + '</div></div></div>' +
      '<div>' + (c.categories || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<p>' + esc(c.about || '') + '</p>' +
      '<div class="card-foot"><span>' + plural(n, 'submission', 'submissions') + (n ? ' <span class="foot-sub">(' + submissionBreakdown(productsFor(data, c.id)) + ')</span>' : '') + '</span><span>View profile →</span></div></a>';
  }

  function productCard(data, p) {
    var c = companyById(data, p.company) || { id: p.company, name: p.company };
    var photo = (p.photos || [])[0];
    var bits = [];
    if (p.batch) bits.push('Batch ' + esc(p.batch));
    if (p.sealDate) bits.push('Sealed ' + esc(p.sealDate));
    if (p.created) bits.push('Added ' + esc(fmtDate(p.created)));
    var map = mapsUrl(p.location);
    var links = [];
    if (p.verifyId) links.push('<a class="btn-sm" href="verify.html?id=' + encodeURIComponent(p.verifyId) + '">Open record →</a>');
    if (p.xrplTx) links.push('<a href="https://livenet.xrpl.org/transactions/' + encodeURIComponent(p.xrplTx) + '" target="_blank" rel="noopener">XRPL transaction</a>');
    if (map) links.push('<a href="' + esc(map) + '" target="_blank" rel="noopener">Where it was made</a>');
    var title = p.verifyId ? '<a href="verify.html?id=' + encodeURIComponent(p.verifyId) + '">' + esc(p.name) + '</a>' : esc(p.name);
    return '<article class="card product-card">' +
      (photo ? '<a href="verify.html?id=' + encodeURIComponent(p.verifyId || '') + '"><img class="thumb" src="' + esc(photo) + '" alt="' + esc(p.name) + ' submitted by ' + esc(c.name) + '" loading="lazy"></a>' : '') +
      '<div><span class="tag">' + esc(p.category || 'Product') + '</span>' + typeTag(p) + '</div>' +
      '<h3>' + title + '</h3>' +
      '<div class="by">by <a href="company.html?c=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a></div>' +
      (bits.length ? '<div class="meta">' + bits.join(' · ') + '</div>' : '') +
      (p.description ? '<p>' + esc(p.description) + '</p>' : '') +
      proofPills(p) +
      batchItems(p) +
      detailsBlock(p) +
      (links.length ? '<div class="links">' + links.join('') + '</div>' : '') +
      '</article>';
  }

  function emptyProducts(who) {
    return '<div class="empty"><h3>No product records have been published here yet</h3>' +
      '<p>' + (who ? esc(who) + ' is listed as a company on BizTrack, but has' : 'No company has') + ' not published a product record to the public directory yet. ' +
      'Each record will show the maker’s own photos, videos and the location where it was made, as the maker submitted them.</p></div>';
  }

  function load() {
    return fetch('data/directory.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function initDirectory() {
    var listEl = document.getElementById('productList');
    var coEl = document.getElementById('companyList');
    var stats = document.getElementById('dirStats');
    var q = document.getElementById('dirSearch');
    var chipsEl = document.getElementById('dirChips');
    load().then(function (data) {
      var cats = {};
      data.products.forEach(function (p) { if (p.category) cats[p.category] = 1; });
      var active = 'All';
      stats.innerHTML = '<span class="stat">' + plural(data.companies.length, 'company', 'companies') + '</span>' +
        '<span class="stat">' + plural(data.products.length, 'submission', 'submissions') + (data.products.length ? ' (' + submissionBreakdown(data.products) + ')' : '') + '</span>';
      coEl.innerHTML = data.companies.map(function (c) { return companyCard(data, c); }).join('');
      function drawChips() {
        var names = ['All'].concat(Object.keys(cats));
        chipsEl.innerHTML = names.map(function (n) {
          return '<button type="button" class="chip-btn" aria-pressed="' + (n === active) + '" data-cat="' + esc(n) + '">' + esc(n) + '</button>';
        }).join('');
      }
      function draw() {
        var term = (q.value || '').toLowerCase().trim();
        var rows = data.products.filter(function (p) {
          var c = companyById(data, p.company) || {};
          var hay = [p.name, p.category, p.description, c.name].join(' ').toLowerCase();
          return (active === 'All' || p.category === active) && (!term || hay.indexOf(term) > -1);
        });
        if (!data.products.length) {
          listEl.innerHTML = emptyProducts(data.companies.length === 1 ? data.companies[0].name : '');
        } else if (!rows.length) {
          listEl.innerHTML = '<div class="empty"><h3>Nothing matches</h3><p>Try a different search or category.</p></div>';
        } else {
          listEl.innerHTML = '<div class="grid product-grid">' + rows.map(function (p) { return productCard(data, p); }).join('') + '</div>';
        }
      }
      chipsEl.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-cat]'); if (!b) return;
        active = b.getAttribute('data-cat'); drawChips(); draw();
      });
      q.addEventListener('input', draw);
      if (!data.products.length) document.getElementById('dirToolbar').style.display = 'none';
      drawChips(); draw();
    }).catch(function () {
      listEl.innerHTML = '<div class="empty"><h3>Couldn’t load the directory</h3><p>Please refresh the page, or email info@biztrack.io.</p></div>';
    });
  }

  function initCompany() {
    var id = new URLSearchParams(location.search).get('c') || 'heavenly-squeeze';
    var root = document.getElementById('profileRoot');
    load().then(function (data) {
      var c = companyById(data, id);
      if (!c) {
        root.innerHTML = '<section class="section bg-white"><div class="section-inner"><div class="empty"><h3>Company not found</h3><p>We couldn’t find that company.</p><div class="cta-row"><a class="btn btn-navy" href="directory.html">See all products and companies</a></div></div></div></section>';
        document.title = 'Company not found — BizTrack';
        return;
      }
      var prods = productsFor(data, c.id);
      document.title = companyName(c) + ' — BizTrack directory';
      var meta = document.querySelector('meta[name=description]');
      if (meta) meta.setAttribute('content', companyName(c) + ' on BizTrack: ' + (c.type || 'company profile') + '. See everything this company has submitted.');
      var t = c.testimonial;
      root.innerHTML =
        '<section class="page-hero"><div class="page-hero-inner">' +
          '<p class="crumbs"><a href="directory.html">Directory</a> / ' + esc(c.name) + '</p>' +
          '<div class="profile-top"><img class="profile-logo" src="' + esc(c.logo) + '" alt="' + esc(c.name) + ' logo" width="140" height="140">' +
          '<div><h1>' + esc(companyName(c)) + '</h1><p class="lede">' + esc(c.type || '') + '</p>' +
          '<div class="stat-row"><span class="stat">' + plural(prods.length, 'submission', 'submissions') + (prods.length ? ' (' + submissionBreakdown(prods) + ')' : '') + '</span>' +
          (c.categories || []).map(function (x) { return '<span class="stat">' + esc(x) + '</span>'; }).join('') + '</div></div></div>' +
        '</div></section>' +
        '<section class="section bg-page"><div class="section-inner"><div class="profile-grid">' +
          '<aside><div class="card side-card"><h3>About</h3><p>' + esc(c.about || '') + '</p></div>' +
          (t ? '<div class="card side-card" style="margin-top:1rem"><h3>What they say about BizTrack</h3><blockquote class="quote">“' + esc(t.quote) + '”<cite>— ' + esc(t.attribution) + '</cite></blockquote></div>' : '') +
          '</aside>' +
          '<div><h2 class="dir-h">Submissions</h2>' +
          (prods.length ? '<div class="grid product-grid">' + prods.map(function (p) { return productCard(data, p); }).join('') + '</div>' : emptyProducts(c.name)) +
          '<div class="cta-row" style="margin-top:1.5rem"><a class="btn btn-outline" href="directory.html">← Back to all products</a></div></div>' +
        '</div></div></section>';
    }).catch(function () {
      root.innerHTML = '<section class="section bg-white"><div class="section-inner"><div class="empty"><h3>Couldn’t load this profile</h3><p>Please refresh, or email info@biztrack.io.</p></div></div></section>';
    });
  }

  window.BizTrackDirectory = { initDirectory: initDirectory, initCompany: initCompany };
})();
