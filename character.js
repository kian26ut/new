// The player's character
export default class Character {
  constructor(x, y, width, height, img) {
    this.xPos = x; // Horizontal position
    this.yPos = y; // Vertical position
    this.width = width; // Character width
    this.height = height; // Character height
    this.characterImage = img; // Character image (changes with the world)

    this.speedY = -12; // Starting jump speed
    this.gravity = 0.5; // Gravity pulls the character down
  }

  // Draws the character
  draw() {
    image(this.characterImage, this.xPos, this.yPos, this.width, this.height);
  }

  // Controls character movement
  move() {
    if (keyIsDown(LEFT_ARROW)) {
      this.xPos -= 3; // Moves left
    }

    if (keyIsDown(RIGHT_ARROW)) {
      this.xPos += 3; // Moves right
    }

    if (this.xPos > width) {
      // Checks if player exits right
      this.xPos = -this.width; // Reappears on the left
    }

    if (this.xPos + this.width < 0) {
      // Checks if player exits left
      this.xPos = width; // Reappears on the right
    }

    this.yPos += this.speedY; // Moves the character vertically
    this.speedY += this.gravity; // Applies gravity
  }
}
