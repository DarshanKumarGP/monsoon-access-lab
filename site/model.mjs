export function validateNetwork(network) {
  const nodes = new Set(network.nodes.map(node => node.id));
  const roads = new Map(network.roads.map(road => [road.id, road]));
  const serviceIds = new Set(network.services.map(service => service.id));
  if (nodes.size !== network.nodes.length || roads.size !== network.roads.length ||
      serviceIds.size !== network.services.length) {
    throw new Error("Network identifiers must be unique.");
  }
  for (const node of network.nodes) {
    if (!node.id || !node.name || !Number.isFinite(node.x) || !Number.isFinite(node.y) ||
        !Number.isSafeInteger(node.residents) || node.residents < 0) {
      throw new Error("A population node is invalid.");
    }
  }
  for (const road of network.roads) {
    if (!nodes.has(road.from) || !nodes.has(road.to) || road.from === road.to ||
        ![road.drive, road.walk, road.capacity].every(value => Number.isFinite(value) && value > 0)) {
      throw new Error("A road is invalid: " + road.id);
    }
  }
  for (const service of network.services) {
    if (!["bus", "metro"].includes(service.mode) || !Number.isFinite(service.headway) || service.headway <= 0 ||
        service.stops.length !== service.segments.length + 1 || new Set(service.stops).size !== service.stops.length ||
        !service.stops.every(id => nodes.has(id))) {
      throw new Error("A transit service is invalid: " + service.id);
    }
    for (const [index, segment] of service.segments.entries()) {
      const road = roads.get(segment.road);
      const ends = service.stops.slice(index, index + 2);
      if (service.mode === "bus" ? !road || !ends.includes(road.from) || !ends.includes(road.to)
        : !Number.isFinite(segment.time) || segment.time <= 0) {
        throw new Error("A transit segment is invalid: " + service.id);
      }
    }
  }
  if (![network.depot, ...network.clinics.map(clinic => clinic.node),
    ...network.candidates.map(candidate => candidate.node)].every(id => nodes.has(id)) ||
    new Set(network.candidates.map(candidate => candidate.node)).size !== network.candidates.length) {
    throw new Error("A facility is invalid.");
  }
  for (const trip of network.demand) {
    if (!nodes.has(trip.from) || !nodes.has(trip.to) || trip.from === trip.to ||
        !Number.isSafeInteger(trip.count) || trip.count < 0) {
      throw new Error("A demand record is invalid.");
    }
  }
  for (const scenario of network.scenarios) {
    if (!scenario.closed.every(id => roads.has(id))) throw new Error("Unknown road in " + scenario.id);
  }
}

export function roadGraph(network, closed, mode, times) {
  const graph = new Map(network.nodes.map(node => [node.id, []]));
  for (const road of network.roads) {
    if (closed.has(road.id)) continue;
    const minutes = times?.get(road.id) ?? road[mode];
    graph.get(road.from).push({ to: road.to, minutes, road: road.id });
    graph.get(road.to).push({ to: road.from, minutes, road: road.id });
  }
  return graph;
}

export function shortestPaths(graph, start) {
  const times = new Map(graph.has(start) ? [[start, 0]] : []);
  const previous = new Map();
  const pending = new Set(times.keys());
  while (pending.size) {
    let current;
    let best = Infinity;
    for (const node of pending) {
      if (times.get(node) >= best) continue;
      current = node;
      best = times.get(node);
    }
    pending.delete(current);
    for (const edge of graph.get(current)) {
      const arrival = best + edge.minutes;
      if (arrival >= (times.get(edge.to) ?? Infinity)) continue;
      times.set(edge.to, arrival);
      previous.set(edge.to, { ...edge, from: current });
      pending.add(edge.to);
    }
  }
  return { times, previous };
}

export function extractPath(paths, destination) {
  if (!paths.times.has(destination)) return null;
  const steps = [];
  let current = destination;
  while (paths.previous.has(current)) {
    const step = paths.previous.get(current);
    steps.push(step);
    current = step.from;
  }
  steps.reverse();
  return { minutes: paths.times.get(destination), steps, nodes: [current, ...steps.map(step => step.to)] };
}

function roadTimes(network, volume) {
  return new Map(network.roads.map(road => {
    const load = (volume.get(road.id) ?? 0) / road.capacity;
    return [road.id, road.drive * (1 + 0.15 * load ** 4)];
  }));
}

export function modelTraffic(network, closed, demand) {
  const volume = new Map(network.roads.map(road => [road.id, 0]));
  // Smooth several rounds of assignment so a single tie-break does not define the whole scenario.
  for (let round = 1; round <= 12; round++) {
    const graph = roadGraph(network, closed, "drive", roadTimes(network, volume));
    const assigned = new Map();
    for (const trip of demand) {
      const route = extractPath(shortestPaths(graph, trip.from), trip.to);
      for (const step of route?.steps ?? []) {
        assigned.set(step.road, (assigned.get(step.road) ?? 0) + trip.count);
      }
    }
    for (const [id, count] of volume) volume.set(id, count + ((assigned.get(id) ?? 0) - count) / round);
  }
  const times = roadTimes(network, volume);
  const graph = roadGraph(network, closed, "drive", times);
  const roads = network.roads.map(road => ({
    ...road, count: volume.get(road.id), minutes: times.get(road.id),
    ratio: volume.get(road.id) / road.capacity, closed: closed.has(road.id)
  }));
  const unmetTrips = demand.reduce((sum, trip) =>
    sum + (shortestPaths(graph, trip.from).times.has(trip.to) ? 0 : trip.count), 0);
  return { roads, graph, times, unmetTrips };
}

