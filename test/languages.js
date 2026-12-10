const humanizeDuration = require("..");
const { before, describe, it } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const parseCsv = require("csv-parse").parse;
const { promisify } = require("node:util");

const readdir = promisify(fs.readdir);

const week = 7 * 24 * 60 * 60 * 1000;

/**
 * @param {string} language
 * @returns {import("../humanize-duration.js").Options}
 */
const options = (language) => ({
  language,
  delimiter: "+",
  units: ["y", "mo", "w", "d", "h", "m", "s", "ms"],
});

describe("localized humanization", function () {
  /** @type {Map<string, Array<[number, string]>>} */
  const languages = new Map();

  before(async function () {
    const definitionsPath = path.resolve(__dirname, "definitions");
    const definitionFileNames = (await readdir(definitionsPath)).filter(
      (f) => path.extname(f) === ".tsv"
    );

    /**
     * @param {string} filePath
     * @returns {Promise<Array<[number, string]>>}
     */
    const readPairs = async (filePath) => {
      /** @type {Array<[number, string]>} */
      const result = [];

      const parser = fs
        .createReadStream(filePath)
        .pipe(parseCsv({ delimiter: "\t" }));
      for await (const [msString, expectedResult] of parser) {
        result.push([parseFloat(msString), expectedResult]);
      }

      return result;
    };

    await Promise.all(
      definitionFileNames.map(async (fileName) => {
        const language = path.basename(fileName, ".tsv");
        const filePath = path.join(definitionsPath, fileName);
        languages.set(language, await readPairs(filePath));
      })
    );

    assert(languages.has("en"), "Definition smoke test failed");
    assert(languages.has("es"), "Definition smoke test failed");
  });

  it("humanizes all languages correctly with the top-level function", function () {
    for (const [language, pairs] of languages) {
      for (const [ms, expectedResult] of pairs) {
        assert.strictEqual(
          humanizeDuration(ms, options(language)),
          expectedResult,
          `${language} localization error for ${ms} milliseconds`
        );
      }
    }
  });

  it("humanizes all languages correctly with a humanizer", function () {
    for (const [language, pairs] of languages) {
      const h = humanizeDuration.humanizer(options(language));
      for (const [ms, expectedResult] of pairs) {
        assert.strictEqual(
          h(ms),
          expectedResult,
          `${language} localization error ${ms} milliseconds`
        );
      }
    }
  });

  it("uses the right plural form for 5 or more weeks in Croatian", function () {
    // Weeks turn into months after 4 weeks with the default units, so these
    // counts aren't covered by the definitions file.
    const pairs = /** @type {const} */ ([
      [5, "5 tjedana"],
      [6, "6 tjedana"],
      [10, "10 tjedana"],
      [11, "11 tjedana"],
      [12, "12 tjedana"],
      [14, "14 tjedana"],
      [20, "20 tjedana"],
      [21, "21 tjedan"],
      [22, "22 tjedna"],
      [25, "25 tjedana"],
      [111, "111 tjedana"],
      [112, "112 tjedana"],
    ]);

    for (const [count, expectedResult] of pairs) {
      assert.strictEqual(
        humanizeDuration(count * week, { language: "hr", units: ["w"] }),
        expectedResult
      );
    }
  });

  it("uses the right plural form for 5 or more weeks in Slovenian", function () {
    // Weeks turn into months after 4 weeks with the default units, so these
    // counts aren't covered by the definitions file.
    const pairs = /** @type {const} */ ([
      [5, "5 tednov"],
      [11, "11 tednov"],
      [12, "12 tednov"],
      [13, "13 tednov"],
      [21, "21 tednov"],
      [22, "22 tednov"],
      [23, "23 tednov"],
      [101, "101 teden"],
      [102, "102 tedna"],
      [103, "103 tedne"],
      [111, "111 tednov"],
    ]);

    for (const [count, expectedResult] of pairs) {
      assert.strictEqual(
        humanizeDuration(count * week, { language: "sl", units: ["w"] }),
        expectedResult
      );
    }
  });

  it("uses the right plural form for 5 or more weeks in Serbian", function () {
    // Weeks turn into months after 4 weeks with the default units, so these
    // counts aren't covered by the definitions file.
    const pairs = /** @type {const} */ ([
      ["sr", 5, "5 недеља"],
      ["sr", 11, "11 недеља"],
      ["sr", 20, "20 недеља"],
      ["sr", 21, "21 недеља"],
      ["sr", 22, "22 недеље"],
      ["sr", 25, "25 недеља"],
      ["sr_Latn", 5, "5 nedelja"],
      ["sr_Latn", 11, "11 nedelja"],
      ["sr_Latn", 20, "20 nedelja"],
      ["sr_Latn", 21, "21 nedelja"],
      ["sr_Latn", 22, "22 nedelje"],
      ["sr_Latn", 25, "25 nedelja"],
    ]);

    for (const [language, count, expectedResult] of pairs) {
      assert.strictEqual(
        humanizeDuration(count * week, { language, units: ["w"] }),
        expectedResult
      );
    }
  });
});
