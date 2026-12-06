import { portrait } from "./projects";

/**
 * About Faisal. Written only from what is known: name, profession, place and
 * the work itself. No stats, clients or awards — add them here once real.
 */
export const about = {
  name: "Faisal",
  role: "Graphic Designer",
  location: "Srinagar, Kashmir, India",
  /** Short statement, set large on the homepage and the About page. */
  intro: "I’m Faisal, a graphic designer from Srinagar, Kashmir.",
  bio: [
    "I design social media posts, posters and print for brands across fashion and craft, healthcare, hospitality and property.",
    "Much of the work carries Kashmir with it: pashmina, carpets, handcraft and the valley itself.",
  ],
  portrait,
};

export type About = typeof about;
