(function () {
  'use strict';

  const K = window.KMA;
  const form = document.getElementById('register-form');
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
      submit.textContent = K.t('auth.register.submit');
    }
  }

  if (form) {
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      setError('');
      const data = new FormData(form);
      const payload = {
        username: String(data.get('username') || '').trim(),
        email: String(data.get('email') || '').trim(),
        password: String(data.get('password') || ''),
        password_check: String(data.get('password_check') || '')
      };

      if (!payload.username || !payload.email || !payload.password || !payload.password_check) {
        setError(K.t('auth.error.required'));
        return;
      }
      if (payload.password !== payload.password_check) {
        setError(K.t('auth.passwordMismatch'));
        return;
      }

      setBusy(true);
      try {
        const result = await K.api('/auth/register/', {
          method: 'POST',
          auth: false,
          body: payload
        });
        const tokens = result && result.tokens ? result.tokens : null;
        if (tokens) {
          K.session.setTokens(tokens);
        }
        if (result && result.user) {
          K.session.setUser(result.user);
        }
        K.flash('auth.registered', 'success');
        window.location.href = next;
      } catch (error) {
        if (error.data) {
          setError(K.authErrorMessage(error.data, error.status));
        } else {
          setError(error.message || K.t('auth.error.generic'));
        }
        setBusy(false);
      }
    });
  }

  document.addEventListener('kma:lang', function () {
    if (!submit || submit.getAttribute('aria-busy') !== 'true') {
      if (submit) submit.textContent = K.t('auth.register.submit');
    }
  });
})();
