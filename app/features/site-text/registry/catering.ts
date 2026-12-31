import { defineTexts } from "../types";

const PARAGRAPHS_HINT = "Leave an empty line between paragraphs.";

export const cateringTexts = defineTexts("catering", {
  "meta.title": { label: "Browser tab title", default: "Catering & events" },
  "meta.description": {
    label: "Search and share description",
    default:
      "moku pona hosts evenings in Zurich that bring your group together: a storytelling workshop, a shared dinner and a story with every course.",
    kind: "paragraph",
  },

  eyebrow: {
    label: "Small heading above the title",
    default: "catering & events",
  },
  title: {
    label: "Page title",
    default: "we bring people together around a table",
  },
  intro: {
    label: "Intro",
    default:
      "what you book with us is the experience. your guests arrive as colleagues, neighbours or strangers. over a few hours they share plates, hear the stories behind them and get into conversations that keep going after dessert.",
    kind: "paragraph",
  },
  "contact.button": {
    label: "Contact button",
    default: "tell us about your event",
    hint: "Shown at the top and the bottom. Opens the contact form.",
  },

  "experience.eyebrow": {
    label: "“The experience” small heading",
    default: "the experience",
  },
  "experience.headline": {
    label: "“The experience” headline",
    default: "kulupu is what we're really here for",
  },
  "experience.body": {
    label: "“The experience” text",
    default:
      "kulupu is toki pona for a group, a community, people who belong together. the food matters a lot to us, but it's there to get people talking. every part of the evening is planned around that: long tables, plates you have to pass, and a topic everyone has something to say about.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },
  "experience.community.title": {
    label: "Experience card 1: name",
    default: "community",
  },
  "experience.community.body": {
    label: "Experience card 1: text",
    default:
      "people sit down next to someone they don't know yet. sharing a plate is the easiest first conversation there is.",
    kind: "paragraph",
  },
  "experience.stories.title": {
    label: "Experience card 2: name",
    default: "stories",
  },
  "experience.stories.body": {
    label: "Experience card 2: text",
    default:
      "we tell the ones behind the food, and your guests bring their own. that gets a room past job titles pretty quickly.",
    kind: "paragraph",
  },
  "experience.food.title": {
    label: "Experience card 3: name",
    default: "food",
  },
  "experience.food.body": {
    label: "Experience card 3: text",
    default:
      "a menu written for your topic and the season, cooked by us and put in the middle of the table.",
    kind: "paragraph",
  },

  "photos.heading": {
    label: "Heading above the photos",
    default: "from our dinners",
    hint: "Pick the photos under Admin → Catering.",
  },
  "photos.alt": {
    label: "Photos without a description (read out)",
    default: "guests at a moku pona dinner",
  },

  // the dinner section
  "story.eyebrow": {
    label: "“How the dinner works” small heading",
    default: "how the dinner works",
  },
  "story.headline": {
    label: "“How the dinner works” headline",
    default: "every course opens with a story",
  },
  "story.body": {
    label: "“How the dinner works” text",
    default:
      "we pick a topic with you: a place, a season, an ingredient, or something your group cares about. then we research it and build the menu around it, one chapter per course.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },
  "dinner.first.title": { label: "Dinner step 1: name", default: "you arrive" },
  "dinner.first.body": {
    label: "Dinner step 1: text",
    default:
      "a drink, a snack and a long table. we welcome everyone and tell them what the evening is about.",
    kind: "paragraph",
  },
  "dinner.second.title": {
    label: "Dinner step 2: name",
    default: "a story opens the course",
  },
  "dinner.second.body": {
    label: "Dinner step 2: text",
    default:
      "before each dish we talk for up to ten minutes. where it comes from, who cooked it first, why it travelled.",
    kind: "paragraph",
  },
  "dinner.third.title": {
    label: "Dinner step 3: name",
    default: "you share the plate",
  },
  "dinner.third.body": {
    label: "Dinner step 3: text",
    default:
      "big dishes land in the middle, people serve each other, and there's a question on the table to get you going.",
    kind: "paragraph",
  },
  "dinner.fourth.title": {
    label: "Dinner step 4: name",
    default: "the last question",
  },
  "dinner.fourth.body": {
    label: "Dinner step 4: text",
    default:
      "after the last course we ask one question to the whole room. what happens next is up to your guests.",
    kind: "paragraph",
  },

  "gallery.open": {
    label: "Under a symbol that opens photos",
    default: "see photos",
    hint: "The symbols under “ways to do it” open a gallery once you add photos to it under Admin → Catering.",
  },
  "gallery.eyebrow": {
    label: "Symbol gallery: small heading",
    default: "from our events",
  },
  "gallery.back": {
    label: "Symbol gallery: link back",
    default: "back to catering",
  },
  "gallery.metaTitle": {
    label: "Symbol gallery: browser tab title",
    default: "{title} | Catering & events",
    vars: { title: "the way to do it, e.g. tavolata" },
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
    default: "storytelling workshop + dinner",
  },
  "workshop.headline": {
    label: "“Workshop” headline",
    default: "make it an afternoon and an evening",
  },
  "workshop.body": {
    label: "“Workshop” text",
    default:
      "together with the storytelling group we work with, we turn the dinner into one long experience. in the afternoon your guests find their own stories. in the evening those stories come to the table.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },
  "workshop.first.label": {
    label: "Part 1: small heading",
    default: "part one, the afternoon",
  },
  "workshop.first.title": {
    label: "Part 1: name",
    default: "the storytelling workshop",
  },
  "workshop.first.body": {
    label: "Part 1: text",
    default:
      "about three hours, alone, in pairs and in small story circles. everyone takes something that happened to them and makes a short story out of it: one moment, what it smelled and sounded like, what was at stake, what changed.\n\nnobody has to perform. a story can be told live, written down without a name, or turned into a question for the tables.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },
  "workshop.second.label": {
    label: "Part 2: small heading",
    default: "part two, the evening",
  },
  "workshop.second.title": {
    label: "Part 2: name",
    default: "the storytelling dinner",
  },
  "workshop.second.body": {
    label: "Part 2: text",
    default:
      "five dishes, five chapters of the same topic. each chapter can bring a guest's story from the afternoon, an anonymous note read out loud, or a question to pass around with the plates.\n\npeople who skipped the workshop can still join. they'll hear about it over the first course.",
    kind: "paragraph",
    hint: PARAGRAPHS_HINT,
  },
  "workshop.note": {
    label: "“Workshop” closing text",
    default:
      "the workshop works best with 40 to 50 people. the dinner can be bigger, around 100. your guests go home knowing each other's stories, and with a good reason to write to each other the week after.",
    kind: "paragraph",
    optional: true,
  },

  "process.eyebrow": {
    label: "“Planning” small heading",
    default: "planning it together",
  },
  "process.headline": {
    label: "“Planning” headline",
    default: "how we get there with you",
  },
  "process.first.title": {
    label: "Planning step 1: name",
    default: "you tell us about it",
  },
  "process.first.body": {
    label: "Planning step 1: text",
    default:
      "send us the date, the place, how many people are coming and why you're getting them together. rough ideas are fine.",
    kind: "paragraph",
  },
  "process.second.title": {
    label: "Planning step 2: name",
    default: "we meet and find the topic",
  },
  "process.second.body": {
    label: "Planning step 2: text",
    default:
      "over a call or a coffee we talk about your group and what you'd like them to take home. that gives us the topic.",
    kind: "paragraph",
  },
  "process.third.title": {
    label: "Planning step 3: name",
    default: "you get a menu and a quote",
  },
  "process.third.body": {
    label: "Planning step 3: text",
    default:
      "we write a first menu, suggest how to run the evening and send you a price. then we change things until it fits.",
    kind: "paragraph",
  },
  "process.fourth.title": {
    label: "Planning step 4: name",
    default: "we sort out the details",
  },
  "process.fourth.body": {
    label: "Planning step 4: text",
    default:
      "allergies, tables, kitchen, timing, who says what and when. we have a look at the venue so nothing surprises us on the day.",
    kind: "paragraph",
  },
  "process.fifth.title": {
    label: "Planning step 5: name",
    default: "we host the evening",
  },
  "process.fifth.body": {
    label: "Planning step 5: text",
    default:
      "we cook, tell the stories and look after the room. you get to be a guest at your own event.",
    kind: "paragraph",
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
      "tell us a bit about it and we'll write back. or email us at {email}.",
    kind: "paragraph",
    vars: { email: "our contact address" },
  },

  "form.title": {
    label: "Contact form: heading",
    default: "tell us about your event",
  },
  "form.description": {
    label: "Contact form: text under the heading",
    default: "leave out whatever you don't know yet.",
    kind: "paragraph",
  },
  "form.name": { label: "Contact form: name field", default: "your name" },
  "form.nameRequired": {
    label: "Contact form: message when the name is missing",
    default: "please tell us your name",
  },
  "form.email": { label: "Contact form: email field", default: "your email" },
  "form.emailRequired": {
    label: "Contact form: message when the email is missing or wrong",
    default: "please enter an email address we can reply to",
  },
  "form.date": { label: "Contact form: date field", default: "when" },
  "form.datePlaceholder": {
    label: "Contact form: example in the date field",
    default: "a date, or “sometime in may”",
  },
  "form.guests": {
    label: "Contact form: guests field",
    default: "how many people",
  },
  "form.guestsPlaceholder": {
    label: "Contact form: example in the guests field",
    default: "around 40",
  },
  "form.place": { label: "Contact form: place field", default: "where" },
  "form.placePlaceholder": {
    label: "Contact form: example in the place field",
    default: "your venue, or “still looking”",
  },
  "form.message": {
    label: "Contact form: message field",
    default: "what are you planning?",
  },
  "form.messageHint": {
    label: "Contact form: hint above the message",
    default:
      "the occasion, allergies, whether you'd like the workshop, anything else.",
  },
  "form.messageRequired": {
    label: "Contact form: message when the text is missing",
    default: "please tell us a little about it",
  },
  "form.submit": { label: "Contact form: send button", default: "send it" },
  "form.sending": {
    label: "Contact form: button while sending",
    default: "sending…",
  },
  "form.failed": {
    label: "Contact form: message when sending fails",
    default: "that didn't go through. try again, or email us at {email}.",
    vars: { email: "our contact address" },
  },
  "form.sentTitle": {
    label: "Contact form: heading once it's sent",
    default: "thank you, we got it",
  },
  "form.sentBody": {
    label: "Contact form: text once it's sent",
    default: "we'll get back to you by email soon.",
    kind: "paragraph",
  },
  "form.close": {
    label: "Contact form: button that closes it",
    default: "close",
  },
});
