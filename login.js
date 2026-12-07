(function () {
  'use strict';

  const K = window.KMA;
  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('auth-error');
  const submit = document.getElementById('auth-submit');
  const next = K.safeNext(new URLSearchParams(window.location.search).get('next'));

  function setError(message) {
    if (errorBox) {
      errorBox.textContent = message;
    }
  }

  function setBusy(busy) {
    if (!submit) return;
    submit.disabled = busy;
    if (busy) {
      submit.setAttribute('aria-busy', 'true');
      submit.textContent = K.t('auth.loading');
    } else {
      submit.removeAttribute('aria-busy');
      submit.textContent = K.t('auth.login.submit');
    }
  }

  if (form) {
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      setError('');
      const data = new FormData(form);
      const username = String(data.get('username') || '').trim();
      const password = String(data.get('password') || '');
      if (!username || !password) {
        setError(K.t('auth.error.required'));
        return;
      }

      setBusy(true);
      try {
        const tokens = await K.api('/auth/login/', {
          method: 'POST',
          auth: false,
          body: { username: username, password: password }
        });
        K.session.setTokens(tokens);
        let user = null;
        try {
          user = await K.api('/users/profile/');
          K.session.setUser(user);
        } catch (profileError) {
          /* The token is valid; the nav hydrates the profile on the next page. */
        }
        K.flash('auth.loggedIn', 'success');
        window.location.href = next;
      } catch (error) {
        if (error.status === 401) {
          setError(K.t('auth.invalid'));
        } else {
          setError(error.message || K.t('auth.error.generic'));
        }
        setBusy(false);
      }
    });
  }

  document.addEventListener('kma:lang', function () {
    if (!submit || submit.getAttribute('aria-busy') !== 'true') {
      if (submit) submit.textContent = K.t('auth.login.submit');
    }
  });
})();
