const daySeconds = 86400;

function serviceRuns(calendar, date, weekday) {
  return calendar.exceptions[date] ?? (
    date >= calendar.start && date <= calendar.end && calendar.days[weekday] === 1
  );
}

export function nextScheduledTrip(feed, date, readyAt) {
  const today = new Date(date + "T00:00:00Z");
  const yesterday = new Date(today.getTime() - daySeconds * 1000).toISOString().slice(0, 10);
  const weekday = (today.getUTCDay() + 6) % 7;
  const serviceDays = [[yesterday, (weekday + 6) % 7, -daySeconds], [date, weekday, 0]];
  let best = null;
  for (const pattern of feed.patterns) {
    const [walkIn, walkOut] = pattern.walk;
    for (const [serviceDate, day, offset] of serviceDays) {
      if (!serviceRuns(feed.calendars[pattern.service], serviceDate, day)) continue;
      for (const [scheduledDeparture, scheduledArrival] of pattern.times) {
        const boarding = scheduledDeparture + offset;
        if (boarding < readyAt + walkIn || boarding >= daySeconds) continue;
        const alighting = scheduledArrival + offset;
        const arrival = alighting + walkOut;
        if (best && (best.arrival < arrival || (best.arrival === arrival && best.boarding <= boarding))) continue;
        best = { route: pattern.route, stops: pattern.stops, walkIn, walkOut, boarding, alighting, arrival, wait: boarding - readyAt - walkIn };
      }
    }
  }
  return best;
}

export function timetableComparison(data, date, time, busSuspended) {
  const day = new Date(date + "T00:00:00Z");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < data.start || date > data.end
    || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date
  ) return null;
  const [hours, minutes] = time.split(":").map(Number);
  const readyAt = hours * 3600 + minutes * 60;
  const bus = nextScheduledTrip(data.bus, date, readyAt);
  const metro = nextScheduledTrip(data.metro, date, readyAt);
  const best = metro && (busSuspended || !bus || metro.arrival <= bus.arrival) ? "metro"
    : bus && !busSuspended ? "bus" : null;
  return { bus, metro, best, readyAt };
}

export function scheduledClock(seconds) {
  const time = Math.floor(seconds / 60) % 1440;
  const text = Math.floor(time / 60).toString().padStart(2, "0") + ":" + (time % 60).toString().padStart(2, "0");
  return seconds >= daySeconds ? text + " next day" : text;
}
