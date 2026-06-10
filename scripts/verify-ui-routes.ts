const baseUrl = process.env.APP_URL ?? "http://localhost:3000";

const checks = [
  {
    path: "/",
    expected: ["StudioOps MVP", "Pilot configuration ready"],
  },
  {
    path: "/dashboard",
    expected: [
      "Dashboard",
      "New leads needing response",
      "Next actions due",
      "Upcoming bookings: next 7 days",
      "Unpaid requested deposits",
      "Today's bookings",
    ],
  },
  {
    path: "/leads",
    expected: [
      "Leads",
      "Maya Brooks",
      "Ethan Cole",
      "Lead detail",
      "View workflow",
    ],
  },
  {
    path: "/clients",
    expected: ["Clients", "Create contact", "Contact detail"],
  },
  {
    path: "/bookings",
    expected: [
      "Bookings",
      "Podcast Room",
      "Photo Room",
      "Booking detail",
      "View workflow",
      "Create conflicting confirmed booking",
    ],
  },
  { path: "/catalog", expected: ["Catalog", "Spaces", "Sony Camera Kit"] },
  {
    path: "/templates",
    expected: ["Templates", "First reply to inquiry", "Copy"],
  },
  {
    path: "/settings",
    expected: ["Settings", "Studio", "Pilot checklist"],
  },
  {
    path: "/import",
    expected: ["Import", "Contacts", "Leads", "Preview", "Import valid rows"],
  },
];

async function main() {
  const results = [];

  for (const check of checks) {
    const response = await fetch(`${baseUrl}${check.path}`);
    const html = await response.text();
    const missing = check.expected.filter((text) => !html.includes(text));

    results.push({
      path: check.path,
      status: response.status,
      ok: response.ok && missing.length === 0,
      missing,
    });
  }

  const leadsResponse = await fetch(`${baseUrl}/leads`);
  const leadsHtml = await leadsResponse.text();
  const leadPath = leadsHtml.match(/\/leads\?lead=([^"&]+)/)?.[0];

  if (leadPath) {
    const response = await fetch(`${baseUrl}${leadPath}`);
    const html = await response.text();
    const expected = ["Quick status", "Add note", "Relevant templates"];
    const missing = expected.filter((text) => !html.includes(text));

    results.push({
      path: leadPath,
      status: response.status,
      ok: response.ok && missing.length === 0,
      missing,
    });
  } else {
    results.push({
      path: "/leads?lead=<seed>",
      status: leadsResponse.status,
      ok: false,
      missing: ["seed lead detail link"],
    });
  }

  const bookingsResponse = await fetch(`${baseUrl}/bookings`);
  const bookingsHtml = await bookingsResponse.text();
  const bookingPath = bookingsHtml.match(/\/bookings\?booking=([^"&]+)/)?.[0];

  if (bookingPath) {
    const response = await fetch(`${baseUrl}${bookingPath}`);
    const html = await response.text();
    const expected = ["Booking status", "Deposit status", "Add note", "Relevant templates"];
    const missing = expected.filter((text) => !html.includes(text));

    results.push({
      path: bookingPath,
      status: response.status,
      ok: response.ok && missing.length === 0,
      missing,
    });
  } else {
    results.push({
      path: "/bookings?booking=<seed>",
      status: bookingsResponse.status,
      ok: false,
      missing: ["seed booking detail link"],
    });
  }

  console.log(JSON.stringify(results, null, 2));

  if (results.some((result) => !result.ok)) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