export function transitOption(network, closed, times, from, to, mode) {
  const walking = roadGraph(network, closed, "walk");
  const access = shortestPaths(walking, from);
  const arrival = shortestPaths(walking, to);
  let best = null;
  for (const service of network.services.filter(line => line.mode === mode)) {
    for (const [start, board] of service.stops.entries()) {
      const initialWalk = access.times.get(board) ?? Infinity;
      if (initialWalk > 24) continue;
      for (const direction of [1, -1]) {
        const ride = [board];
        const drivenRoads = [];
        let onBoard = 0;
        for (let end = start + direction; end >= 0 && end < service.stops.length; end += direction) {
          const leg = service.segments[Math.min(end, end - direction)];
          if (leg.road && closed.has(leg.road)) break;
          onBoard += leg.road ? (times.get(leg.road) + 1) : leg.time;
          if (leg.road) drivenRoads.push(leg.road);
          const leave = service.stops[end];
          ride.push(leave);
          const finalWalk = arrival.times.get(leave) ?? Infinity;
          const wait = service.headway / 2;
          const minutes = initialWalk + onBoard + wait + finalWalk;
          if (finalWalk > 24 || (best && minutes >= best.minutes)) continue;
          best = {
            service: service.name, mode, minutes, wait, onBoard, board, leave,
            ride: [...ride], drivenRoads: [...drivenRoads],
            access: extractPath(access, board),
            egress: extractPath(arrival, leave)
          };
        }
      }
    }
  }
  return best;
}

export function analyzeScenario(network, roadIds, shiftPercent = 0) {
  if (!Number.isFinite(shiftPercent) || shiftPercent < 0 || shiftPercent > 100) {
    throw new Error("Mode shift must be between 0 and 100 percent.");
  }
  const closed = new Set(roadIds);
  if ([...closed].some(id => !network.roads.some(road => road.id === id))) {
    throw new Error("Scenario contains an unknown road.");
  }
  const initial = modelTraffic(network, closed, network.demand);
  let diverted = 0;
  const remaining = network.demand.map(trip => {
    if (shiftPercent === 0) return trip;
    const roadTime = shortestPaths(initial.graph, trip.from).times.get(trip.to) ?? Infinity;
    const transitTimes = ["bus", "metro"].map(mode =>
      transitOption(network, closed, initial.times, trip.from, trip.to, mode)?.minutes ?? Infinity);
    const fastestTransit = Math.min(...transitTimes);
    if (!Number.isFinite(fastestTransit) || fastestTransit > roadTime * 1.35) return trip;
    const shifted = Math.round(trip.count * shiftPercent / 100);
    diverted += shifted;
    return { ...trip, count: trip.count - shifted };
  });
  const traffic = diverted ? modelTraffic(network, closed, remaining) : initial;
  return { ...traffic, closed, diverted };
}

function timeFromSites(network, graph, sites) {
  const result = new Map(network.nodes.map(node => [node.id, Infinity]));
  for (const site of sites) {
    for (const [id, minutes] of shortestPaths(graph, site).times) {
      result.set(id, Math.min(minutes, result.get(id)));
    }
  }
  return result;
}

export function accessCoverage(network, scenario, threshold, sites = []) {
  const activeClinics = network.clinics.filter(clinic => !scenario.unavailableCare?.has(clinic.node));
  const times = timeFromSites(network, scenario.graph, [...activeClinics.map(clinic => clinic.node), ...sites]);
  const rows = network.nodes.map(node => ({
    ...node, minutes: times.get(node.id), covered: times.get(node.id) <= threshold
  }));
  return {
    rows,
    total: rows.reduce((sum, row) => sum + row.residents, 0),
    covered: rows.reduce((sum, row) => sum + (row.covered ? row.residents : 0), 0)
  };
}

export function rankReliefPlans(network, incidents, threshold, budget) {
  if (incidents.length === 0 || ![1, 2].includes(budget)) {
    throw new Error("Relief planning needs at least one scenario and a budget of one or two sites.");
  }
  const candidates = network.candidates.map(candidate => candidate.node);
  const combinations = [[]];
  for (const [index, site] of candidates.entries()) {
    combinations.push([site]);
    if (budget === 2) combinations.push(...candidates.slice(index + 1).map(other => [site, other]));
  }
  const cases = incidents.map(incident => ({
    ...incident, coverage: accessCoverage(network, incident.model, threshold),
    deploymentPaths: shortestPaths(incident.model.graph, network.depot)
  }));
  const plans = combinations.map(sites => {
    const results = cases.map(incident => {
      const reachable = sites.filter(site => incident.deploymentPaths.times.has(site));
      const coverage = accessCoverage(network, incident.model, threshold, reachable);
      const communities = coverage.rows.map((row, index) => {
        const before = incident.coverage.rows[index];
        return { ...row, before: before.minutes, restored: row.covered && !before.covered };
      });
      const restored = coverage.covered - incident.coverage.covered;
      return { name: incident.name, covered: coverage.covered, baselineCovered: incident.coverage.covered,
        total: coverage.total, restored, reachable, communities,
        deployments: reachable.map(site => ({ site, path: extractPath(incident.deploymentPaths, site) })) };
    });
    const dispatchTimes = results.flatMap(result => result.deployments.map(deployment => deployment.path.minutes));
    return {
      sites, results,
      worstCovered: Math.min(...results.map(result => result.covered)),
      averageCovered: results.reduce((sum, result) => sum + result.covered, 0) / results.length,
      longestDispatch: dispatchTimes.length ? Math.max(...dispatchTimes) : null
    };
  });
  return plans.sort((a, b) => b.worstCovered - a.worstCovered || b.averageCovered - a.averageCovered ||
    a.sites.length - b.sites.length || (a.longestDispatch ?? Infinity) - (b.longestDispatch ?? Infinity));
}
