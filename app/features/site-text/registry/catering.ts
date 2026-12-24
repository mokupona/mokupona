import { defineTexts } from "../types";

const PARAGRAPHS_HINT = "Leave an empty line between paragraphs.";

export const cateringTexts = defineTexts("catering", {
  "meta.title": { label: "Browser tab title", default: "Catering & events" },
  "meta.description": {
    label: "Search and share description",
    default:
      "moku pona cooks for your event in Zurich: shared tables, seasonal menus and a story with every course.",
    kind: "paragraph",
  },

  eyebrow: {
    label: "Small heading above the title",
    default: "catering & events",
  },
  title: {
    label: "Page title",
    default: "a dinner with a story, at your place",
  },
  intro: {
    label: "Intro",
    default:
      "planning a team dinner, a gathering for your association or a big birthday? we'll cook for it. you get the same thing we do at our own dinners: a menu built around a topic, big dishes to share, and the stories behind them.",
    kind: "paragraph",
  },
  "contact.button": {
    label: "Contact button",
    default: "tell us about your event",
    hint: "Shown at the top and the bottom. Opens an email to us.",
  },
  "contact.subject": {
    label: "Subject of the email the contact button opens",
    default: "Catering for our event",
  },

  "photos.heading": {
    label: "Heading above the photos",
    default: "from our dinners",
    hint: "The photos are the first ones in the gallery of the latest dinner. Order them under Admin → Events.",
  },

  "story.eyebrow": {
    label: "“Storytelling” small heading",
    default: "storytelling",
  },
  "story.headline": {
    label: "“Storytelling” headline",
    default: "every course opens with a story",
  },
  "story.body": {
    label: "“Storytelling” text",
    default:
      "we start with a topic: a place, a season, an ingredient, or something your group cares about. then we research it and build the menu around it, one chapter per course.\n\non the night, each dish gets a short story of about ten minutes before it reaches the table. where it comes from, who cooked it first, why it travelled. then everyone shares the plate and the conversation takes over.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },

  "formats.heading": {
    label: "Heading above the formats",
    default: "ways to do it",
  },
  "formats.apero.title": { label: "Format 1: name", default: "apéro" },
  "formats.apero.body": {
    label: "Format 1: text",
    default:
      "finger food for a standing crowd. good for openings, launches and the hour before something else.",
    kind: "paragraph",
  },
  "formats.tavolata.title": { label: "Format 2: name", default: "tavolata" },
  "formats.tavolata.body": {
    label: "Format 2: text",
    default:
      "long tables and big sharing dishes, three to six courses. it's what we do at our own dinners and what we like best.",
    kind: "paragraph",
  },
  "formats.served.title": { label: "Format 3: name", default: "table service" },
  "formats.served.body": {
    label: "Format 3: text",
    default:
      "two or three plated courses, brought to each guest. a little more formal, same stories.",
    kind: "paragraph",
  },

  "menu.eyebrow": {
    label: "“Example menu” small heading",
    default: "example menu",
  },
  "menu.headline": {
    label: "“Example menu” headline",
    default: "harvest, in five courses",
  },
  "menu.body": {
    label: "“Example menu” text",
    default:
      "just to give you an idea. we write a new menu for every event, around your topic, the season and what your guests can eat.",
    kind: "paragraph",
  },
  "menu.first.course": {
    label: "Course 1: toki pona name",
    default: "moku nanpa wan",
    hint: "“First dish” in toki pona.",
  },
  "menu.first.dish": {
    label: "Course 1: dish",
    default: "roasted squash, black beans and corn tostada",
  },
  "menu.first.story": {
    label: "Course 1: story",
    default:
      "the milpa: why corn, beans and squash have been planted together in mesoamerica for thousands of years",
  },
  "menu.second.course": {
    label: "Course 2: toki pona name",
    default: "moku nanpa tu",
  },
  "menu.second.dish": {
    label: "Course 2: dish",
    default: "warm flatbread, whipped chickpeas, pickled turnip",
  },
  "menu.second.story": {
    label: "Course 2: story",
    default:
      "the fertile crescent, where people first farmed wheat and chickpeas",
  },
  "menu.third.course": {
    label: "Course 3: toki pona name",
    default: "moku nanpa tu wan",
  },
  "menu.third.dish": {
    label: "Course 3: dish",
    default: "taro dumplings with chilli oil",
  },
  "menu.third.story": {
    label: "Course 3: story",
    default: "the harvest moon, and the family dinner that goes with it",
  },
  "menu.fourth.course": {
    label: "Course 4: toki pona name",
    default: "moku nanpa tu tu",
  },
  "menu.fourth.dish": {
    label: "Course 4: dish",
    default: "peppery rice and lentil pongal, coconut chutney",
  },
  "menu.fourth.story": {
    label: "Course 4: story",
    default: "the tamil harvest festival where the pot is meant to boil over",
  },
  "menu.fifth.course": {
    label: "Course 5: toki pona name",
    default: "moku nanpa luka",
  },
  "menu.fifth.dish": {
    label: "Course 5: dish",
    default: "chestnut cream, baked apple, toasted hazelnuts",
  },
  "menu.fifth.story": {
    label: "Course 5: story",
    default: "back home to a swiss autumn, and the tree that fed whole valleys",
  },

  "workshop.eyebrow": {
    label: "“Workshop” small heading",
    default: "storytelling workshop",
  },
  "workshop.headline": {
    label: "“Workshop” headline",
    default: "add a workshop before dinner",
  },
  "workshop.body": {
    label: "“Workshop” text",
    default:
      "want your guests to tell stories too? we can pair the dinner with a storytelling workshop, run by storytellers we work with. your group works on its own stories first, then sits down to eat together.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },

  "pricing.eyebrow": { label: "“Prices” small heading", default: "prices" },
  "pricing.headline": {
    label: "“Prices” headline",
    default: "what it costs, roughly",
  },
  "pricing.body": {
    label: "“Prices” text",
    default:
      "these are ballpark prices per person for a five-course tavolata with 100 guests. smaller groups cost more per person, because the kitchen and the prep stay much the same. tell us your numbers and we'll send you a proper quote.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },
  "pricing.shared.title": {
    label: "Price 1: name",
    default: "guests help serve",
  },
  "pricing.shared.price": { label: "Price 1: price", default: "around CHF 90" },
  "pricing.shared.body": {
    label: "Price 1: text",
    default:
      "someone from each table picks up the sharing dishes. it's more fun than it sounds.",
    kind: "paragraph",
  },
  "pricing.table.title": { label: "Price 2: name", default: "table service" },
  "pricing.table.price": { label: "Price 2: price", default: "around CHF 100" },
  "pricing.table.body": {
    label: "Price 2: text",
    default: "we bring the sharing dishes to every table.",
    kind: "paragraph",
  },
  "pricing.full.title": { label: "Price 3: name", default: "full service" },
  "pricing.full.price": { label: "Price 3: price", default: "around CHF 110" },
  "pricing.full.body": {
    label: "Price 3: text",
    default: "more chefs and wait staff, so nobody has to get up.",
    kind: "paragraph",
  },
  "pricing.note": {
    label: "Small print under the prices",
    default:
      "includes ingredients, drinks, chefs, serving staff and transport. the venue and its cleaning aren't included.",
    kind: "paragraph",
    optional: true,
  },

  "contact.eyebrow": {
    label: "“Get in touch” small heading",
    default: "get in touch",
  },
  "contact.headline": {
    label: "“Get in touch” headline",
    default: "got something coming up?",
  },
  "contact.body": {
    label: "“Get in touch” text",
    default:
      "tell us the date, the place, how many people are coming and any allergies you know about. or email us at {email}.",
    kind: "paragraph",
    vars: { email: "our contact address" },
  },
});
