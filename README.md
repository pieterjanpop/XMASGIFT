# A Little Elsewhere

A romantic, nine-chapter mini adventure built with plain HTML, CSS, and JavaScript. It needs no server-side code or paid services and can be hosted on GitHub Pages.

## Preview locally

Open `index.html` in a browser. For a local web server, run `python -m http.server 8000` from this folder, then visit `http://localhost:8000`.

## Customize the adventure

Edit [`config.js`](./config.js). The configuration is kept separate from the rendering and game logic:

- Change `name`, `siteTitle`, `intro`, and `colors` near the top.
- Update puzzle wording, accepted password, hints, incorrect-answer messages, quiz answers, and success copy inside `layers`.
- The quiz answer is the zero-based `correct` index for each question.
- Set gift copy and the `location`, `date`, `time`, and `details` placeholders in `layers.reveal`. No booking details are invented.
- Optionally add image URLs to `images.opening` or `images.gift`. Keep images locally in the repository for reliable offline hosting; use a relative path such as `./images/gift.jpg`.
- Set `animations.enabled` or `animations.confetti` to `false` to disable those effects.

The sample relationship answers are deliberately placeholders. Replace them with details that feel right to you.

## Change answers and puzzles

The Layer 2 riddle answer is `layers.password.answer`, with optional alternatives in `layers.password.acceptedAnswers`. Answers are compared without regard to letter case and ignore leading/trailing whitespace. Edit its question and hint alongside it; `\n` separates riddle lines. Each quiz question has its own prompt, answer options, and correct option index.

The chess puzzle is `layers["chess"]`. Its FEN position, key, hints, and every defense and mating reply are editable there. It uses Thomas Taverner's first-prize composition from the *Dubuque Chess Journal* (1889), [documented here](https://en.wikipedia.org/wiki/Chess_problem#Examples). The key is quiet, unique, and puts Black in zugzwang. All 19 defenses and their mating replies were independently verified with python-chess. The board supports ordinary moves, including pawn double moves and captures; castling, en passant, and promotions are not supported. If changing the position, use one without those moves and verify its solution independently. Invalid or incomplete defense tables are reported in the puzzle.

The medium Sudoku is `layers.sudoku`. Edit its `startingGrid` and `solution` as nine strings of nine digits (`0` marks an empty starting cell). The browser checks that the solution is valid, matches every given, and is the puzzle's unique solution before showing the board. The verified sample requires hidden singles and naked pairs as well as naked singles; its three hints progress from a region to a cell to the deduced digit.

The picture puzzle is `layers.imagePuzzle`. Put a JPG, PNG, or WebP photograph in `assets/images`, change its `image` path (for example, `assets/images/our-photo.jpg`), and refresh. The entire image is preserved at its original aspect ratio. Set both `rows` and `columns` to `3`, `4`, or `5` for 9, 16, or 25 pieces. `showPreview` and `enableHints` control the corresponding buttons. Select two pieces to swap them; the three hint stages show the picture, an out-of-place piece, and its destination.

## Add, remove, or reorder chapters

`layerOrder` controls which configured layer is played and in what order. To remove a chapter, remove its key from that array. To reorder, move its key. To add a chapter, add a matching layer object in `layers` and add a renderer for its `type` in `app.js`; the renderer should call `advance()` after its challenge is complete. Built-in renderers support `invitation`, `password`, `quiz`, `date`, `treasure`, `sequence`, `imagePuzzle`, `sudoku`, `chess`, and `reveal`.

The number of chapters is derived from `layerOrder`, so the progress indicator updates with it automatically.

## Progress and restart

The current chapter and completed chapters are stored in this browser's `localStorage` under `storageKey` in `config.js`. If the chapter order changes, saved progress resumes at the first chapter not yet completed in the new order, preserving later completed chapters. The picture puzzle's arrangement and completion are saved separately; changing its image path or grid size starts a fresh picture puzzle without erasing other chapters. Replacing a file at the same path does not reset the puzzle: use a new filename to start over. Sudoku entries, notes, undo history, and completion are stored separately under a versioned key derived from `storageKey`; puzzle edits start a fresh Sudoku board. Use the circular restart button and confirm to clear the saved progress and begin again. As with any client-side puzzle, answers are visible to someone inspecting the files; the puzzles are for playful progression, not security.

## Publish with GitHub Pages

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the branch containing these files and the `/ (root)` folder, then save.
4. Open the published URL shown on the Pages settings screen. The relative asset links work both at a user-site root and a project-site URL.

To update the gift later, edit `config.js`, commit and push the changes, and wait for GitHub Pages to redeploy. Keep personal information and booking details out of the config until you are comfortable with the site being publicly accessible.
