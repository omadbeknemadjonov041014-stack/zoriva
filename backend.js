/* ZORIVA backend qatlami: Supabase ustida Firestore'ga o'xshash API + kirish oynasi */
(function () {
  const C = window.ZORIVA_CONFIG || {};
  const sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  let session = null, readyP = null;
  const parent = p => p.slice(0, p.lastIndexOf('/'));
  const lastSeg = p => p.slice(p.lastIndexOf('/') + 1);
  const snap = row => ({ id: lastSeg(row.path), exists: true, data: () => row.data });

  function docRef(path) {
    const id = lastSeg(path);
    return {
      path, id,
      async get() {
        const { data, error } = await sb.from('docs').select('path,data').eq('path', path).maybeSingle();
        if (error) throw error;
        return data ? snap(data) : { id, exists: false, data: () => undefined };
      },
      async set(obj) {
        const { error } = await sb.from('docs').upsert({ path, coll: parent(path), data: obj, ts: Number(obj.ts) || 0 });
        if (error) throw error;
      },
      async delete() {
        const { error } = await sb.from('docs').delete().eq('path', path);
        if (error) throw error;
      },
      collection(n) { return collRef(path + '/' + n); }
    };
  }

  function collRef(path) {
    let ord = null;
    const q = {
      orderBy(f, d) { ord = d === 'desc' ? false : true; return q; },
      async fetch() {
        let r = sb.from('docs').select('path,data').eq('coll', path);
        if (ord !== null) r = r.order('ts', { ascending: ord });
        const { data, error } = await r.limit(1000);
        if (error) throw error;
        return data || [];
      },
      onSnapshot(next, err) {
        let alive = true, timer = null;
        const run = async () => {
          try { const rows = await q.fetch(); if (alive) next({ docs: rows.map(snap), size: rows.length, empty: !rows.length }); }
          catch (e) { if (err) err(e); }
        };
        const soon = () => { clearTimeout(timer); timer = setTimeout(run, 150); };
        run();
        const ch = sb.channel('c' + Math.random().toString(36).slice(2))
          .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'coll=eq.' + path }, soon)
          .subscribe();
        return () => { alive = false; clearTimeout(timer); sb.removeChannel(ch); };
      },
      doc(id) { return docRef(path + '/' + (id || crypto.randomUUID())); },
      async add(obj) { const d = docRef(path + '/' + crypto.randomUUID()); await d.set(obj); return d; }
    };
    return q;
  }

  const dbNS = { collection: collRef, doc: docRef };
  const userNS = { id: async () => session.user.id };
  const assetsNS = {
    async upload(file) {
      const ext = ((file.type || 'application/octet-stream').split('/')[1] || 'bin').split(';')[0].replace(/[^a-z0-9]/gi, '');
      const id = crypto.randomUUID();
      const path = session.user.id + '/' + id + '.' + ext;
      const { error } = await sb.storage.from('media').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
      if (error) throw error;
      const { data } = sb.storage.from('media').getPublicUrl(path);
      return { id, url: data.publicUrl, sizeBytes: file.size, contentType: file.type };
    }
  };

  function loginUI() {
    return new Promise(resolve => {
      const root = document.getElementById('app');
      const ov = document.createElement('div');
      ov.className = 'onb';
      ov.innerHTML = '<div class="pad"><span class="logo">ZORIVA</span><p class="tag">Videolar, hikoyalar va suhbatlar bir joyda</p>' +
        '<div style="display:flex;flex-direction:column;gap:10px">' +
        '<button class="btn s" data-p="google">Google bilan davom etish</button>' +
        '<button class="btn s" data-p="facebook">Facebook bilan davom etish</button>' +
        '<button class="btn s" data-p="apple">Apple / iCloud bilan davom etish</button></div>' +
        '<div class="orn">yoki telefon raqam</div>' +
        '<div id="ph"><div class="fld"><label>Telefon raqam (+998...)</label><input id="phn" type="tel" placeholder="+998901234567" autocomplete="tel"></div>' +
        '<button class="btn" id="sendc" style="width:100%">Kod yuborish</button></div>' +
        '<div id="cd" style="display:none"><div class="fld"><label>SMS kod</label><input id="code" inputmode="numeric" maxlength="8" autocomplete="one-time-code"></div>' +
        '<button class="btn" id="verc" style="width:100%">Tasdiqlash</button></div>' +
        '<div class="hint bad" id="lerr" style="margin-top:10px;text-align:center"></div></div>';
      root.append(ov);
      const err = m => { ov.querySelector('#lerr').textContent = m || ''; };
      ov.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => {
        err('');
        const { error } = await sb.auth.signInWithOAuth({ provider: b.dataset.p, options: { redirectTo: location.origin + location.pathname } });
        if (error) err('Kirib bo\'lmadi: ' + error.message);
      });
      let phone = '';
      ov.querySelector('#sendc').onclick = async () => {
        phone = ov.querySelector('#phn').value.replace(/\s+/g, '');
        if (!/^\+\d{9,15}$/.test(phone)) { err('Raqamni +998901234567 ko\'rinishida yozing'); return; }
        err('');
        const { error } = await sb.auth.signInWithOtp({ phone });
        if (error) { err('Kod yuborilmadi: ' + error.message); return; }
        ov.querySelector('#ph').style.display = 'none'; ov.querySelector('#cd').style.display = 'block';
      };
      ov.querySelector('#verc').onclick = async () => {
        const token = ov.querySelector('#code').value.trim();
        const { error } = await sb.auth.verifyOtp({ phone, token, type: 'sms' });
        if (error) err('Kod noto\'g\'ri yoki eskirgan');
      };
      sb.auth.onAuthStateChange((_e, s) => { if (s) { ov.remove(); resolve(s); } });
    });
  }

  window.claude = {
    provider: '',
    ready() {
      return readyP || (readyP = (async () => {
        const { data } = await sb.auth.getSession();
        session = data.session || await loginUI();
        window.claude.provider = (session.user.app_metadata && session.user.app_metadata.provider) || '';
        return session;
      })());
    },
    async signOut() { await sb.auth.signOut(); location.reload(); },
    async use(n) { return n === 'db' ? dbNS : n === 'user' ? userNS : n === 'assets' ? assetsNS : null; }
  };
})();
