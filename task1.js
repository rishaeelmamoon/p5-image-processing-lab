// task1.js
// Task 1 - portrait carousel and background removal.

class StreamingCarousel {
  constructor(images, backgroundImage) {
    this.sourceImages = images;

    this.backgroundImage = backgroundImage;

    this.processedImages = [];

    this.screenLoaded = false;

    this.imagesLoaded = false;

    this.animating = false;

    this.animationStart = 0;

    // 0 = RGB
    // 1 = HSB
    this.thresholds = [
      [0, 217, 205, 215, 45],
      [1, 0, 11, 91],
      [1, 0, 28, 80, "border"],

      [1, 0, 9, 88],
      [0, 255, 255, 255, 22],
      [1, 0, 10, 91],
      [0, 255, 255, 255, 20],
      [1, 0, 14, 84],
    ];
  }

  reset() {
    this.processedImages = [];

    this.screenLoaded = false;

    this.imagesLoaded = false;

    this.animating = false;

    this.animationStart = 0;
  }

  handleKey(pressed) {
    if (pressed === "c") {
      this.screenLoaded = true;

      this.imagesLoaded = false;

      this.animating = false;
    } else if (pressed === "l" && this.screenLoaded) {
      this.processAllImages();

      this.imagesLoaded = true;

      this.animating = false;
    } else if (pressed === "s" && this.imagesLoaded) {
      this.animating = true;

      this.animationStart = frameCount;
    }
  }

  display() {
    if (!this.screenLoaded) {
      this.drawWelcome();
    } else if (!this.imagesLoaded) {
      this.drawEmptyCarousel();
    } else if (!this.animating) {
      this.drawCarousel();
    } else {
      this.drawAnimation();
    }
  }

  drawWelcome() {
    background(7, 10, 20);

    this.drawTaskHeader("TASK 1", "Streaming Carousel");

    fill(255);

    textSize(42);

    textStyle(BOLD);

    text("Press C to load the carousel", 90, 320);

    textStyle(NORMAL);

    fill(169, 181, 206);

    textSize(19);

    text("Required order: C  →  L  →  S", 90, 365);
  }

  drawEmptyCarousel() {
    this.drawBackdrop();

    this.drawTaskHeader("TASK 1", "Carousel screen loaded");

    fill(255);

    textSize(18);

    text("Press L to process and load all 8 portraits", 70, 135);

    for (var i = 0; i < 8; i++) {
      var cardX = 30 + i * 133;

      fill(12, 17, 31, 225);

      stroke(72, 91, 126);

      strokeWeight(1);

      rect(cardX, 205, 115, 340, 14);

      noFill();

      stroke(120, 136, 166);

      strokeWeight(2);

      rect(cardX + 5, 220, 105, 300, 8);

      noStroke();

      fill(120, 136, 166);

      textSize(13);

      textAlign(CENTER, CENTER);

      text("EMPTY", cardX + 57, 370);
    }

    textAlign(LEFT, BASELINE);
  }

  processAllImages() {
    this.processedImages = [];

    for (var i = 0; i < this.sourceImages.length; i++) {
      this.processedImages.push(
        this.removeBackground(this.sourceImages[i], this.thresholds[i]),
      );
    }
  }

  removeBackground(source, settings) {
    var self = this;

    var mode = settings[4] === "border" ? "border-transparent" : "transparent";

    return applyThresholdRoutine(
      source,

      function (r, g, b) {
        if (settings[0] === 0) {
          var colourDistance = dist(
            r,
            g,
            b,
            settings[1],
            settings[2],
            settings[3],
          );

          return colourDistance <= settings[4];
        }

        var hsb = self.rgbToHsb(r, g, b);

        return (
          hsb[0] >= settings[1] &&
          hsb[1] <= settings[2] &&
          hsb[2] >= settings[3]
        );
      },

      mode,
    );
  }

  drawCarousel() {
    this.drawBackdrop();

    this.drawTaskHeader("TASK 1", "8 processed foregrounds");

    fill(255);

    textSize(18);

    text("Press S to start the animation", 70, 135);

    for (var i = 0; i < this.processedImages.length; i++) {
      var cardX = 30 + i * 133;

      var img = this.processedImages[i];

      var fit = min(
        105 / img.width,

        300 / img.height,
      );

      fill(12, 17, 31, 225);

      stroke(72, 91, 126);

      strokeWeight(1);

      rect(cardX, 205, 115, 340, 14);

      noStroke();

      imageMode(CENTER);

      image(img, cardX + 57, 370, img.width * fit, img.height * fit);

      imageMode(CORNER);
    }
  }

