Feature: Join the waitlist
  A contractor who wants Jobchit can reach the waitlist from the hero and from the pricing page.

  Scenario: From the header on the home page
    Given I open "/"
    When I choose "Join the waitlist" in the header
    Then I am at the waitlist section

  Scenario: From the plan card on the pricing page
    Given I open "/pricing/"
    When I choose "Join the waitlist" on the plan card
    Then I am at the waitlist section

  Scenario: The form loads in the waitlist section
    Given I open "/"
    When I choose "Join the waitlist" in the header
    Then the waitlist form loads from Tally

  Scenario Outline: Template pages carry the waitlist form itself, not just a link
    Given I open "<path>"
    When I choose "Join the waitlist" at the end of the template
    Then the waitlist form loads from Tally on this page

    Examples:
      | path                              |
      | /templates/change-order-fencing/  |
      | /templates/change-order-masonry/  |
      | /templates/estimate/              |

  Scenario: Downloading a template points to the waitlist
    Given I open "/templates/change-order-gutters/"
    When I download the PDF
    Then I see where to join the waitlist after the download

  Scenario: Tally doesn't load
    Given Tally is blocked
    And I open "/"
    When I choose "Join the waitlist" in the header
    Then I can open the form on Tally

  Scenario: JavaScript is off
    Given JavaScript is off
    And I open "/"
    Then I can open the form on Tally

  Scenario Outline: Every kind of page points to the waitlist, at the top and at the end
    Given I am on a phone
    And I open "<path>"
    Then the page has one h1
    And the header has a waitlist link
    And the page ends with a waitlist link

    Examples:
      | path                                |
      | /                                   |
      | /pricing/                           |
      | /templates/                         |
      | /templates/change-order-roofing/    |
      | /templates/estimate-tile/           |
      | /state-rules/california/            |
      | /state-rules/virginia/              |
      | /state-rules/new-york/              |
      | /privacy/                           |
      | /404.html                           |

  Scenario Outline: The waitlist box sits next to the free download, which stays free
    Given I open "<path>"
    Then the waitlist box sits right under the download buttons
    And the download asks for no sign-in or email

    Examples:
      | path                                |
      | /templates/change-order-remodelers/ |
      | /templates/estimate/                |
      | /templates/estimate-siding/         |

  Scenario: Join with just an email, right under the download buttons
    Given I open "/templates/change-order-roofing/?utm_source=reddit&utm_medium=social&utm_campaign=roofing"
    When I join the waitlist with "pro@example.com" under the download buttons
    Then the Tally form opens over the page with:
      | email        | pro@example.com                  |
      | source       | change-order-roofing             |
      | page         | /templates/change-order-roofing/ |
      | trade        | roofing                          |
      | utm_source   | reddit                           |
      | utm_medium   | social                           |
      | utm_campaign | roofing                          |
    When Tally says the form was sent
    Then the box says "You’re on the list. Thanks."

  Scenario: UTM tags from the landing page follow the visit to the waitlist
    Given I open "/?utm_source=bing&utm_campaign=launch"
    And I open "/templates/estimate/"
    When I join the waitlist with "pro@example.com" under the download buttons
    Then the Tally form opens over the page with:
      | source       | estimate |
      | utm_source   | bing     |
      | utm_campaign | launch   |

  Scenario: Join with just an email on the home page
    Given I open "/"
    When I join the waitlist with "pro@example.com" in the waitlist section
    Then the Tally form opens over the page with:
      | email  | pro@example.com |
      | source | home            |
      | page   | /               |

  Scenario: The waitlist box works without JavaScript
    Given JavaScript is off
    And I open "/templates/change-order-fencing/"
    Then without JavaScript the box opens the Tally form itself

  Scenario: Clicks on a template page are counted in GoatCounter
    Given GoatCounter is counting
    And I open "/templates/change-order-gutters/"
    When I click into the waitlist email
    And I download the PDF
    Then GoatCounter counted these events:
      | waitlist-view  |
      | waitlist-focus |
      | pdf-download   |

  Scenario: The optional template button is counted separately from a submitted form
    Given GoatCounter is counting
    And I open "/templates/change-order-roofing/"
    When I join the waitlist with "pro@example.com" under the download buttons
    And I close the Tally form without sending it
    Then GoatCounter counted these events:
      | template-cta-click |
      | waitlist-submit    |
      | waitlist-closed    |

  Scenario: The phone header shows the calculator link
    Given I am on a phone
    And I open "/"
    Then the header shows the "Calculator" link inside the screen
    And the header shows the "Templates" link inside the screen
    And the header links keep a gap between them on a 320px screen
    And the header links keep a gap between them on a 360px screen
    And every header link is one line and easy to tap on a 561px screen
    And every header link is one line and easy to tap on a 641px screen
    And every header link is one line and easy to tap on a 1280px screen

  Scenario: The header names the current page only when the link leads to it
    When I open "/state-rules/california/"
    Then the "State rules" header link is marked "page"
    When I open "/state-rules/new-york/"
    Then the "State rules" header link is marked "true"
    When I open "/templates/change-order-gutters/"
    Then the "Templates" header link is marked "true"

  Scenario: The home page shows the email box and the founding offer on the first phone screen
    Given I am on a phone
    And I open "/"
    Then the hero email box is on the first screen
    And the founding-member line is on the first screen

  Scenario: Product Hunt visitors join from the hero with their tags
    Given I open "/?utm_source=producthunt&utm_medium=referral&utm_campaign=launch"
    When I join the waitlist with "pro@example.com" in the hero
    Then the Tally form opens over the page with:
      | email        | pro@example.com |
      | source       | home-hero       |
      | page         | /               |
      | utm_source   | producthunt     |
      | utm_medium   | referral        |
      | utm_campaign | launch          |
    When Tally says the form was sent
    Then the box says "You’re on the list. Thanks."

  Scenario: The hero box is counted in GoatCounter
    Given GoatCounter is counting
    And I open "/?utm_source=producthunt&utm_medium=referral&utm_campaign=launch"
    When I click into the hero email
    Then GoatCounter counted these events:
      | waitlist-view  |
      | waitlist-focus |

  Scenario: The hero box works without JavaScript
    Given JavaScript is off
    And I open "/"
    Then without JavaScript the hero box opens the Tally form itself

  Scenario: Closing the Tally form unsent says you are not on the list yet and can reopen it
    Given I open "/templates/change-order-roofing/"
    When I join the waitlist with "pro@example.com" under the download buttons
    And I close the Tally form without sending it
    Then the box says I am not on the list yet
    When I choose to finish joining
    Then the Tally form opens over the page with:
      | email  | pro@example.com      |
      | source | change-order-roofing |
    When Tally says the form was sent
    Then the box says "You’re on the list. Thanks."
    And the box no longer says I am not on the list yet

  Scenario: Closing the form unsent is counted in GoatCounter
    Given GoatCounter is counting
    And I open "/"
    When I join the waitlist with "pro@example.com" in the hero
    And I close the Tally form without sending it
    And I choose to finish joining
    Then GoatCounter counted these events:
      | waitlist-submit |
      | waitlist-closed |
      | waitlist-reopen |

  Scenario Outline: State rules pages carry the waitlist box after the summary
    Given I open "<path>?utm_source=coldemail&utm_medium=email&utm_campaign=state"
    When I join the waitlist with "pro@example.com" on the state page
    Then the Tally form opens over the page with:
      | email        | pro@example.com |
      | source       | <source>        |
      | page         | <path>          |
      | utm_source   | coldemail       |
      | utm_medium   | email           |
      | utm_campaign | state           |
    When Tally says the form was sent
    Then the box says "You’re on the list. Thanks."

    Examples:
      | path                      | source               |
      | /state-rules/california/  | state-california     |
      | /state-rules/new-york/    | state-new-york       |
      | /state-rules/virginia/    | state-virginia       |
