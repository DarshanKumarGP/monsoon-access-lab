export const pilot = {
  id: "east-bengaluru-exercise",
  name: "East Bengaluru",
  label: "Illustrative corridor",
  nodes: [
    { id: "krp", name: "KR Puram", x: 119, y: 124, residents: 3400 },
    { id: "mah", name: "Mahadevapura", x: 226, y: 227, residents: 4200 },
    { id: "hoodi", name: "Hoodi", x: 398, y: 116, residents: 3500 },
    { id: "seetha", name: "Seetharampalya", x: 509, y: 156, residents: 2000 },
    { id: "kund", name: "Kundalahalli", x: 605, y: 203, residents: 2900 },
    { id: "itpl", name: "ITPL", x: 752, y: 139, residents: 1700 },
    { id: "white", name: "Whitefield", x: 869, y: 225, residents: 3700 },
    { id: "var", name: "Varthur", x: 788, y: 421, residents: 3800 },
    { id: "nall", name: "Nallurhalli", x: 681, y: 315, residents: 2800 },
    { id: "mun", name: "Munnekollal", x: 505, y: 369, residents: 4300 },
    { id: "mara", name: "Marathahalli", x: 365, y: 320, residents: 5700 },
    { id: "kad", name: "Kadubeesanahalli", x: 358, y: 428, residents: 2700 },
    { id: "bell", name: "Bellandur", x: 245, y: 497, residents: 5400 },
    { id: "yem", name: "Yemalur", x: 155, y: 380, residents: 1700 },
    { id: "hal", name: "HAL", x: 105, y: 286, residents: 2700 },
    { id: "har", name: "Haralur", x: 367, y: 525, residents: 2200 }
  ],
  roads: [
    ["outer-north", "krp", "mah", "Outer Ring Road North", 7, 21, 2100],
    ["hoodi-main", "krp", "hoodi", "Hoodi Main Road", 9, 26, 1700],
    ["mah-hoodi", "mah", "hoodi", "Hoodi Connector", 6, 18, 1200],
    ["hoodi-seetha", "hoodi", "seetha", "Graphite India Road", 5, 15, 1000],
    ["seetha-kund", "seetha", "kund", "Kundalahalli Main Road", 5, 13, 1300],
    ["kund-itpl", "kund", "itpl", "ITPL Main Road", 8, 21, 1500],
    ["itpl-white", "itpl", "white", "Whitefield Main Road", 7, 18, 1500],
    ["itpl-nall", "itpl", "nall", "EPIP Link", 7, 19, 1300],
    ["kund-nall", "kund", "nall", "Nallurhalli Connector", 5, 14, 1100],
    ["nall-white", "nall", "white", "Whitefield Connector", 7, 21, 1400],
    ["nall-var", "nall", "var", "Varthur Lake Road", 7, 19, 1150],
    ["white-var", "white", "var", "Whitefield–Varthur Road", 8, 25, 1450],
    ["outer-mara", "mah", "mara", "Outer Ring Road at Marathahalli", 8, 23, 2300],
    ["mara-kund", "mara", "kund", "Marathahalli Underpass", 8, 25, 1900],
    ["mara-mun", "mara", "mun", "Munnekollal Main Road", 5, 10, 1200],
    ["mun-kund", "mun", "kund", "AECS Layout Connector", 6, 14, 1100],
    ["mun-nall", "mun", "nall", "Brookefield Connector", 8, 21, 1100],
    ["mara-kad", "mara", "kad", "Outer Ring Road South", 5, 15, 1900],
    ["kad-mun", "kad", "mun", "Panathur Underpass", 6, 19, 1200],
    ["kad-bell", "kad", "bell", "Bellandur Service Road", 6, 18, 1500],
    ["kad-har", "kad", "har", "Kadubeesanahalli Link", 7, 18, 900],
    ["bell-har", "bell", "har", "Haralur Road", 7, 17, 1100],
    ["var-har", "var", "har", "Gunjur Connector", 15, 47, 1100],
    ["bell-yem", "bell", "yem", "Bellandur Lake Road", 7, 20, 950],
    ["yem-hal", "yem", "hal", "Yemalur Main Road", 6, 16, 900],
    ["hal-mah", "hal", "mah", "HAL Eastern Connector", 7, 21, 1300],
    ["hal-mara", "hal", "mara", "Old Airport Road", 9, 26, 1700]
  ].map(([id, from, to, name, drive, walk, capacity]) => ({ id, from, to, name, drive, walk, capacity })),
  services: [
    {
      id: "purple", name: "Purple Line", mode: "metro", headway: 6,
      stops: ["krp", "hoodi", "seetha", "kund", "itpl", "white"],
      segments: [6, 3, 3, 5, 5].map(time => ({ time }))
    },
    {
      id: "ring", name: "Outer Ring bus", mode: "bus", headway: 12,
      stops: ["bell", "kad", "mara", "mah", "krp"],
      segments: ["kad-bell", "mara-kad", "outer-mara", "outer-north"].map(road => ({ road }))
    },
    {
      id: "east", name: "Whitefield connector bus", mode: "bus", headway: 14,
      stops: ["mara", "kund", "nall", "white", "var"],
      segments: ["mara-kund", "kund-nall", "nall-white", "white-var"].map(road => ({ road }))
    },
    {
      id: "local", name: "Eastern feeder bus", mode: "bus", headway: 10,
      stops: ["mara", "mun", "nall", "itpl"],
      segments: ["mara-mun", "mun-nall", "itpl-nall"].map(road => ({ road }))
    }
  ],
  clinics: [{ node: "mah", name: "Mahadevapura care site" }, { node: "white", name: "Whitefield care site" }],
  depot: "krp",
  candidates: [
    { node: "mara", name: "Marathahalli outreach point" },
    { node: "mun", name: "Munnekollal outreach point" },
    { node: "var", name: "Varthur outreach point" },
    { node: "bell", name: "Bellandur outreach point" },
    { node: "har", name: "Haralur outreach point" }
  ],
  demand: [
    { from: "bell", to: "itpl", count: 760 }, { from: "mara", to: "itpl", count: 1250 },
    { from: "var", to: "krp", count: 650 }, { from: "white", to: "hal", count: 770 },
    { from: "hal", to: "hoodi", count: 650 }, { from: "har", to: "mah", count: 460 },
    { from: "krp", to: "nall", count: 950 }, { from: "kad", to: "white", count: 800 }
  ],
  scenarios: [
    { id: "typical", name: "Normal conditions", description: "Open roads at modeled peak demand.", closed: [] },
    {
      id: "monsoon", name: "Monsoon disruption",
      description: "Underpass closures divert trips toward Brookefield and Whitefield.",
      closed: ["mara-kund", "kad-mun", "nall-var"]
    },
    {
      id: "severe", name: "Widespread closures",
      description: "Several connecting roads are closed at the same time.",
      closed: ["mara-kund", "kad-mun", "nall-var", "outer-mara", "bell-yem", "mun-nall"]
    }
  ]
};
