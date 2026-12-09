Feature: Join the waitlist
  A contractor who wants Jobchit can reach the waitlist from the hero and from the pricing page.

  Scenario: From the hero on the home page
    Given I open "/"
    When I choose "Join the waitlist" in the hero
    Then I am at the waitlist section

  Scenario: From the plan card on the pricing page
    Given I open "/pricing/"
    When I choose "Join the waitlist" on the plan card
    Then I am at the waitlist section

  Scenario: The form loads in the waitlist section
    Given I open "/"
    When I choose "Join the waitlist" in the hero
    Then the waitlist form loads from Tally

  Scenario Outline: Template pages carry the waitlist form itself, not just a link
    Given I open "<path>"
    When I choose "Join the waitlist" under the download buttons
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
    When I choose "Join the waitlist" in the hero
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
      | /privacy/                           |
      | /404.html                           |

  Scenario Outline: The waitlist link sits next to the free download, which stays free
    Given I open "<path>"
    Then the waitlist link sits right under the download buttons
    And the page asks for no sign-in or email

    Examples:
      | path                                |
      | /templates/change-order-remodelers/ |
      | /templates/estimate/                |
      | /templates/estimate-siding/         |
