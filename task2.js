// Task 2 - panorama motion guide.
// All processing is done with p5 images and their pixel arrays.

class PanoramaGuide {
  constructor(pairs) {
    this.pairs = pairs;
    this.screenLoaded = false;
    this.pairIndex = -1;
    this.stage = 0;
    this.grayImages = [];
    this.edgeImages = [];
    this.thresholdImages = [];
    this.centroids = [];
    this.dx = 0;
    this.dy = 0;
    this.direction = "NOT CALCULATED";
    this.liveThresholdEnabled = false;
    this.centroidEnabled = false;
    this.lastThresholdValue = -1;
  }

  reset() {
    this.screenLoaded = false;
    this.pairIndex = -1;
    this.stage = 0;
    this.grayImages = [];
    this.edgeImages = [];
    this.thresholdImages = [];
    this.centroids = [];
    this.dx = 0;
    this.dy = 0;
    this.direction = "NOT CALCULATED";
    this.liveThresholdEnabled = false;
    this.centroidEnabled = false;
    this.lastThresholdValue = -1;

    if (thresholdSlider) thresholdSlider.value(100);
    if (panoramaExtension) panoramaExtension.reset();
  }

  handleKey(pressed) {
    if (pressed === "p") {
      this.reset();
      this.screenLoaded = true;
      return;
    }

    if (!this.screenLoaded) return;

    if (pressed === "i") {
      this.loadNextPair();
    } else if (pressed === "g" && this.pairIndex >= 0) {
      this.makeGrayscale();
    } else if (pressed === "e" && this.stage >= 1) {
      this.makeEdges();
    } else if (pressed === "t" && this.stage >= 2) {
      this.liveThresholdEnabled = true;
      this.lastThresholdValue = thresholdSlider.value();
      this.applyThreshold(thresholdSlider.value());
    } else if (pressed === "n" && this.stage >= 3) {
      this.centroidEnabled = true;
      this.findCentroids();
    } else if (pressed === "d" && this.stage >= 4) {
      this.stage = 5;
      if (panoramaExtension) panoramaExtension.update(this);
    }
  }

  loadNextPair() {
    this.pairIndex = (this.pairIndex + 1) % this.pairs.length;
    this.stage = 0;
    this.grayImages = [];
    this.edgeImages = [];
    this.thresholdImages = [];
    this.centroids = [];
    this.dx = 0;
    this.dy = 0;
    this.direction = "NOT CALCULATED";
    this.liveThresholdEnabled = false;
    this.centroidEnabled = false;
    this.lastThresholdValue = -1;
    if (panoramaExtension) panoramaExtension.reset();
  }

  makeGrayscale() {
    this.grayImages = [
      this.toGrayscale(this.pairs[this.pairIndex][0]),
      this.toGrayscale(this.pairs[this.pairIndex][1]),
    ];

    this.stage = 1;
    this.liveThresholdEnabled = false;
    this.centroidEnabled = false;
    if (panoramaExtension) panoramaExtension.reset();
  }

  toGrayscale(source) {
    source.loadPixels();
    var output = createImage(source.width, source.height);
    output.loadPixels();

    for (var i = 0; i < source.pixels.length; i += 4) {
      var value =
        0.299 * source.pixels[i] +
        0.587 * source.pixels[i + 1] +
        0.114 * source.pixels[i + 2];

      output.pixels[i] = value;
      output.pixels[i + 1] = value;
      output.pixels[i + 2] = value;
      output.pixels[i + 3] = 255;
    }

    output.updatePixels();
    return output;
  }

  makeEdges() {
    this.edgeImages = [
      this.sobelEdge(this.grayImages[0]),
      this.sobelEdge(this.grayImages[1]),
    ];

    this.stage = 2;
    this.thresholdImages = [];
    this.centroids = [];
    this.dx = 0;
    this.dy = 0;
    this.direction = "NOT CALCULATED";
    this.liveThresholdEnabled = false;
    this.centroidEnabled = false;
    this.lastThresholdValue = -1;
    if (panoramaExtension) panoramaExtension.reset();
  }

  sobelEdge(source) {
    source.loadPixels();
    var output = createImage(source.width, source.height);
    output.loadPixels();

    var kernelX = [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1],
    ];

    var kernelY = [
      [-1, -2, -1],
      [0, 0, 0],
      [1, 2, 1],
    ];

    for (var y = 1; y < source.height - 1; y++) {
      for (var x = 1; x < source.width - 1; x++) {
        var gx = 0;
        var gy = 0;

        for (var ky = -1; ky <= 1; ky++) {
          for (var kx = -1; kx <= 1; kx++) {
            var index = (x + kx + (y + ky) * source.width) * 4;
            var value = source.pixels[index];
            gx += value * kernelX[ky + 1][kx + 1];
            gy += value * kernelY[ky + 1][kx + 1];
          }
        }

        var magnitude = constrain(sqrt(gx * gx + gy * gy), 0, 255);
        var outIndex = (x + y * source.width) * 4;
        output.pixels[outIndex] = magnitude;
        output.pixels[outIndex + 1] = magnitude;
        output.pixels[outIndex + 2] = magnitude;
        output.pixels[outIndex + 3] = 255;
      }
    }

