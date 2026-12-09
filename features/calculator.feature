Feature: Markup and margin calculator
  A contractor works out a price from cost, prices a change order, and can join the waitlist right after.

  Scenario: The worked example from the page
    Given I open "/tools/markup-calculator/"
    When I enter a cost of "1000" with a "Markup" of "25"
    Then the price result shows "$1,250.00" and a margin of "20%"

  Scenario: Pricing for a target margin
    Given I open "/tools/markup-calculator/"
    When I enter a cost of "1000" with a "Margin" of "25"
    Then the price result shows "$1,333.33" and a margin of "25%"

  Scenario: Change-order price and new contract total
    Given I open "/tools/markup-calculator/"
    Then the change-order result shows "$1,265.00" and a new total of "$21,265.00"

  Scenario: Join the waitlist after a result, with UTM tags
    Given I open "/tools/markup-calculator/?utm_source=reddit&utm_medium=social&utm_campaign=calc"
    When I join the waitlist with "pro@example.com" under the calculator
    Then the Tally form opens over the page with:
      | email        | pro@example.com            |
      | source       | markup-calculator          |
      | page         | /tools/markup-calculator/  |
      | utm_source   | reddit                     |
      | utm_medium   | social                     |
      | utm_campaign | calc                       |
    When Tally says the form was sent
    Then the box says "You’re on the list. Thanks."
