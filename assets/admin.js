
(() => {
  'use strict';

  const boot = window.ADMIN_BOOT || {};
  const content = document.getElementById('content');
  const alertBox = document.getElementById('alert');
  const title = document.getElementById('pageTitle');
  const subtitle = document.getElementById('pageSub');
  const updated = document.getElementById('updated');
  const nav = document.getElementById('nav');
  const refreshButton = document.getElementById('refresh');

  if (!content || !nav) {
    console.error('Discuss Admin: required dashboard elements are missing.');
    return;
  }

  const state = {
    page: 'overview',
    loading: false,
    cache: {},
    search: ''
  };

  const pages = {
    overview: {
      title: 'Overview',
      subtitle: 'Your community at a glance.'
    },
    users: {
      title: 'Users',
      subtitle: 'Review community accounts and permissions.'
    },
    moderation: {
      title: 'Moderation',
      subtitle: 'Review reports and keep your community safe.'
    },
    groups: {
      title: 'Groups & Calls',
      subtitle: 'Review group activity and calling features.'
    },
    announcements: {
      title: 'Announcements',
      subtitle: 'Manage messages displayed to your community.'
    },
    appearance: {
      title: 'Appearance',
      subtitle: 'Customize the Discuss experience.'
    },
    settings: {
      title: 'App Configuration',
      subtitle: 'Manage application settings.'
    },
    feedback: {
      title: 'Feedback',
      subtitle: 'Review community suggestions and feedback.'
    },
    audit: {
      title: 'Security & Audit',
      subtitle: 'Review administrative activity.'
    },
    health: {
      title: 'System Health',
      subtitle: 'Check application service responses.'
    }
  };

  const API_URL = 'api.php';

  // These names correspond to the admin_console_* API actions.
  const pageActions = {
    overview: 'admin_console_overview',
    users: 'admin_console_users',
    moderation: 'admin_console_reports',
    groups: null,
    announcements: 'admin_console_announcements',
    appearance: 'admin_console_theme',
    settings: 'admin_console_settings',
    feedback: 'admin_console_feedback',
    audit: 'admin_console_audit',
    health: 'admin_console_health'
  };

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
  }

  function showAlert(message, type = 'error') {
    if (!alertBox) return;

    alertBox.hidden = !message;
    alertBox.textContent = message || '';
    alertBox.className = `alert ${type}`;
  }

  function setLoading(message = 'Loading dashboard…') {
    content.innerHTML =
      `<div class="loading">${escapeHTML(message)}</div>`;
  }

  function formatDate(value) {
    if (!value) return '—';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleString();
  }

  function formatNumber(value) {
    if (value === undefined || value === null || value === '') {
      return '—';
    }

    const number = Number(value);

    return Number.isFinite(number)
      ? number.toLocaleString()
      : '—';
  }

  function button(label, action, className = 'btn') {
    return `
      <button type="button"
        class="${escapeHTML(className)}"
        data-action="${escapeHTML(action)}">
        ${escapeHTML(label)}
      </button>`;
  }

  function statCard(label, value, detail = '') {
    return `
      <article class="stat-card">
        <div class="stat-label">${escapeHTML(label)}</div>
        <div class="stat-value">${escapeHTML(value)}</div>
        ${detail
          ? `<div class="stat-detail">${escapeHTML(detail)}</div>`
          : ''}
      </article>`;
  }

  function emptyState(message) {
    return `<div class="empty-state">${escapeHTML(message)}</div>`;
  }

  /*
   * API requests use ?a=ACTION because the PHP backend
   * reads the action from $_GET['a'].
   */
  async function api(action, payload = {}) {
    if (!action) {
      throw new Error('This section does not have a configured API action.');
    }

    const url = new URL(API_URL, window.location.href);
    url.searchParams.set('a', action);

    const headers = {
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    };

    const options = {
      method: 'GET',
      credentials: 'same-origin',
      headers
    };

    // Only send a JSON body when a payload is explicitly supplied.
    if (Object.keys(payload).length > 0) {
      options.method = 'POST';
      headers['Content-Type'] = 'application/json';
      headers['X-CSRF-Token'] = boot.csrf || '';
      options.body = JSON.stringify(payload);
    }

    const response = await fetch(url.toString(), options);
    const raw = await response.text();

    let result;

    try {
      result = JSON.parse(raw);
    } catch {
      throw new Error(
        `Unexpected server response (HTTP ${response.status}). ` +
        'Check that the API returned JSON.'
      );
    }

    if (!response.ok || result.success === false || result.error) {
      throw new Error(
        result.message ||
        (typeof result.error === 'string' ? result.error : '') ||
        `Request failed (HTTP ${response.status}).`
      );
    }

    return result;
  }

  function getArray(data, ...keys) {
    for (const key of keys) {
      if (Array.isArray(data?.[key])) return data[key];
      if (Array.isArray(data?.data?.[key])) return data.data[key];
    }

    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.data?.items)) return data.data.items;

    return [];
  }

  function getStats(data) {
    const stats = data?.stats || data?.data?.stats || data || {};

    return {
      users: stats.users ?? stats.total_users ?? stats.user_count,
      online: stats.online ?? stats.online_users,
      messages: stats.messages ?? stats.total_messages,
      reports: stats.reports ?? stats.pending_reports
    };
  }

  function renderTable(headers, rows, emptyMessage) {
    if (!rows.length) {
      return emptyState(emptyMessage);
    }

    return `
      <div class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              ${headers.map(header =>
                `<th>${escapeHTML(header)}</th>`
              ).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map(row => `
              <tr>
                ${row.map(cell => `<td>${cell}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function renderOverview(data) {
    const stats = getStats(data);

    content.innerHTML = `
      <div class="section-heading">
        <div>
          <h2>Community overview</h2>
          <p>Monitor the main activity across Discuss.</p>
        </div>
        ${button('Refresh data', 'refresh')}
      </div>

      <div class="stats-grid">
        ${statCard('Total users', formatNumber(stats.users))}
        ${statCard('Online users', formatNumber(stats.online))}
        ${statCard('Messages', formatNumber(stats.messages))}
        ${statCard('Pending reports', formatNumber(stats.reports))}
      </div>

      <div class="panel">
        <div class="panel-heading">
          <h2>Administration shortcuts</h2>
        </div>
        <div class="shortcut-grid">
          ${button('Manage users', 'go-users')}
          ${button('Review reports', 'go-moderation')}
          ${button('Announcements', 'go-announcements')}
          ${button('Appearance', 'go-appearance')}
          ${button('App settings', 'go-settings')}
          ${button('System health', 'go-health')}
        </div>
      </div>

      <p class="muted">
        Last refreshed: ${escapeHTML(new Date().toLocaleTimeString())}
      </p>`;
  }

  function filterUsers(users) {
    const term = state.search.trim().toLowerCase();

    if (!term) return users;

    return users.filter(user =>
      String(user.username ?? user.name ?? '')
        .toLowerCase().includes(term) ||
      String(user.email ?? '')
        .toLowerCase().includes(term) ||
      String(user.id ?? '').includes(term)
    );
  }

  function renderUsers(data) {
    const users = getArray(data, 'users', 'items');

    content.innerHTML = `
      <div class="section-heading">
        <div>
          <h2>Community members</h2>
          <p>Search and review registered accounts.</p>
        </div>
        ${button('Refresh', 'refresh')}
      </div>

      <input id="userSearch"
        class="admin-search"
        type="search"
        autocomplete="off"
        placeholder="Search username, email, or ID…"
        value="${escapeHTML(state.search)}">

      <div id="usersTable">
        ${renderUsersTable(users)}
      </div>

      <p class="muted">
        Account actions are not enabled until the matching
        permission-checked server actions are verified.
      </p>`;
  }

  function renderUsersTable(users) {
    return renderTable(
      ['ID', 'Username', 'Email', 'Created'],
      filterUsers(users).map(user => [
        escapeHTML(user.id ?? '—'),
        escapeHTML(user.username ?? user.name ?? 'Unknown'),
        escapeHTML(user.email ?? '—'),
        escapeHTML(formatDate(user.created_at ?? user.created))
      ]),
      'No users match your search.'
    );
  }

  function renderModeration(data) {
    const reports = getArray(data, 'reports', 'items');

    content.innerHTML = `
      <div class="section-heading">
        <div>
          <h2>Moderation queue</h2>
          <p>Review reports returned by the application backend.</p>
        </div>
        ${button('Refresh reports', 'refresh')}
      </div>

      ${renderTable(
        ['ID', 'Reason', 'Status', 'Created'],
        reports.map(report => [
          escapeHTML(report.id ?? '—'),
          escapeHTML(report.reason ?? report.description ?? '—'),
          escapeHTML(report.status ?? 'Pending'),
          escapeHTML(formatDate(report.created_at ?? report.created))
        ]),
        'No reports were returned by the API.'
      )}

      <p class="muted">
        Report actions require verified server-side authorization.
      </p>`;
  }

  function formatDateOrValue(value) {
    if (value == null || value === '') return '—';
    if (typeof value === 'object') return JSON.stringify(value);
    if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(value)) return formatDate(value);

    return String(value);
  }

  function renderListPage(
    heading,
    description,
    items,
    columns,
    emptyMessage
  ) {
    content.innerHTML = `
      <div class="section-heading">
        <div>
          <h2>${escapeHTML(heading)}</h2>
          <p>${escapeHTML(description)}</p>
        </div>
        ${button('Refresh', 'refresh')}
      </div>

      ${renderTable(
        columns.map(column => column.label),
        items.map(item => columns.map(column =>
          escapeHTML(formatDateOrValue(item[column.key]))
        )),
        emptyMessage
      )}`;
  }

  function renderAnnouncements(data) {
    const items = getArray(data, 'announcements', 'items');

    renderListPage(
      'Announcements',
      'Announcements currently returned by the backend.',
      items,
      [
        { label: 'ID', key: 'id' },
        { label: 'Title', key: 'title' },
        { label: 'Message', key: 'message' },
        { label: 'Created', key: 'created_at' }
      ],
      'No announcements were returned by the API.'
    );
  }

  function renderFeedback(data) {
    const items = getArray(data, 'feedback', 'items');

    renderListPage(
      'Community feedback',
      'Suggestions and feedback stored by Discuss.',
      items,
      [
        { label: 'ID', key: 'id' },
        { label: 'Type', key: 'type' },
        { label: 'Message', key: 'message' },
        { label: 'Status', key: 'status' },
        { label: 'Submitted', key: 'created_at' }
      ],
      'No feedback was returned by the API.'
    );
  }

  function renderAudit(data) {
    const items = getArray(data, 'audit', 'logs', 'items');

    renderListPage(
      'Security & audit',
      'Administrative actions recorded by the backend.',
      items,
      [
        { label: 'ID', key: 'id' },
        { label: 'Actor', key: 'username' },
        { label: 'Action', key: 'action' },
        { label: 'Details', key: 'details' },
        { label: 'Time', key: 'created_at' }
      ],
      'No audit entries were returned by the API.'
    );
  }

  function renderHealth(data) {
    const health = data?.health || data?.data?.health || data || {};

    const rows = Object.entries(health)
      .filter(([, value]) =>
        value === null || typeof value !== 'object'
      )
      .map(([key, value]) => [
        escapeHTML(key.replace(/_/g, ' ')),
        escapeHTML(String(value ?? '—'))
      ]);

    content.innerHTML = `
      <div class="section-heading">
        <div>
          <h2>System status</h2>
          <p>Checks returned by the application backend.</p>
        </div>
        ${button('Run check', 'refresh')}
      </div>

      ${renderTable(
        ['Check', 'Result'],
        rows,
        'The API did not return health-check details.'
      )}`;
  }

  function renderSettings(data) {
    const settings =
      data?.settings ||
      data?.data?.settings ||
      data?.data ||
      data ||
      {};

    const entries = Object.entries(settings)
      .filter(([, value]) =>
        value === null || typeof value !== 'object'
      );

    content.innerHTML = `
      <div class="section-heading">
        <div>
          <h2>App configuration</h2>
          <p>Configuration values returned by the backend.</p>
        </div>
        ${button('Refresh', 'refresh')}
      </div>

      ${renderTable(
        ['Setting', 'Value'],
        entries.map(([key, value]) => [
          escapeHTML(key.replace(/_/g, ' ')),
          escapeHTML(String(value ?? '—'))
        ]),
        'No configuration values were returned.'
      )}

      <p class="muted">
        This view is read-only. Changes must use supported,
        permission-checked backend actions.
      </p>`;
  }

  function renderAppearance(data) {
    const theme =
      data?.theme ||
      data?.data?.theme ||
      data?.settings ||
      data?.data ||
      data ||
      {};

    const entries = Object.entries(theme)
      .filter(([, value]) =>
        value === null || typeof value !== 'object'
      );

    content.innerHTML = `
      <div class="section-heading">
        <div>
          <h2>Appearance</h2>
          <p>Theme information returned by Discuss.</p>
        </div>
        ${button('Refresh', 'refresh')}
      </div>

      ${renderTable(
        ['Theme setting', 'Value'],
        entries.map(([key, value]) => [
          escapeHTML(key.replace(/_/g, ' ')),
          escapeHTML(String(value ?? '—'))
        ]),
        'No theme settings were returned.'
      )}

      <p class="muted">
        Theme editing is not enabled unless the backend exposes
        a supported action for saving theme changes.
      </p>`;
  }

  function renderGroups() {
    content.innerHTML = `
      <div class="panel">
        <h2>Groups & Calls</h2>
        <p>
          Group and call management needs a dedicated backend
          action. The current API action list does not confirm
          that such an endpoint exists.
        </p>
        ${button('Check system health', 'go-health')}
      </div>`;
  }

  function renderPage(page, data) {
    switch (page) {
      case 'overview':
        renderOverview(data);
        break;

      case 'users':
        renderUsers(data);
        break;

      case 'moderation':
        renderModeration(data);
        break;

      case 'groups':
        renderGroups();
        break;

      case 'announcements':
        renderAnnouncements(data);
        break;

      case 'appearance':
        renderAppearance(data);
        break;

      case 'settings':
        renderSettings(data);
        break;

      case 'feedback':
        renderFeedback(data);
        break;

      case 'audit':
        renderAudit(data);
        break;

      case 'health':
        renderHealth(data);
        break;

      default:
        content.innerHTML = emptyState('Unknown dashboard section.');
    }
  }

  function updateNavigation(page) {
    if (title) title.textContent = pages[page].title;
    if (subtitle) subtitle.textContent = pages[page].subtitle;

    nav.querySelectorAll('[data-page]').forEach(item => {
      const active = item.dataset.page === page;

      item.classList.toggle('active', active);

      if (active) {
        item.setAttribute('aria-current', 'page');
      } else {
        item.removeAttribute('aria-current');
      }
    });
  }

  async function loadPage(page, force = false) {
    if (!pages[page]) page = 'overview';

    state.page = page;
    showAlert('');
    updateNavigation(page);

    if (state.loading) return;

    if (!force && state.cache[page]) {
      renderPage(page, state.cache[page]);
      return;
    }

    // Groups are intentionally read-only until a real API action exists.
    if (page === 'groups') {
      renderGroups();
      return;
    }

    state.loading = true;
    setLoading(`Loading ${pages[page].title.toLowerCase()}…`);

    try {
      const result = await api(pageActions[page]);

      state.cache[page] = result;
      renderPage(page, result);

      if (updated) {
        updated.textContent =
          `Updated ${new Date().toLocaleTimeString()}`;
      }
    } catch (error) {
      content.innerHTML = `
        <div class="panel error-panel">
          <h2>Unable to load this section</h2>
          <p>${escapeHTML(error.message)}</p>
          <p class="muted">
            Verify that api.php supports this action, the session
            is authenticated, and the server returns valid JSON.
          </p>
          ${button('Try again', 'refresh')}
        </div>`;

      showAlert(error.message || 'The dashboard request failed.');
    } finally {
      state.loading = false;
    }
  }

  nav.addEventListener('click', event => {
    const item = event.target.closest('[data-page]');
    if (!item) return;

    loadPage(item.dataset.page);
  });

  content.addEventListener('click', event => {
    const item = event.target.closest('[data-action]');
    if (!item) return;

    const action = item.dataset.action;

    if (action === 'refresh') {
      delete state.cache[state.page];
      loadPage(state.page, true);
      return;
    }

    if (action.startsWith('go-')) {
      loadPage(action.slice(3));
    }
  });

  content.addEventListener('input', event => {
    if (event.target.id !== 'userSearch') return;

    state.search = event.target.value;

    const users = getArray(state.cache.users, 'users', 'items');
    const table = document.getElementById('usersTable');

    if (table) {
      table.innerHTML = renderUsersTable(users);
    }
  });

  if (refreshButton) {
    refreshButton.addEventListener('click', () => {
      delete state.cache[state.page];
      loadPage(state.page, true);
    });
  }

  loadPage('overview');
})();