Feature: The form pack
  A contractor can get every template in one ZIP, as PDF and Word, by leaving an email. Single PDFs stay free without one.

  Scenario Outline: Get the form pack for an email
    Given I open "<path>"
    When I ask for the form pack with "pro@example.com"
    Then the Tally form opens over the page with:
      | email  | pro@example.com |
      | source | formpack        |
      | page   | <path>          |
    When Tally says the form was sent
    Then the box says "You’re on the list."
    And I can download the form pack

    Examples:
      | path                       |
      | /templates/                |
      | /templates/estimate-tile/  |

  Scenario: The pack still downloads when Tally is blocked
    Given Tally is blocked
    And I open "/templates/change-order-decks/"
    When I ask for the form pack with "pro@example.com"
    Then I can download the form pack
