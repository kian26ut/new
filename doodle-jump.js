// ========================================
// 1. IMPORTS
// ========================================

import Platform from "./platform.js";
import Character from "./character.js";

// ========================================
// 2. GLOBAL VARIABLES
// ========================================

// Themes and images
let themes = [];
let movingPlatformImage;
let breakingPlatformImage;

// Player and platforms
let player;
let platforms = [];

// Scores
let score = 0;
let bestScore = 0;

// Current game state
let gameState = "start";

// Button position and size
const buttonX = 105;
const buttonY = 360;
const buttonWidth = 150;
const buttonHeight = 50;

// ========================================
// 3. PLATFORM CLASSES
// ========================================

// A platform that moves left and right in the Sky world
class MovingPlatform extends Platform {
  constructor(x, y, width, height, platformImage) {
    super(x, y, width, height, platformImage);
    this.speedX = 2;
  }

  // Keeps its own image when the world changes
  setTheme(theme) {}

  // Moves the platform horizontally
  update() {
    this.xPos += this.speedX;

    // Changes direction at the canvas edges
    if (this.xPos < 0 || this.xPos + this.width > width) {
      this.speedX *= -1;
    }
  }
}

// A platform that breaks after being jumped on in the Hell world
class BreakingPlatform extends Platform {
  constructor(x, y, width, height, platformImage) {
    super(x, y, width, height, platformImage);
    this.broken = false;
    this.canBreak = true;
  }

  // Turns into a normal platform outside the Hell world
  setTheme(theme) {
    if (theme.name !== "Hell") {
      this.img = theme.platform;
      this.canBreak = false;
    }
  }

  // Only draws the platform if it is not broken
  draw() {
    if (this.broken === false) {
      super.draw();
    }
  }

  // Decides whether the player can bounce on the platform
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

// ========================================
// 4. P5.JS LIFECYCLE
// ========================================

// Loads all images before the game starts
function preload() {
  movingPlatformImage = loadImage("assets/doodlejump-platform-moving.png");

  breakingPlatformImage = loadImage("assets/doodlejump-platform-breaking.png");

  // Each theme contains its name, starting score and images
  themes = [
    {
      name: "Space",
      startScore: 0,
      background: loadImage("assets/doodlejump-background-space.png"),
      character: loadImage("assets/doodlejump-character.png"),
      platform: loadImage("assets/doodlejump-platform.png"),
    },
    {
      name: "Hell",
      startScore: 20,
      background: loadImage("assets/doodlejump-background-hell.png"),
      character: loadImage("assets/doodlejump-character-fire.png"),
      platform: loadImage("assets/doodlejump-platform-hell.png"),
    },
    {
      name: "Sky",
      startScore: 40,
      background: loadImage("assets/doodlejump-background-sky.png"),
      character: loadImage("assets/doodlejump-character-angel.png"),
      platform: loadImage("assets/doodlejump-platform-sky.png"),
    },
  ];
}

// Runs once when the game starts
function setup() {
  createCanvas(360, 776);
  createPlatforms();
}

// Runs continuously and controls the game loop
function draw() {
  const theme = getTheme();

  // Draws the current world's background
  image(theme.background, 0, 0, width, height);

  if (gameState === "start") {
    drawStartScreen();
  } else if (gameState === "playing") {
    // 1. Update the character's appearance
    updateCharacterAppearance(theme);

    // 2. Save the previous foot position and move the character
    const previousBottom = player.yPos + player.height;
    player.move();

    // 3. Scroll the game world
    scrollWorld();

    // 4. Replace platforms outside the screen
    generatePlatforms();

    // 5. Update platforms, check collisions and award points
    updatePlatforms(theme, previousBottom);

    // 6. Draw the character
    player.draw();

    // 7. Display the score and current world
    drawScore(theme);

    // 8. Check if the player has lost
    checkGameOver();
  } else if (gameState === "gameOver") {
    drawGameOverScreen();
  }
}

// ========================================
// 5. GAME LOGIC
// ========================================

// Finds the theme that matches the current score
function getTheme() {
  let currentTheme = themes[0];

  for (let i = 0; i < themes.length; i++) {
    if (score >= themes[i].startScore) {
      currentTheme = themes[i];
    }
  }

  return currentTheme;
}

// Creates one platform based on the current world
function createPlatform(x, y) {
  const theme = getTheme();

  // 35% chance of a breaking platform in Hell
  if (theme.name === "Hell" && random() < 0.35) {
    return new BreakingPlatform(x, y, 70, 15, breakingPlatformImage);
  }

  // 35% chance of a moving platform in Sky
  if (theme.name === "Sky" && random() < 0.35) {
    return new MovingPlatform(x, y, 70, 15, movingPlatformImage);
  }

  // Creates a normal platform
  return new Platform(x, y, 70, 15, theme.platform);
}

// Creates the starting platforms
function createPlatforms() {
  // Clears the old platforms
  platforms = [];

  for (let i = 0; i < 7; i++) {
    const x = random(20, 240);
    const y = 700 - i * 100;

    platforms.push(createPlatform(x, y));
  }
}

// Updates the character's image and size
function updateCharacterAppearance(theme) {
  player.characterImage = theme.character;

  if (theme.name === "Space") {
    player.width = 36;
    player.height = 43;
  } else if (theme.name === "Hell") {
    player.width = 38;
    player.height = 40;
  } else if (theme.name === "Sky") {
    player.width = 52;
    player.height = 52;
  }
}

// Scrolls the world when the character moves above the middle
function scrollWorld() {
  if (player.yPos < height / 2) {
    // Calculates how far the world should scroll
    const scrollDistance = height / 2 - player.yPos;

    // Keeps the character at the middle of the canvas
    player.yPos = height / 2;

    // Moves all platforms down
    for (let i = 0; i < platforms.length; i++) {
      platforms[i].yPos += scrollDistance;
    }
  }
}

// Removes old platforms and generates new ones
function generatePlatforms() {
  // Loops backwards to safely remove items from the array
  for (let i = platforms.length - 1; i >= 0; i--) {
    if (platforms[i].yPos > height) {
      // Removes the platform below the canvas
      platforms.splice(i, 1);

      // Finds the highest remaining platform
      const highestPlatform = platforms[platforms.length - 1];

      // Calculates the position of the new platform
      const x = random(20, 240);
      const y = highestPlatform.yPos - 100;

      // Adds the new platform to the array
      platforms.push(createPlatform(x, y));
    }
  }
}

// Updates platforms and checks player collisions
function updatePlatforms(theme, previousBottom) {
  for (let i = 0; i < platforms.length; i++) {
    const platform = platforms[i];

    // Updates the platform's appearance and movement
    platform.setTheme(theme);
    platform.update();
    platform.draw();

    // Checks whether the character lands on the platform
    if (
      player.speedY > 0 &&
      previousBottom <= platform.yPos &&
      player.yPos + player.height >= platform.yPos &&
      player.xPos + player.width > platform.xPos &&
      player.xPos < platform.xPos + platform.width
    ) {
      // Checks whether the platform allows the player to bounce
      if (platform.land() === true) {
        // Places the character on top of the platform
        player.yPos = platform.yPos - player.height;

        // Makes the character jump again
        player.speedY = -12;

        // Awards one point per platform
        if (platform.counted === false) {
          score += 1;
          platform.counted = true;
        }
      }
    }
  }
}

// Checks whether the player has fallen below the screen
function checkGameOver() {
  if (player.yPos > height) {
    // Updates the personal best
    if (score > bestScore) {
      bestScore = score;
    }

    // Changes the game state
    gameState = "gameOver";
  }
}

// ========================================
// 6. USER INTERFACE
// ========================================

// Displays the current score and world
function drawScore(theme) {
  fill(255);
  textSize(20);

  // Score in the top-left corner
  textAlign(LEFT, TOP);
  text("Score: " + score, 15, 15);

  // World name in the top-right corner
  textAlign(RIGHT, TOP);
  text(theme.name, width - 15, 15);
}

// Draws the start screen
function drawStartScreen() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(32);