  drawAnimation() {
    this.drawBackdrop();

    var duration = 160;

    var elapsed = frameCount - this.animationStart;

    var imageIndex = floor(elapsed / duration) % this.processedImages.length;

    var progress = (elapsed % duration) / duration;

    var img = this.processedImages[imageIndex];

    var zoomIn = imageIndex % 2 === 0;

    var alphaValue;

    if (progress < 0.2) {
      alphaValue = map(progress, 0, 0.2, 0, 255);
    } else if (progress < 0.72) {
      alphaValue = 255;
    } else {
      alphaValue = map(progress, 0.72, 1, 255, 0);
    }

    var zoomProgress;

    if (progress < 0.2) {
      zoomProgress = 0;
    } else if (progress < 0.72) {
      zoomProgress = map(progress, 0.2, 0.72, 0, 1);
    } else {
      zoomProgress = 1;
    }

    var zoom;

    if (zoomIn) {
      zoom = lerp(0.86, 1.12, zoomProgress);
    } else {
      zoom = lerp(1.12, 0.86, zoomProgress);
    }

    var baseFit = min(
      390 / img.width,

      520 / img.height,
    );

    var targetW = max(1, round(img.width * baseFit * zoom));

    var targetH = max(1, round(img.height * baseFit * zoom));

    // Fade and zoom are created through pixel manipulation.
    var animatedFrame = this.makePixelAnimationFrame(
      img,
      targetW,
      targetH,
      alphaValue,
    );

    // Person moves LEFT → RIGHT.
    var personX = lerp(-180, width + 180, progress);

    var personY = 410;

    var personTop = personY - animatedFrame.height / 2;

    imageMode(CENTER);

    image(animatedFrame, personX, personY);

    imageMode(CORNER);

    //Text moves RIGHT → LEFT, which is the opposite direction to the person as required.
    var textX = lerp(width + 260, -260, progress);

    fill(255, alphaValue);

    textAlign(CENTER);

    textStyle(BOLD);

    textSize(24 * zoom);

    text("Actor " + (imageIndex + 1), textX, personTop - 38);

    fill(94, 234, 212, alphaValue);

    textStyle(NORMAL);

    textSize(16 * zoom);

    text(
      "Background removal: " +
        (this.thresholds[imageIndex][0] === 0 ? "RGB" : "HSB"),
      textX,
      personTop - 12,
    );

    textAlign(LEFT, BASELINE);

    fill(255);

    textSize(14);

    text("Press 1 to restart Task 1  •  Press 2 for Task 2", 24, 30);
  }

  makePixelAnimationFrame(source, targetW, targetH, alphaValue) {
    source.loadPixels();

    var output = createImage(targetW, targetH);

    output.loadPixels();

    for (var y = 0; y < targetH; y++) {
      var sourceY = min(
        source.height - 1,

        floor((y * source.height) / targetH),
      );

      for (var x = 0; x < targetW; x++) {
        var sourceX = min(
          source.width - 1,

          floor((x * source.width) / targetW),
        );

        var sourceIndex = (sourceX + sourceY * source.width) * 4;

        var outIndex = (x + y * targetW) * 4;

        output.pixels[outIndex] = source.pixels[sourceIndex];

        output.pixels[outIndex + 1] = source.pixels[sourceIndex + 1];

        output.pixels[outIndex + 2] = source.pixels[sourceIndex + 2];

        output.pixels[outIndex + 3] =
          source.pixels[sourceIndex + 3] * (alphaValue / 255);
      }
    }

    output.updatePixels();

    return output;
  }

  drawBackdrop() {
    background(7, 12, 27);

    if (!this.backgroundImage) {
      return;
    }

    var offset = (frameCount * 2) % width;

    image(this.backgroundImage, offset - width, 0);

    image(this.backgroundImage, offset, 0);
  }

  drawTaskHeader(label, title) {
    fill(94, 234, 212);

    textSize(16);

    textStyle(BOLD);

    text(label, 70, 65);

    fill(255);

    textSize(34);

    text(title, 70, 108);

    textStyle(NORMAL);
  }

  rgbToHsb(r, g, b) {
    var redValue = r / 255;

    var greenValue = g / 255;

    var blueValue = b / 255;

    var high = max(redValue, greenValue, blueValue);

    var low = min(redValue, greenValue, blueValue);

    var difference = high - low;

    var hueValue = 0;

    if (difference !== 0) {
      if (high === redValue) {
        hueValue = 60 * (((greenValue - blueValue) / difference) % 6);
      } else if (high === greenValue) {
        hueValue = 60 * ((blueValue - redValue) / difference + 2);
      } else {
        hueValue = 60 * ((redValue - greenValue) / difference + 4);
      }
    }

    if (hueValue < 0) {
      hueValue += 360;
    }

    var saturationValue = high === 0 ? 0 : (difference / high) * 100;

    var brightnessValue = high * 100;

    return [hueValue, saturationValue, brightnessValue];
  }
}
