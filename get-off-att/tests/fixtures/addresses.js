// The addresses the suite types, and the fixture file each one's recorded geocoder reply lives in.
// Re-record with `npm run test:record` (needs network access to geocoding.geo.census.gov).
module.exports = {
  huntsville: { q: "4800 Bradford Dr NW, Huntsville, AL 35805", file: "huntsville.json", st: "AL" },
  dc:         { q: "1600 Pennsylvania Ave NW, Washington, DC 20500", file: "dc.json", st: "DC" },
  ekalaka:    { q: "100 Main St, Ekalaka, MT 59324", file: "ekalaka.json", st: "MT" },
  hartford:   { q: "550 Main St, Hartford, CT 06103", file: "hartford.json", st: "CT" },
  nomatch:    { q: "99999 Nowhere Blvd, Huntsville, AL 35805", file: "nomatch.json", st: "AL" },
};
