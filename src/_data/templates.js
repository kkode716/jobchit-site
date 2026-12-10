// The printable templates. Each slug has a page in src/templates/ and a PDF built from it by scripts/pdf.mjs.
export default [
  {
    slug: 'change-order-remodelers',
    name: 'Change order for remodelers',
    summary: 'For kitchens, baths and bigger jobs: the change, the price and schedule effect, the new contract total and both signatures.',
  },
  {
    slug: 'change-order-handymen',
    name: 'Change order for handymen',
    summary: 'A shorter form for small jobs: what changes, the price, the new total and both signatures.',
  },
  {
    slug: 'estimate',
    name: 'Estimate',
    summary: 'Line items, subtotal, tax and total, with a line for the customer to sign.',
  },
  {
    slug: 'change-order-painters',
    name: 'Change order for painters',
    summary: 'For an added room or a color change: surfaces, coats, paint, the price change and both signatures.',
  },
  {
    slug: 'estimate-painters',
    name: 'Estimate for painters',
    summary: 'Rooms and surfaces, coats, paint and sheen, who supplies the paint, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-flooring',
    name: 'Change order for flooring',
    summary: 'For more square feet, a different floor or subfloor repair found at tear-out: the price change and both signatures.',
  },
  {
    slug: 'estimate-flooring',
    name: 'Estimate for flooring',
    summary: 'Square feet, material, tear-out and disposal, subfloor prep, trim, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-decks',
    name: 'Change order for decks',
    summary: 'For a bigger deck, added stairs or new decking: footings, railings, permit changes, the new total and both signatures.',
  },
  {
    slug: 'estimate-decks',
    name: 'Estimate for decks',
    summary: 'Size, decking and framing, footings, railings and stairs, the permit, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-bathrooms',
    name: 'Change order for bathrooms',
    summary: 'For new fixtures, more tile or hidden damage: plumbing and electrical moves, allowance against actual cost and both signatures.',
  },
  {
    slug: 'estimate-bathrooms',
    name: 'Estimate for bathrooms',
    summary: 'Fixtures, tile area, plumbing and electrical moves, allowances, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-kitchens',
    name: 'Change order for kitchens',
    summary: 'For cabinet, counter or appliance changes: allowances against actual cost, lead times, the new total and both signatures.',
  },
  {
    slug: 'estimate-kitchens',
    name: 'Estimate for kitchens',
    summary: 'Cabinets, countertops, appliances, allowances and lead times, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-roofing',
    name: 'Change order for roofing',
    summary: 'For damaged decking or a material change: tear-off layers, flashing, ventilation, the price change and both signatures.',
  },
  {
    slug: 'estimate-roofing',
    name: 'Estimate for roofing',
    summary: 'Roof area and pitch, tear-off, roofing product, flashing, ventilation, decking allowance, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-electricians',
    name: 'Change order for electricians',
    summary: 'For added circuits, panel or service changes and fixture swaps: location, wire and breaker size, permit or inspection, the price change and both signatures.',
  },
  {
    slug: 'estimate-electricians',
    name: 'Estimate for electricians',
    summary: 'Service and panel size, new circuits and breakers, wire, devices and fixtures, wall patching, permit, line items and total, with a line to sign.',
  },
  {
    slug: 'work-order-electricians',
    name: 'Work order for electricians',
    summary: 'For the crew on the day: job address, work requested, scope, materials used, permit and inspection, labor hours, and the customer signing off when the work is done.',
  },
  {
    slug: 'change-order-concrete',
    name: 'Change order for concrete',
    summary: 'For a bigger slab, a thicker pour or a new finish: size, thickness, yardage, mix, rebar or mesh, excavation, the price change and both signatures.',
  },
  {
    slug: 'estimate-concrete',
    name: 'Estimate for concrete',
    summary: 'Area and thickness, yards, mix and PSI, rebar or mesh, base and excavation, finish, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-hvac',
    name: 'Change order for HVAC',
    summary: 'For a bigger or more efficient unit, extra duct runs or a new thermostat: equipment, size, efficiency, refrigerant, ducts, line set, the price change and both signatures.',
  },
  {
    slug: 'estimate-hvac',
    name: 'Estimate for HVAC',
    summary: 'System type, make and model, tons or BTU, SEER2 or AFUE, refrigerant, ducts, line set, thermostat and electrical, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-plumbers',
    name: 'Change order for plumbers',
    summary: 'For a fixture upgrade, a rerouted line or corroded pipe found mid-job: fixtures, pipe material and size, drains and vents, water heater, walls opened, the price change and both signatures.',
  },
  {
    slug: 'estimate-plumbers',
    name: 'Estimate for plumbers',
    summary: 'Fixtures, pipe material and size, drains and vents, water heater, sewer line, gas line and walls opened, line items and total, with a line to sign.',
  },
  {
    slug: 'price-list-plumbers',
    name: 'Price list for plumbers',
    summary: 'Your flat-rate prices on one sheet: each service, its flat price, the labor and materials it includes, plus trip fee and after-hours rates.',
  },
  {
    slug: 'change-order-fencing',
    name: 'Change order for fencing',
    summary: 'For a moved fence line, an extra gate or rock hit while digging: linear feet, material and height, posts and footings, gates, old fence removal, the price change and both signatures.',
  },
  {
    slug: 'estimate-fencing',
    name: 'Estimate for fencing',
    summary: 'Linear feet, material and height, posts and footings, gates, slope or rock, property line and utility locate, old fence removal, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-tile',
    name: 'Change order for tile',
    summary: 'For a bigger area, a new pattern or a bad subfloor under the old tile: square feet, tile and layout, leveling and backer board, waterproofing, grout and trim, the price change and both signatures.',
  },
  {
    slug: 'estimate-tile',
    name: 'Estimate for tile',
    summary: 'Floor, wall and shower square feet, tile and layout, subfloor prep, backer board and waterproofing, grout and trim, old tile removal, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-siding',
    name: 'Change order for siding',
    summary: 'For rotten sheathing behind the old siding, a new product or color, or extra walls: squares, siding and color, house wrap, trim, soffit and fascia, flashing, the price change and both signatures.',
  },
  {
    slug: 'estimate-siding',
    name: 'Estimate for siding',
    summary: 'Wall area in squares, siding, profile and color, house wrap, trim and corners, soffit and fascia, flashing, stories and access, old siding removal, line items and total, with a line to sign.',
  },  {
    slug: 'change-order-landscaping',
    name: 'Change order for landscaping',
    summary: 'For more yard, a swapped plant or rock hit while digging: area, plants, sod or seed, mulch and stone, grading, irrigation, hardscape, the price change and both signatures.',
  },
  {
    slug: 'change-order-drywall',
    name: 'Change order for drywall',
    summary: 'For extra walls, a different board or water damage found behind the old one: area, board type, finish level, texture, patches, hidden damage, the price change and both signatures.',
  },
  {
    slug: 'estimate-drywall',
    name: 'Estimate for drywall',
    summary: 'Wall and ceiling area by room, board type and thickness, sheet count, finish level, texture, corner bead, ceiling height and access, tear-out and cleanup, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-windows-doors',
    name: 'Change order for windows and doors',
    summary: 'For an extra window, a different door or rot found around the old frame: opening size, unit type, frame, glass, install type, flashing, hidden damage, the price change and both signatures.',
  },
  {
    slug: 'estimate-windows-doors',
    name: 'Estimate for windows and doors',
    summary: 'Openings and rough sizes, unit type, frame, glass, insert or full-frame install, trim and flashing, hardware and door swing, lead time, line items and total, with a line to sign.',
  },
  {
    slug: 'change-order-masonry',
    name: 'Change order for masonry',
    summary: 'For a taller wall, a different brick or stone, a new mortar color or a bad footing found: units, square feet, mortar, footing, the price change and both signatures.',
  },
  {
    slug: 'change-order-insulation',
    name: 'Change order for insulation',
    summary: 'For more area, a higher R-value, extra air sealing or old insulation that has to come out: square feet, material, R-value, removal, the price change and both signatures.',
  },
  {
    slug: 'change-order-gutters',
    name: 'Change order for gutters',
    summary: 'For more linear feet, bigger gutters, extra downspouts or guards, or rotted fascia found: size, material, downspouts, fascia, the price change and both signatures.',
  },
];
