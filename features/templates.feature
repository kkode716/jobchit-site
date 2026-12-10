Feature: Free templates
  A contractor can print a change-order or estimate template without an account or an email.

  Scenario: Search listings call the templates forms and keep the page headings
    Then the template search listings use forms and keep their headings

  Scenario: The templates page lists every template
    Given I open "/templates/"
    Then I see a link to each of these templates:
      | Change order for remodelers |
      | Change order for handymen   |
      | Estimate                    |
      | Change order for painters   |
      | Estimate for painters       |
      | Change order for flooring   |
      | Estimate for flooring       |
      | Change order for decks      |
      | Estimate for decks          |
      | Change order for bathrooms  |
      | Estimate for bathrooms      |
      | Change order for kitchens   |
      | Estimate for kitchens       |
      | Change order for roofing    |
      | Estimate for roofing        |
      | Change order for electricians |
      | Estimate for electricians     |
      | Change order for concrete     |
      | Estimate for concrete         |
      | Change order for HVAC         |
      | Estimate for HVAC             |
      | Change order for plumbers     |
      | Estimate for plumbers         |
      | Change order for fencing      |
      | Estimate for fencing          |
      | Change order for tile         |
      | Estimate for tile             |
      | Change order for siding       |
      | Estimate for siding           |
      | Change order for landscaping  |
      | Change order for drywall      |
      | Estimate for drywall          |
      | Change order for windows and doors |
      | Estimate for windows and doors |
      | Change order for masonry      |
      | Change order for insulation   |
      | Change order for gutters      |
      | Work order for electricians   |
      | Price list for plumbers       |

  Scenario Outline: Open and print <name> without signing in
    Given I open "<path>"
    Then I see the heading "<heading>"
    And the download asks for no sign-in or email
    And I see a "Print" button
    And I see a "Download PDF" link
    And the "Download PDF" link returns a PDF
    When I press "Print"
    Then the print dialog opens

    Examples:
      | name                              | path                                 | heading                      |
      | the remodeler template            | /templates/change-order-remodelers/  | Change order for remodelers  |
      | the handyman template             | /templates/change-order-handymen/    | Change order for handymen    |
      | the estimate template             | /templates/estimate/                 | Estimate                     |
      | the painter change order          | /templates/change-order-painters/    | Change order for painters    |
      | the painter estimate              | /templates/estimate-painters/        | Painting estimate form and work order (free template) |
      | the flooring change order         | /templates/change-order-flooring/    | Change order for flooring    |
      | the flooring estimate             | /templates/estimate-flooring/        | Estimate for flooring        |
      | the deck change order             | /templates/change-order-decks/       | Change order for decks       |
      | the deck estimate                 | /templates/estimate-decks/           | Estimate for decks           |
      | the bathroom change order         | /templates/change-order-bathrooms/   | Change order for bathrooms   |
      | the bathroom estimate             | /templates/estimate-bathrooms/       | Estimate for bathrooms       |
      | the kitchen change order          | /templates/change-order-kitchens/    | Change order for kitchens    |
      | the kitchen estimate              | /templates/estimate-kitchens/        | Estimate for kitchens        |
      | the roofing change order          | /templates/change-order-roofing/     | Change order for roofing     |
      | the roofing estimate              | /templates/estimate-roofing/         | Estimate for roofing         |
      | the electrician change order      | /templates/change-order-electricians/ | Electrician change order form (free template) |
      | the electrician estimate          | /templates/estimate-electricians/     | Electrician estimate form and work order (free template) |
      | the concrete change order         | /templates/change-order-concrete/     | Change order for concrete     |
      | the concrete estimate             | /templates/estimate-concrete/         | Estimate for concrete         |
      | the HVAC change order             | /templates/change-order-hvac/         | Change order for HVAC         |
      | the HVAC estimate                 | /templates/estimate-hvac/             | HVAC estimate template (free form) |
      | the plumbing change order         | /templates/change-order-plumbers/     | Change order for plumbers     |
      | the plumbing estimate             | /templates/estimate-plumbers/         | Plumbing estimate form (itemized price list template) |
      | the fencing change order          | /templates/change-order-fencing/      | Change order for fencing      |
      | the fencing estimate              | /templates/estimate-fencing/          | Estimate for fencing          |
      | the tile change order             | /templates/change-order-tile/         | Change order for tile         |
      | the tile estimate                 | /templates/estimate-tile/             | Estimate for tile             |
      | the siding change order           | /templates/change-order-siding/       | Change order for siding       |
      | the siding estimate               | /templates/estimate-siding/           | Estimate for siding           |
      | the landscaping change order      | /templates/change-order-landscaping/  | Change order for landscaping  |
      | the drywall change order          | /templates/change-order-drywall/      | Change order for drywall      |
      | the drywall estimate              | /templates/estimate-drywall/          | Estimate for drywall          |
      | the windows and doors change order | /templates/change-order-windows-doors/ | Change order for windows and doors |
      | the windows and doors estimate | /templates/estimate-windows-doors/ | Estimate for windows and doors |
      | the electrician work order     | /templates/work-order-electricians/ | Electrician work order template (free printable) |
      | the plumbing price list        | /templates/price-list-plumbers/     | Plumbing price list template (free printable) |
