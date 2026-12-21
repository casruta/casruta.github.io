const languages = { en: "In English", fr: "In French", pl: "In Polish" };

export default {
  authorNote: true,
  layout: "post.njk",
  tags: "note",
  date: "git Created",
  noteLanguage: "en",
  templateEngineOverride: "md",
  eleventyComputed: {
    noteLanguageLabel: ({ noteLanguage }) => {
      if (!Object.hasOwn(languages, noteLanguage)) {
        throw Error("Set noteLanguage to en, fr or pl");
      }
      return languages[noteLanguage];
    },
  },
};