    output.updatePixels();
    return output;
  }

  applyThreshold(value) {
    this.thresholdImages = [
      this.thresholdEdge(this.edgeImages[0], value),
      this.thresholdEdge(this.edgeImages[1], value),
    ];

    this.stage = 3;
    this.centroids = [];
    this.dx = 0;
    this.dy = 0;
    this.direction = "NOT CALCULATED";
    this.centroidEnabled = false;
    if (panoramaExtension) panoramaExtension.reset();
  }

  updateLiveThreshold(value) {
    if (!this.liveThresholdEnabled || this.edgeImages.length < 2) return;
    if (value === this.lastThresholdValue) return;

    this.lastThresholdValue = value;
    this.thresholdImages = [
      this.thresholdEdge(this.edgeImages[0], value),
      this.thresholdEdge(this.edgeImages[1], value),
    ];

    if (!this.centroidEnabled) {
      this.stage = 3;
      this.centroids = [];
      this.dx = 0;
      this.dy = 0;
      this.direction = "NOT CALCULATED";
      if (panoramaExtension) panoramaExtension.reset();
      return;
    }

    this.calculateMotionFromThresholds();
    this.stage = 4;
    if (panoramaExtension) panoramaExtension.update(this);
  }

  thresholdEdge(source, value) {
    return applyThresholdRoutine(
      source,
      function (r) {
        return r >= value;
      },
      "binary",
    );
  }

  findCentroids() {
    this.calculateMotionFromThresholds();
    this.stage = 4;
    if (panoramaExtension) panoramaExtension.update(this);
  }

  calculateMotionFromThresholds() {
    this.centroids = [
      this.centroidOf(this.thresholdImages[0]),
      this.centroidOf(this.thresholdImages[1]),
    ];

    if (this.centroids[0].count > 0 && this.centroids[1].count > 0) {
      this.dx = this.centroids[1].x - this.centroids[0].x;
      this.dy = this.centroids[1].y - this.centroids[0].y;
      this.direction = this.classifyDirection(this.dx, this.dy);
    } else {
      this.dx = 0;
      this.dy = 0;
      this.direction = "NO STRONG EDGES";
    }
  }

  centroidOf(source) {
    source.loadPixels();
    var sumX = 0;
    var sumY = 0;
    var count = 0;

    for (var y = 0; y < source.height; y++) {
      for (var x = 0; x < source.width; x++) {
        var index = (x + y * source.width) * 4;
        if (source.pixels[index] === 255) {
          sumX += x;
          sumY += y;
          count++;
        }
      }
    }

    return {
      x: count > 0 ? sumX / count : 0,
      y: count > 0 ? sumY / count : 0,
      count: count,
    };
  }

  classifyDirection(dx, dy) {
    var tolerance = 8;
    var horizontal = "";
    var vertical = "";

    if (abs(dx) >= tolerance) horizontal = dx > 0 ? "RIGHT" : "LEFT";
    if (abs(dy) >= tolerance) vertical = dy > 0 ? "DOWN" : "UP";

    if (vertical !== "" && horizontal !== "")
      return vertical + "-" + horizontal;
    if (horizontal !== "") return horizontal;
    if (vertical !== "") return vertical;
    return "NO SIGNIFICANT MOTION";
  }

  display() {
    background(9, 13, 23);

    if (!this.screenLoaded) {
      this.drawStartScreen();
      return;
    }

    if (this.pairIndex < 0) {
      this.drawPanoramaScreen();
      return;
    }

    this.drawHeader();
    this.drawFrames();
    this.drawStatusBar();

    if (this.stage === 5) {
      this.drawDirectionOverlay();
      if (panoramaExtension) panoramaExtension.display(this);
    }
  }

  drawStartScreen() {
    fill(255, 176, 74);
    textSize(16);
    textStyle(BOLD);
    text("TASK 2", 80, 85);

    fill(255);
    textSize(44);
    text("Panorama Motion Guide", 80, 145);

    textStyle(NORMAL);
    fill(174, 185, 208);
    textSize(22);
    text("Press P to load the panorama screen", 80, 220);
  }

  drawPanoramaScreen() {
    background(9, 13, 23);
    this.drawHeaderText("Pipeline: I → G → E → T → slider → N → D");

    fill(255);
    textSize(34);
    textStyle(BOLD);
    text("Panorama Screen", 28, 115);
    textStyle(NORMAL);

    fill(170, 183, 207);
    textSize(16);
    text("Press I to load the first image pair", 28, 145);

    this.drawEmptyFrame(28, 180, "FRAME A");
    this.drawEmptyFrame(566, 180, "FRAME B");

    fill(255, 176, 74);
    textSize(15);
    text("Press I to load image pair 1", 28, 640);
  }

  drawEmptyFrame(x, y, label) {
    fill(16, 22, 38);
    stroke(63, 78, 107);
    strokeWeight(2);
    rect(x, y, 506, 414, 12);

    noStroke();
    fill(255);
    textSize(14);
    textStyle(BOLD);
    textAlign(LEFT, BASELINE);
    text(label, x + 16, y + 28);
    textStyle(NORMAL);

    noFill();
    stroke(90, 104, 132);
    strokeWeight(2);
    rect(x + 3, y + 58, 500, 350);

    noStroke();
    fill(120, 136, 166);
    textAlign(CENTER, CENTER);
    textSize(20);
    text("EMPTY", x + 253, y + 233);
    textAlign(LEFT, BASELINE);
  }

  drawHeader() {
    this.drawHeaderText("Pipeline: I → G → E → T → slider → N → D");
  }

  drawHeaderText(subtitle) {
    fill(255, 176, 74);
    textSize(15);
    textStyle(BOLD);
    text("TASK 2  •  PANORAMA MOTION GUIDE", 28, 35);

    textStyle(NORMAL);
    fill(168, 180, 204);
    textSize(13);
    text(subtitle, 28, 61);
  }

  drawFrames() {
    var displayImages = this.currentDisplayImages();

    this.drawFramePanel(displayImages[0], 28, 105, "FRAME A");
    this.drawFramePanel(displayImages[1], 566, 105, "FRAME B");

    if (this.centroidEnabled && this.centroids.length === 2) {
      this.drawCentroid(this.centroids[0], 28, 105, displayImages[0]);
      this.drawCentroid(this.centroids[1], 566, 105, displayImages[1]);
    }
  }

  currentDisplayImages() {
    if (this.stage >= 3) return this.thresholdImages;
    if (this.stage === 2) return this.edgeImages;
    if (this.stage === 1) return this.grayImages;
    return this.pairs[this.pairIndex];
  }

  drawFramePanel(img, x, y, label) {
    fill(16, 22, 38);
    stroke(63, 78, 107);
    strokeWeight(2);
    rect(x, y, 506, 414, 12);

    noStroke();
    fill(255);
    textSize(14);
    textStyle(BOLD);
    text(label, x + 16, y + 27);
    textStyle(NORMAL);

    var frameX = x + 3;
    var frameY = y + 58;
    var frameW = 500;
    var frameH = 350;

    fill(255);
    rect(frameX, frameY, frameW, frameH);

    image(img, frameX, frameY, frameW, frameH);
  }

  drawCentroid(point, panelX, panelY, img) {
    if (point.count <= 0) return;

    var x = panelX + 3 + point.x * (500 / img.width);
    var y = panelY + 58 + point.y * (350 / img.height);

    noFill();
    stroke(255, 65, 94);
    strokeWeight(4);
    ellipse(x, y, 30, 30);
    line(x - 21, y, x + 21, y);
    line(x, y - 21, x, y + 21);
    noStroke();
  }

  drawStatusBar() {
    fill(15, 21, 37);
    rect(28, 538, 1044, 130, 14);

    fill(255);
    textSize(16);
    text("Pair " + (this.pairIndex + 1) + " of 8", 48, 570);

    fill(170, 183, 207);
    textSize(14);
    text(this.stageInstruction(), 48, 600);
    text("Edge threshold: " + thresholdSlider.value(), 48, 632);

    if (this.liveThresholdEnabled) {
      fill(94, 234, 212);
      text("LIVE THRESHOLD", 250, 632);
    }

    if (this.centroidEnabled) {
      fill(94, 234, 212);
      text("LIVE CENTROIDS", 390, 632);

      fill(255, 176, 74);
      text(
        "dx: " +
          nf(this.dx, 1, 1) +
          "   dy: " +
          nf(this.dy, 1, 1) +
          "   " +
          this.direction,
        560,
        632,
      );
    }
  }

  stageInstruction() {
    if (this.stage === 0) return "Press G to convert both frames to grayscale";
    if (this.stage === 1) return "Press E to apply the Sobel edge filter";
    if (this.stage === 2) return "Press T to apply thresholding";
    if (this.stage === 3)
      return "Move the slider if needed, then press N to calculate centroids";
    if (this.stage === 4)
      return "Centroids move live with the slider. Press D for the direction result";
    return "Direction and alignment preview shown. Press I for next pair or P to restart";
  }

  drawDirectionOverlay() {
    fill(5, 8, 15, 230);
    rect(22, 130, 245, 395, 22);

    fill(94, 234, 212);
    textAlign(CENTER, CENTER);
    textSize(110);
    text(this.arrowFor(this.direction), 145, 270);

    fill(255);
    textSize(26);
    textStyle(BOLD);
    text(this.direction, 145, 365);

    textStyle(NORMAL);
    textSize(13);
    fill(187, 198, 220);
    text("Centroid B - Centroid A", 145, 405);
    textAlign(LEFT, BASELINE);
  }

  arrowFor(direction) {
    var arrows = {
      LEFT: "←",
      RIGHT: "→",
      UP: "↑",
      DOWN: "↓",
      "UP-LEFT": "↖",
      "UP-RIGHT": "↗",
      "DOWN-LEFT": "↙",
      "DOWN-RIGHT": "↘",
    };

    return arrows[direction] || "•";
  }
}