  text("Doodle Jump", width / 2, 250);

  drawButton("Start");
}

// Draws the game over screen
function drawGameOverScreen() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(32);

  text("Game Over", width / 2, 250);

  textSize(22);
  text("Score: " + score, width / 2, 300);
  text("Best: " + bestScore, width / 2, 330);

  drawButton("Play again");
}

// Draws a button with the given label
function drawButton(label) {
  // Button background
  fill(255, 200, 0);
  rect(buttonX, buttonY, buttonWidth, buttonHeight, 10);

  // Button text
  fill(0);
  textSize(20);
  textAlign(CENTER, CENTER);

  text(label, buttonX + buttonWidth / 2, buttonY + buttonHeight / 2);
}

// ========================================
// 7. USER INPUT
// ========================================

// Runs when the player clicks the mouse
function mousePressed() {
  // Checks if the mouse is inside the button
  const onButton =
    mouseX > buttonX &&
    mouseX < buttonX + buttonWidth &&
    mouseY > buttonY &&
    mouseY < buttonY + buttonHeight;

  // Starts or restarts the game
  if (onButton && (gameState === "start" || gameState === "gameOver")) {
    // Resets the score to start in the Space world
    score = 0;

    // Creates new starting platforms
    createPlatforms();

    // Creates a new character
    player = new Character(130, 600, 45, 45, themes[0].character);

    // Starts the game
    gameState = "playing";
  }
}

// ========================================
// 8. P5.JS CONNECTIONS
// ========================================

// Connects the functions to p5.js
window.preload = preload;
window.setup = setup;
window.draw = draw;
window.mousePressed = mousePressed;

// ========================================
// 9. USE OF AI
// ========================================

/*

Use of AI

We used Claude and ChatGPT (AI assistants) throughout this
project. A large part of the code was written with help
from AI, and we want to be open about how we worked.

What we did ourselves:

- Came up with the game concept and the three worlds:
  Space, Hell and Sky.
- Designed all graphics in Illustrator: backgrounds,
  characters and platforms.
- Decided which features the game should have, for example
  one point per platform, a personal best, different platform
  types per world and a breaking animation.
- Tested the game and adjusted it, for example sizes,
  speeds and how many platforms you need for each world.
- Set up and managed the GitHub repository.

How we used AI:

- To understand how to structure a p5.js game with classes,
  game states and the draw loop.
- To write code for features we had planned, one step
  at a time.
- To find and fix errors, for example problems with images
  not loading and with files importing each other.
- To improve code readability, variable names and structure.
- To refactor the draw function into smaller helper
  functions while preserving the original game logic.

How we made sure we understand the code:

- We asked the AI to explain the code part by part,
  and asked follow-up questions about anything we
  didn't understand.
- We practised with quizzes on our own code: classes,
  constructors and this, parameters versus properties,
  loops, conditionals and logical operators.

*/
