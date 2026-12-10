import { shortestPaths } from "../site/model.mjs";
import { pilot } from "../site/data/east-bengaluru.mjs";

export const defaults = Object.freeze({ rate: 10, mah: 150, white: 150, perTeam: 100, kits: 150 });
export const limits = { rate: 50, mah: 1000, white: 1000, perTeam: 500, kits: 1000 };

export function readCapacity(input) {
  const result = {};
  for (const [field, max] of Object.entries(limits)) {
    const value = input?.[field];
    if (!Number.isInteger(value) || value < 0 || value > max) {
      throw new Error("Invalid response capacity. Check demand, clinic slots, team slots and kits.");
    }
    result[field] = value;
  }
  return result;
}

// Integer maximum flow. Reverse links let a later community needing a particular
// clinic displace a flexible assignment to a different reachable site.
export function allocateRequests(communities, sites, kits) {
  const source = 0, pool = 1, sink = 2;
  const graph = Array.from({ length: 3 + communities.length + sites.length }, () => []);
  function connect(from, to, limit) {
    const edge = { to, remaining: limit, reverse: graph[to].length };
    graph[from].push(edge);
    graph[to].push({ to: from, remaining: 0, reverse: graph[from].length - 1 });
    return edge;
  }
  const stock = connect(pool, sink, kits);
  const siteStart = 3 + communities.length;
  const slots = sites.map((site, i) => connect(siteStart + i, site.mobile ? pool : sink, site.slots));
  const demand = communities.map((community, i) => {
    const input = connect(source, 3 + i, community.requests);
    sites.forEach((site, j) => {
      if (community.targets.includes(site.id)) connect(3 + i, siteStart + j, community.requests);
    });
    return input;
  });

  function augment() {
    const parent = new Map([[source, null]]);
    const queue = [source];
    for (const from of queue) {
      if (parent.has(sink)) break;
      for (const edge of graph[from]) {
        if (!edge.remaining || parent.has(edge.to)) continue;
        parent.set(edge.to, { from, edge });
        queue.push(edge.to);
      }
    }
    if (!parent.has(sink)) return false;
    const path = [];
    for (let at = sink; at !== source; at = parent.get(at).from) path.push(parent.get(at).edge);
    const count = Math.min(...path.map(edge => edge.remaining));
    for (const edge of path) {
      edge.remaining -= count;
      graph[edge.to][edge.reverse].remaining += count;
    }
    return true;
  }
  while (augment()) { /* Stop once no additional request can be assigned. */ }

  const rows = communities.map((row, i) => ({
    ...row, served: row.requests - demand[i].remaining, unmet: demand[i].remaining
  }));
  const total = rows.reduce((sum, row) => sum + row.requests, 0);
  const served = rows.reduce((sum, row) => sum + row.served, 0);
  const outside = rows.reduce((sum, row) => sum + (row.targets.length ? 0 : row.requests), 0);
  return {
    rows, total, served, unmet: total - served, outside, shortfall: total - served - outside,
    kitsUsed: kits - stock.remaining,
    sites: sites.map((site, i) => ({ ...site, used: site.slots - slots[i].remaining }))
  };
}

export function capacityChoices(ranked, incidents, threshold, budget, input) {
  const capacity = readCapacity(input);
  if (![0, 1, 2].includes(budget)) throw new Error("Choose zero, one or two teams.");
  const cases = incidents.map(({ model }) => {
    const clinics = pilot.clinics.map(({ node }) => ({
      id: node, mobile: false, slots: model.unavailableCare.has(node) ? 0 : capacity[node],
      closed: model.unavailableCare.has(node)
    }));
    const paths = pilot.nodes.map(node => shortestPaths(model.graph, node.id).times);
    function calculate(reachable) {
      const sites = [...clinics, ...reachable.map(id => ({ id, mobile: true, slots: capacity.perTeam }))];
      const communities = pilot.nodes.map((node, i) => ({
        id: node.id, name: node.name, requests: Math.ceil(node.residents * capacity.rate / 1000),
        targets: sites.filter(site => !site.closed && paths[i].get(site.id) <= threshold).map(site => site.id)
      }));
      return allocateRequests(communities, sites, capacity.kits);
    }
    return { calculate, baseline: calculate([]).served };
  });

  const choices = [];
  for (const plan of ranked) {
    if (plan.sites.length > budget || plan.sites.length > capacity.kits || (plan.sites.length && !capacity.perTeam)) continue;
    const results = plan.results.map((result, i) => {
      const allocation = cases[i].calculate(result.reachable);
      allocation.extraKitGain = allocation.shortfall && allocation.kitsUsed === capacity.kits
        ? allocateRequests(allocation.rows, allocation.sites, capacity.kits + 25).served - allocation.served : 0;
      const active = allocation.sites.filter(site => site.mobile && site.used > 0);
      return { ...result, allocation, baselineServed: cases[i].baseline,
        deployments: result.deployments.filter(d => active.some(site => site.id === d.site)) };
    });
    // Do not offer a plan reserving a team that never serves a request.
    if (plan.sites.some(id => !results.some(r => r.deployments.some(d => d.site === id)))) continue;
    const times = results.flatMap(r => r.deployments.map(d => d.path.minutes));
    const counts = results.map(r => r.allocation.served);
    const worstServed = Math.min(...counts);
    const averageServed = counts.reduce((sum, count) => sum + count, 0) / counts.length;
    choices.push({ ...plan, longestDispatch: times.length ? Math.max(...times) : null, results, capacity, budget, worstServed, averageServed });
  }
  // Stable ties retain the geographic ranking after preferring fewer teams.
  choices.sort((a, b) => b.worstServed - a.worstServed || b.averageServed - a.averageServed ||
    a.sites.length - b.sites.length);
  return choices.slice(0, 2);
}

export function capacityBrief(plan) {
  if (!plan.capacity) return [];
  const { capacity, budget } = plan;
  const { allocation, baselineServed } = plan.results[0];
  return [
    "Response capacity · one illustrative shift",
    "Assumed requests per 1,000 residents: " + capacity.rate,
    "Teams available: " + budget + " · slots per team: " + capacity.perTeam,
    "Outreach kits used: " + allocation.kitsUsed + " of " + capacity.kits,
    "Requests served: " + allocation.served + " of " + allocation.total + " (clinics alone: " + baselineServed + ")",
    "Unmet: " + allocation.unmet + " · outside target: " + allocation.outside + " · capacity shortfall: " + allocation.shortfall,
    ...allocation.sites.map(site => pilot.nodes.find(node => node.id === site.id).name +
      " · " + (site.closed ? "out of service" : site.used + " of " + site.slots + " slots used")),
    "Worst case across both scenarios: " + plan.worstServed + " requests served.", ""
  ];
}
