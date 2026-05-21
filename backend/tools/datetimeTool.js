const datetimeTool = {
  name: 'get_datetime',
  async execute({ timezone = 'UTC', format = 'human' }) {
    try {
      const now = new Date();
      const options = { timeZone: timezone };
      const localTime = new Intl.DateTimeFormat('en-US', {
        ...options,
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        weekday: 'long', timeZoneName: 'long'
      }).format(now);

      return {
        iso: now.toISOString(),
        unix: Math.floor(now.getTime() / 1000),
        human: localTime,
        timezone,
        utc_offset: new Intl.DateTimeFormat('en', { timeZone: timezone, timeZoneName: 'short' }).formatToParts(now).find(p => p.type === 'timeZoneName')?.value || timezone
      };
    } catch (error) {
      return { error: `Datetime error: ${error.message}`, iso: new Date().toISOString() };
    }
  }
};

module.exports = datetimeTool;
