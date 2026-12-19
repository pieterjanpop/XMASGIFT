/* Edit this file to personalize the adventure. Keep answers playful, not private. */
window.ADVENTURE_CONFIG = {
  siteTitle: "A Little Elsewhere",
  name: "a special someone",
  intro: {
    greeting: "Hey, you.",
    lines: [
      "A tiny adventure has been put together for one very particular person.",
      "There are mysteries, questionable decisions, and at least one overly confident button."
    ],
    button: "I do enjoy a mystery"
  },
  colors: {
    background: "#17172b",
    accent: "#f6b6a9",
    highlight: "#f6d69b"
  },
  animations: {
    enabled: true,
    confetti: true
  },
  images: {
    opening: "",
    gift: ""
  },
  layerOrder: [
    "invitation",
    "password",
    "memories",
    "treasure",
    "imagePuzzle",
    "sudoku",
    "chess",
    "date",
    "reveal"
  ],
  layers: {
    invitation: {
      type: "invitation",
      eyebrow: "A sealed note, delivered by absolutely no one suspicious",
      title: "An odd little invitation",
      description: "Somewhere in this tiny corner of the internet, a surprise is waiting with your name on it. The catch? You'll have to earn your way there.",
      button: "Open the first envelope"
    },
    password: {
      type: "password",
      eyebrow: "Chapter one · identity verification-ish",
      title: "Prove it's really you",
      description: "A little riddle, just for you.",
      question: "I have three hearts, but none beat for you.\nEight arms to hold, but no hands to use.\nI hide in plain sight and vanish in ink.\nI'm cleverer than most people think.\n\nWhat am I?",
      answer: "Octopus",
      acceptedAnswers: ["an octopus"],
      hint: "Think IKIGAI",
      wrongAnswers: [
        "A wonderfully confident guess. The lock remains unconvinced.",
        "The Department of Us has filed this under: adorable, but not quite.",
        "Bold answer. Wrong, but bold. One more try?"
      ],
      success: "Of course you knew that!"
    },
    memories: {
      type: "quiz",
      eyebrow: "Chapter two · the very scientific us-ology quiz",
      title: "How well do you know us?",
      description: "Pick the answer that feels most like our kind of answer. The official research team is one (1) person and easily bribed.",
      success: "Look at you, knowing us like it's your hobby.",
      questions: [
        {
          question: "Our ideal kind of day together sounds most like…",
          answers: ["A grand, meticulously scheduled expedition + PJ", "A little adventure, then snacks", "Staying in and debating what to watch"],
          correct: 0
        },
        {
          question: "If one of us says “just one more episode,” this usually means…",
          answers: ["One episode. Obviously.", "We should probably make tea", "I'm going to bed and you can deal with it"],
          correct: 2
        },
        {
          question: "What is the year that I became taller than you are now?",
          answers: ["2007", "2009", "2011"],
          correct: 2
        },
        {
          question: "In set theory, which statement is equivalent to the Axiom of Choice?",
          answers: [
            "Every vector space has a basis.",
            "Every bounded sequence of real numbers converges.",
            "Every polynomial with real coefficients has a real root."
          ],
          correct: 0
        },
      ]
    },
    date: {
      type: "date",
      eyebrow: "Chapter five · one question, two buttons, suspicious odds",
      title: "Will you go on a date with me?",
      description: "Take your time. You are ofcourse allowed to say no.",
      yes: "YES, obviously",
      no: "No 🙄",
      yesMessage: "Correct! The committee has reached a unanimous decision (the committee is me)."
    },
    treasure: {
      type: "treasure",
      eyebrow: "Chapter three · a small matter of finding things",
      title: "The case of the missing stars",
      description: "Four tiny stars have wandered off around this note. Tap each one to bring the constellation back together.",
      success: "All accounted for. The stars say they were looking for you."
    },
    imagePuzzle: {
      type: "imagePuzzle",
      eyebrow: "A little interlude · a picture in pieces",
      title: "Piece by Piece ❤️",
      description: "Some things are better when all the pieces come together.",
      instructions: "Put the picture back together to unlock your next challenge.",
      image: "assets/images/puzzle.svg",
      rows: 4,
      columns: 4,
      showPreview: true,
      enableHints: true,
      success: "Some things just fit perfectly together. ❤️",
      nextChallenge: "Ready for another challenge?",
      continueButton: "Next Challenge 🧩"
    },
    sudoku: {
      type: "sudoku",
      eyebrow: "A little interlude · a warm-up",
      title: "Let's Test That Brain 🧩",
      description: "Before we get to the final challenge,\nlet's warm up those brain cells.",
      instructions: "Complete the Sudoku to unlock your next challenge.",
      startingGrid: [
        "500000002",
        "070195348",
        "000302060",
        "009760000",
        "020850091",
        "013024856",
        "000537084",
        "000019030",
        "340086009"
      ],
      solution: [
        "534678912",
        "672195348",
        "198342567",
        "859761423",
        "426853791",
        "713924856",
        "961537284",
        "287419635",
        "345286179"
      ],
      success: "Smart AND beautiful?\nThat's just unfair.",
      nextChallenge: "Ready for your next challenge?",
      continueButton: "Bring on the chess! ♟️"
    },
    "chess": {
      type: "chess",
      eyebrow: "Chapter four · a rather elegant little challenge",
      title: "A move for the treasure",
      description: "White to move and checkmate in two. The most powerful move might be the quietest one.",
      // Thomas Taverner, Dubuque Chess Journal, 1889. Moves use coordinate notation.
      // Source: https://en.wikipedia.org/wiki/Chess_problem#Examples
      position: "3brrb1/2N4B/8/2p4Q/2p2k2/5P2/4P1KR/2N2RB1 w - - 0 1",
      keyMove: "h2h1",
      keyNotation: "Rh1",
      hints: [
        "Sometimes the strongest move makes no threat at all. Let Black make the difficult choice.",
        "Look closely at the rook on h2.",
        "The first move is 1. Rh1."
      ],
      // Each Black defense is followed by a verified checkmating White move.
      defenses: [
        { move: "d8g5", notation: "Bg5", mate: "h5h2" },
        { move: "e8e3", notation: "Re3", mate: "g1h2" },
        { move: "e8e2", notation: "Rxe2+", mate: "c1e2" },
        { move: "g8h7", notation: "Bxh7", mate: "c7d5" },
        { move: "g8f7", notation: "Bf7", mate: "h5f5" },
        { move: "g8e6", notation: "Be6", mate: "e2e3" },
        { move: "g8d5", notation: "Bd5", mate: "c7d5" },
        { move: "f8f7", notation: "Rf7", mate: "c7d5" },
        { move: "f8f6", notation: "Rf6", mate: "h1h4" },
        { move: "f8f5", notation: "Rf5", mate: "h5f5" },
        { move: "e8e7", notation: "Re7", mate: "h1h4" },
        { move: "e8e6", notation: "Re6", mate: "c7d5" },
        { move: "e8e5", notation: "Re5", mate: "h5g4" },
        { move: "e8e4", notation: "Re4", mate: "f3e4" },
        { move: "d8e7", notation: "Be7", mate: "e2e3" },
        { move: "d8c7", notation: "Bxc7", mate: "h1h4" },
        { move: "d8f6", notation: "Bf6", mate: "h5f5" },
        { move: "d8h4", notation: "Bh4", mate: "h1h4" },
        { move: "c4c3", notation: "c3", mate: "c1d3" }
      ],
      success: "CHECKMATE",
      successMessage: "You've won. Again."
    },
    reveal: {
      type: "reveal",
      eyebrow: "At last · a gift, and absolutely no more puzzles",
      title: "Your surprise",
      message: [
        "After all those challenges, you've unlocked your little escape.",
        "A pause from everything else. Time to slow down, be spoiled, and enjoy being together."
      ],
      present: "A PRIVATE SPA DATE TOGETHER",
      signoff: "I can't wait to sweat and being touched by strangers. ❤️",
      location: "Depends on availability",
      date: "Depends on availability",
      time: "Depends on availability",
      details: "Depends on availability",
      giftButton: "Open your gift"
    }
  },
  storageKey: "a-little-elsewhere-progress-v1"
};
