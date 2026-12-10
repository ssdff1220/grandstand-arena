export function createVenueRoom({update, receive}) {
  const session = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  const availability = fetch(new URL('./arena-mode', import.meta.url))
    .then(response => response.ok && response.headers.get('X-Venue-Rooms') === '1')
    .catch(() => false);
  let stream;
  let revision = 0;
  let state;

  function publish(status, capacity, members = {}) {
    state = {status, capacity, selfId: null, players: [], ...members};
    update(state);
  }

  async function join(capacity) {
    const attempt = ++revision;
    stream?.close();
    publish('connecting', capacity);
    const available = await availability;
    if (attempt !== revision) return;
    if (!available) {
      publish('local', capacity);
      return;
    }

    const url = new URL('./arena-room/events', import.meta.url);
    url.search = new URLSearchParams({capacity, session});
    const connection = new EventSource(url);
    stream = connection;
    connection.addEventListener('room', event => {
      if (attempt === revision) publish('joined', capacity, JSON.parse(event.data));
    });
    connection.addEventListener('full', () => {
      connection.close();
      if (attempt === revision) publish('full', capacity);
    });
    connection.onerror = () => {
      if (attempt === revision && state.status !== 'full') publish('connecting', capacity);
    };
    for (const type of ['move', 'chat', 'reaction']) {
      connection.addEventListener(type, event => {
        const data = JSON.parse(event.data);
        if (attempt === revision && data.id !== state?.selfId) receive(type, data);
      });
    }
  }

  async function action(type, fields = {}) {
    if (state?.status === 'local') return 204;
    if (state?.status !== 'joined') return 503;
    const url = new URL('./arena-room/action', import.meta.url);
    url.search = new URLSearchParams({...fields, capacity: state.capacity, session, action: type});
    try {
      const response = await fetch(url, {method: 'POST'});
      return response.status;
    } catch {
      return 503;
    }
  }

  return {join, action};
}
