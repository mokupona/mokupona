import { defineTexts } from "../types";

export const galleryTexts = defineTexts("gallery", {
  "meta.title": { label: "Browser tab title", default: "Gallery" },
  eyebrow: {
    label: "Small heading above the title",
    default: "from the table",
  },
  title: { label: "Page title", default: "gallery" },
  intro: {
    label: "Intro",
    default:
      "plates, hands, half-finished glasses — everything we managed to photograph before it was eaten.",
    kind: "paragraph",
  },
  empty: {
    label: "No photos yet",
    default:
      "no photographs yet. the first ones appear once an event has been eaten and someone remembers to bring a camera.",
    kind: "paragraph",
  },

  "album.back": {
    label: "Back link on an event's album",
    default: "gallery",
  },
  "album.metaTitle": {
    label: "Browser tab title of an event's album",
    default: "{title} — gallery",
    vars: { title: "the event's title" },
  },
  "event.heading": {
    label: "Photos on a past event's page",
    default: "from that evening",
  },
  "wall.emptyLabel": {
    label: "Empty photo wall: small heading",
    default: "no photos yet",
    hint: "Where a photo wall has nothing to show yet.",
  },
  "wall.emptyBody": {
    label: "Empty photo wall: text",
    default:
      "nothing on the wall yet. the next event will hang the first ones.",
  },
  "lightbox.title": {
    label: "Photo viewer (read out)",
    default: "gallery",
    hint: "Screen readers announce it when a photo opens full size.",
  },
  "lightbox.fullSize": {
    label: "Photo viewer: link to the full-size photo",
    default: "full size",
    hint: "Only in a guest album, under each photo, to save it.",
  },

  "private.metaTitle": {
    label: "Guest album: browser tab title",
    default: "{title} — photos",
    vars: { title: "the event's title" },
    hint: "The password-protected album sent to the guests of a dinner.",
  },
  "private.eyebrow": {
    label: "Guest album: small heading",
    default: "for the guests ·",
  },
  "private.intro": {
    label: "Guest album: intro",
    default:
      "the photos from the evening, just for the people who were at the table. tap a photo to see it large and save it. please keep the link and the password to yourselves.",
    kind: "paragraph",
  },
  "private.lockedTitle": {
    label: "Guest album, locked: heading",
    default: "this album is private",
  },
  "private.lockedBody": {
    label: "Guest album, locked: text",
    default: "enter the password from the message we sent you.",
    kind: "paragraph",
  },
  "private.password": {
    label: "Guest album, locked: password field",
    default: "password",
  },
  "private.submit": {
    label: "Guest album, locked: button",
    default: "open the album",
  },
  "private.passwordRequired": {
    label: "Guest album, locked: no password typed",
    default: "enter the password",
  },
  "private.wrongPassword": {
    label: "Guest album, locked: wrong password",
    default:
      "that's not the password. check the message we sent you and try again.",
  },
  "private.tooManyAttempts": {
    label: "Guest album, locked: too many tries",
    default: "too many tries. wait a few minutes and try again.",
  },
  "private.notReadyTitle": {
    label: "Guest album, not open yet: heading",
    default: "not quite ready",
    hint: "While the admins are still putting the photos together.",
  },
  "private.notReadyBody": {
    label: "Guest album, not open yet: text",
    default:
      "we're still sorting the photos from this evening. we'll let you know when they're up.",
    kind: "paragraph",
  },
  "private.empty": {
    label: "Guest album: no photos yet",
    default: "no photos in this album yet.",
  },
  "private.staffPreview": {
    label: "Guest album: note for staff",
    default:
      "you're seeing this album because you're logged in as staff. guests need the password, and only get in once the album is open.",
    hint: "Only shown to moderators and admins.",
  },
});
