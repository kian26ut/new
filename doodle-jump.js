import Platform from "./platform.js"; // Normal platform
import Character from "./character.js"; // The player's character

let themes = []; // The three worlds: Space, Hell and Sky
let movingPlatformImage; // Moving platform image
let breakingPlatformImage; // Breaking platform image

let player; // Stores the player character
let platforms = []; // Stores all platforms
let score = 0; // Number of platforms landed on this round
let bestScore = 0; // Personal best

let gameState = "start"; // Current game state

// Button position and size
let buttonX = 105;
let buttonY = 360;
let buttonW = 150;
let buttonH = 50;

function preload() {
  // Loads all images before the game starts
  movingPlatformImage = loadImage("assets/doodlejump-platform-moving.png");
  breakingPlatformImage = loadImage("assets/doodlejump-platform-breaking.png");

  // Each world has a name, the score where it starts,
  // a background, a character and a normal platform image
  themes = [
    {
      name: "Space",
      startScore: 0,
      background: loadImage("assets/doodlejump-background-space.png"),
      character: loadImage("assets/doodlejump-character.png"),
      platform: loadImage("assets/doodlejump-platform.png"), // Purple
    },
    {
      name: "Hell",
      startScore: 20,
      background: loadImage("assets/doodlejump-background-hell.png"),
      character: loadImage("assets/doodlejump-character-fire.png"),
      platform: loadImage("assets/doodlejump-platform-hell.png"), // Orange
    },
    {
      name: "Sky",
      startScore: 40,
      background: loadImage("assets/doodlejump-background-sky.png"),
      character: loadImage("assets/doodlejump-character-angel.png"),
      platform: loadImage("assets/doodlejump-platform-sky.png"), // Dark blue
    },
  ];
}

function setup() {
  // Runs once when the game starts
  createCanvas(360, 776); // Creates the game canvas
  createPlatforms(); // Creates the platforms
}

// Finds the world that matches the current score
function getTheme() {
  let current = themes[0];

  for (let i = 0; i < themes.length; i++) {
    if (score >= themes[i].startScore) {
      current = themes[i];
    }
  }

  return current;
}

// Creates ONE platform. The type and image depend on which world we are in.
function createPlatform(x, y) {
  let theme = getTheme();

  if (theme.name === "Hell" && random() < 0.35) {
    return new BreakingPlatform(x, y, 70, 15, breakingPlatformImage);
  }

  if (theme.name === "Sky" && random() < 0.35) {
    return new MovingPlatform(x, y, 70, 15, movingPlatformImage);
  }

  return new Platform(x, y, 70, 15, theme.platform); // The world's own normal platform
}

// Creates the starting platforms
function createPlatforms() {
  platforms = []; // Clears old platforms

  for (let i = 0; i < 7; i++) {
    let x = random(20, 240); // Random horizontal position
    let y = 700 - i * 100; // Vertical position
    platforms.push(createPlatform(x, y)); // Adds a platform
  }
}

function draw() {
  // Runs continuously
  let theme = getTheme(); // The current world
  image(theme.background, 0, 0, width, height); // Draws the world's background

  if (gameState === "start") {
    drawStartScreen();
  } else if (gameState === "playing") {
    player.characterImage = theme.character; // Uses the world's character

    if (theme.name === "Space") {
      player.width = 36; // Alien width
      player.height = 43; // Alien height
    } else if (theme.name === "Hell") {
      player.width = 38; // Devil width
      player.height = 40; // Devil height
    } else if (theme.name === "Sky") {
      player.width = 52; // Angel width including wings
      player.height = 52; // Angel height including halo
    }

    let previousBottom = player.yPos + player.height; // Saves previous foot position

    player.move(); // Moves the character once per frame

    // SCROLLING: if the player goes above the middle,
    // keep the player there and move the platforms down instead
    if (player.yPos < height / 2) {
      let difference = height / 2 - player.yPos; // How far above the middle
      player.yPos = height / 2; // Keeps the player at the middle

      for (let i = 0; i < platforms.length; i++) {
        platforms[i].yPos += difference; // Moves every platform down
      }
    }

    // NEW PLATFORMS: remove platforms below the screen
    // and add a new one above the highest platform
    for (let i = platforms.length - 1; i >= 0; i--) {
      if (platforms[i].yPos > height) {
        platforms.splice(i, 1); // Removes the platform from the array

        let highest = platforms[platforms.length - 1]; // The last platform is the highest
        let x = random(20, 240);
        let y = highest.yPos - 100; // 100 pixels above the highest
        platforms.push(createPlatform(x, y)); // Adds a new platform of the right type
      }
    }

    for (let i = 0; i < platforms.length; i++) {
      // Checks all platforms
      let platform = platforms[i]; // Gets current platform

      platform.setTheme(theme); // Gives the platform the current world's look
      platform.update(); // Moves the platform (only moving platforms actually move)
      platform.draw(); // Draws the platform

      if (
        player.speedY > 0 && // Player is falling
        previousBottom <= platform.yPos && // Feet were above platform
        player.yPos + player.height >= platform.yPos && // Feet reach platform
        player.xPos + player.width > platform.xPos && // Checks left overlap
        player.xPos < platform.xPos + platform.width // Checks right overlap
      ) {
        // land() decides if we bounce (a broken platform says no)
        if (platform.land() === true) {
          player.yPos = platform.yPos - player.height; // Places player on platform
          player.speedY = -12; // Makes player jump again

          // SCORE: one point per platform, only the first time we land on it
          if (platform.counted === false) {
            score += 1;
            platform.counted = true;
          }
        }
      }
    }

    player.draw(); // Draws the character

    // Shows the score (top left) and the world name (top right)
    fill(255);
    textSize(20);
    textAlign(LEFT, TOP);
    text("Score: " + score, 15, 15);
    textAlign(RIGHT, TOP);
    text(theme.name, width - 15, 15);

    if (player.yPos > height) {
      // Checks if player falls below screen
      if (score > bestScore) {
        bestScore = score; // New personal best!
      }
      gameState = "gameOver"; // Ends the game
    }
  } else if (gameState === "gameOver") {
    drawGameOverScreen(); // Shows game over screen
  }
}

