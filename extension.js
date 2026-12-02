// Extension - panorama alignment preview.
// It uses the dx/dy already found in Task 2 and appears automatically with D.

class PanoramaAlignmentExtension {
  constructor() {
    this.shiftX = 0;
    this.shiftY = 0;
    this.compositeImage = null;
  }

  reset() {
    this.shiftX = 0;
    this.shiftY = 0;
    this.compositeImage = null;
  }

  update(panorama) {
    this.shiftX = -panorama.dx;
    this.shiftY = -panorama.dy;

    if (panorama.pairIndex >= 0) {
      this.compositeImage = this.makeAlignmentComposite(
        panorama.pairs[panorama.pairIndex][0],
        panorama.pairs[panorama.pairIndex][1],
        this.shiftX,
        this.shiftY,
      );
    }
  }

  makeAlignmentComposite(frameA, frameB, shiftX, shiftY) {
    frameA.loadPixels();
    frameB.loadPixels();

    var output = createImage(frameA.width, frameA.height);
    output.loadPixels();

    for (var y = 0; y < frameA.height; y++) {
      for (var x = 0; x < frameA.width; x++) {
        var outputIndex = (x + y * frameA.width) * 4;
        var sourceBX = round(x - shiftX);
        var sourceBY = round(y - shiftY);

        var grayA = this.pixelBrightness(frameA.pixels, outputIndex);
        var grayB = 0;

        if (
          sourceBX >= 0 &&
          sourceBX < frameB.width &&
          sourceBY >= 0 &&
          sourceBY < frameB.height
        ) {
          var sourceBIndex = (sourceBX + sourceBY * frameB.width) * 4;
          grayB = this.pixelBrightness(frameB.pixels, sourceBIndex);
        }

        output.pixels[outputIndex] = grayA;
        output.pixels[outputIndex + 1] = grayB;
        output.pixels[outputIndex + 2] = grayB;
        output.pixels[outputIndex + 3] = 255;
      }
    }

    output.updatePixels();
    return output;
  }

  pixelBrightness(pixels, index) {
    return round(
      0.299 * pixels[index] +
        0.587 * pixels[index + 1] +
        0.114 * pixels[index + 2],
    );
  }

  display(panorama) {
    if (panorama.pairIndex < 0 || panorama.stage !== 5) return;

    if (!this.compositeImage) this.update(panorama);

    var previewX = 300;
    var previewY = 150;
    var previewW = 500;
    var previewH = 350;

    fill(5, 8, 15, 238);
    noStroke();
    rect(285, 115, 535, 470, 22);

    fill(255, 176, 74);
    textStyle(BOLD);
    textSize(15);
    text("EXTENSION  •  PANORAMA ALIGNMENT PREVIEW", 305, 140);
    textStyle(NORMAL);

    // Red is Frame A; cyan is the corrected Frame B. Neutral pixels overlap.
    image(this.compositeImage, previewX, previewY, previewW, previewH);

    noFill();
    stroke(255);
    strokeWeight(2);
    rect(previewX, previewY, previewW, previewH);
    noStroke();

    fill(94, 234, 212);
    textStyle(BOLD);
    textSize(14);
    text(
      this.describeHorizontal(this.shiftX) +
        "   |   " +
        this.describeVertical(this.shiftY),
      305,
      535,
    );

    textStyle(NORMAL);
    fill(190, 200, 220);
    textSize(12);
    text(
      "Registration view: red = Frame A, cyan = corrected Frame B, neutral = overlap.",
      305,
      560,
    );
  }

  describeHorizontal(value) {
    if (abs(value) < 0.5) return "Horizontal: no shift";
    return (
      "Horizontal: " +
      nf(abs(value), 1, 1) +
      " px " +
      (value > 0 ? "RIGHT" : "LEFT")
    );
  }

  describeVertical(value) {
    if (abs(value) < 0.5) return "Vertical: no shift";
    return (
      "Vertical: " + nf(abs(value), 1, 1) + " px " + (value > 0 ? "DOWN" : "UP")
    );
  }
}