function drawStartScreen() {
  fill(255); // White text
  textAlign(CENTER, CENTER); // Centers text
  textSize(32); // Text size
  text("Doodle Jump", width / 2, 250); // Game title
  drawButton("Start"); // Start button
}

function drawGameOverScreen() {
  fill(255); // White text
  textAlign(CENTER, CENTER); // Centers text
  textSize(32); // Text size
  text("Game Over", width / 2, 250); // Game over message

  textSize(22); // Smaller text for the scores
  text("Score: " + score, width / 2, 300); // This round's score
  text("Best: " + bestScore, width / 2, 330); // Personal best

  drawButton("Play again"); // Restart button
}

function drawButton(label) {
  fill(255, 200, 0); // Yellow button
  rect(buttonX, buttonY, buttonW, buttonH, 10); // Button shape
  fill(0); // Black text
  textSize(20); // Text size
  textAlign(CENTER, CENTER); // Centers the button text
  text(label, buttonX + buttonW / 2, buttonY + buttonH / 2); // Button text
}

function mousePressed() {
  // Runs when mouse is clicked
  let onButton =
    mouseX > buttonX &&
    mouseX < buttonX + buttonW &&
    mouseY > buttonY &&
    mouseY < buttonY + buttonH; // Checks if button is clicked

  if (onButton && (gameState === "start" || gameState === "gameOver")) {
    score = 0; // Resets the score FIRST, so we start in the Space world
    createPlatforms(); // Creates new platforms

    player = new Character(130, 600, 45, 45, themes[0].character); // Creates character

    gameState = "playing"; // Starts the game
  }
}

// Connects p5.js functions to the game
window.preload = preload;
window.setup = setup;
window.draw = draw;
window.mousePressed = mousePressed;

// A platform that moves left and right (used in the Sky world)
class MovingPlatform extends Platform {
  constructor(x, y, width, height, img) {
    super(x, y, width, height, img); // Sets up everything a normal platform has
    this.speedX = 2; // Horizontal speed
  }

  // Keeps its own image no matter which world we are in
  setTheme(theme) {}

  // Moves the platform and turns it around at the canvas edges
  update() {
    this.xPos += this.speedX;

    if (this.xPos < 0 || this.xPos + this.width > width) {
      this.speedX *= -1; // Changes direction
    }
  }
}

// A platform that breaks after being jumped on once (used in the Hell world)
class BreakingPlatform extends Platform {
  constructor(x, y, width, height, img) {
    super(x, y, width, height, img); // Sets up everything a normal platform has
    this.broken = false; // Starts in one piece
    this.canBreak = true; // Only breaks while we are in Hell
  }

  // In Hell it keeps its breaking look.
  // In other worlds it turns into a normal platform.
  setTheme(theme) {
    if (theme.name !== "Hell") {
      this.img = theme.platform; // Looks like a normal platform
      this.canBreak = false; // And stops breaking
    }
  }

  // Only draws the platform if it isn't broken
  draw() {
    if (this.broken === false) {
      super.draw(); // Uses the normal platform's draw method
    }
  }

  // The first landing gives a bounce and breaks the platform (only in Hell).
  // After that, the player falls straight through.
  land() {
    if (this.broken === true) {
      return false;
    }
    if (this.canBreak === true) {
      this.broken = true;
    }
    return true;
  }
}
/*
//## Use of AI

//We used Claude and ChatGPT(AI assistants) throughout this project. A large part of the
code was written with help from AI, and we want to be open about how we worked.


### What we did ourselves
- Came up with the game concept and the three worlds: Space, Hell and Sky.
- Designed all graphics in Illustrator: backgrounds, characters and platforms.
- Decided which features the game should have, for example one point per
  platform, a personal best, different platform types per worldand a breaking animation.
- Tested the game and adjusted it, for example sizes, speeds and how many
  platforms you need for each world.
- Set up and managed the GitHub repository.

### How we used AI
- To understand how to structure a p5.js game with classes, game states and
  the draw loop.
- To write code for features we had planned, one step at a time.
- To find and fix errors, for example problems with images not loading and
  with files importing each other.

### How we made sure we understand the code
- We asked the AI to explain the code part by part, and asked follow-up
  questions about anything we didn't understand.
- We practised with quizzes on our own code: classes, constructors and `this`,
  parameters versus properties, loops, conditionals and logical operators.

  */
