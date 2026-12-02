// main.js
/*
CM2030 COURSEWORK 2 - COMMENTARY

This application contains the two required image-processing tasks in one p5.js project.
I split the code into main.js, task1.js, task2.js and extension.js so each part is easier to test without mixing the state of the two tasks.
main.js handles setup, key lockout and the shared thresholding routine used by both tasks.
Task 1 uses eight portraits. C opens the carousel, L processes the portraits and S starts the animation.
I tested RGB and HSB thresholding on the images and stored the chosen method and tuned values in a two-dimensional array. The same shared threshold routine is used here to make detected background pixels transparent. The original RGB values of the foreground are kept. A lightweight background image is used for the carousel. During the animation, the actor name and background-removal method move from right to left while the portrait moves left to right. The portrait fades and zooms by creating a new p5.Image and manipulating its pixel array directly, rather than using translate(), scale() or tint().
Task 2 uses eight image pairs. P opens or restarts the panorama screen and I loads the next pair.
I manually repositioned the four additional pairs in GIMP and exported their PNG frames from the layered XCF source files included with the project.
G creates grayscale copies using weighted RGB values. E applies a manually coded 3x3 Sobel filter.
T calls the same shared threshold routine used in Task 1 to create binary edge images and enables the slider.
N calculates the centroid of the white pixels. After N, moving the slider updates the threshold images, centroids, dx, dy and direction.
D displays the detected direction.
My extension is a Panorama Alignment Preview.
It is shown automatically with the D result, so I do not add another task key.
It uses the measured dx and dy values to estimate the opposite correction needed to bring Frame B towards Frame A.
The preview builds a red/cyan registration composite in a new pixel array: Frame A supplies red, while the corrected Frame B supplies green and blue. Neutral overlap indicates alignment; coloured fringes reveal error.
This extends the panorama task using the motion result already calculated by the main application.
The main problems were finding useful thresholds for different portrait backgrounds and keeping the motion result stable while the threshold slider changed. I solved these by testing RGB and HSB separately for each portrait, using border-connected threshold cleanup for a difficult pale background, and recalculating the centroid only after thresholding is active. Overall, the application meets the main goals, but the manually tuned portrait thresholds are specific to the supplied images. If I developed it further, I would investigate a more adaptive background model and spend more time improving the interface after the processing pipeline was complete.
*/

var appMode = 0;
var carouselImages = [];
var motionPairs = [];
var task1Background;

var carousel;
var panorama;
var panoramaExtension;
var thresholdSlider;

function preload() {
  task1Background = loadImage("assets/task1/background.png");

  for (var i = 1; i <= 8; i++) {
    carouselImages.push(loadImage("assets/task1/" + i + ".jpg"));

    motionPairs.push([
      loadImage("assets/task2/pair" + i + "_1.png"),

      loadImage("assets/task2/pair" + i + "_2.png"),
    ]);
  }
}

function setup() {
  createCanvas(1100, 700);

  pixelDensity(1);

  textFont("Arial");

  carousel = new StreamingCarousel(carouselImages, task1Background);

  panorama = new PanoramaGuide(motionPairs);

  panoramaExtension = new PanoramaAlignmentExtension();

  thresholdSlider = createSlider(20, 240, 100, 1);

  thresholdSlider.position(24, height + 14);

  thresholdSlider.style("width", "260px");

  // Recalculate during dragging, rather than waiting for the mouse to be released.
  thresholdSlider.input(function () {
    if (appMode === 2 && panorama.liveThresholdEnabled) {
      panorama.updateLiveThreshold(thresholdSlider.value());
    }
  });

  thresholdSlider.hide();
}

function draw() {
  if (appMode === 1) {
    thresholdSlider.hide();

    carousel.display();

    return;
  }

  if (appMode === 2) {
    if (panorama.screenLoaded) {
      thresholdSlider.show();

      if (panorama.liveThresholdEnabled) {
        panorama.updateLiveThreshold(thresholdSlider.value());
      }
    } else {
      thresholdSlider.hide();
    }

    panorama.display();

    return;
  }

  thresholdSlider.hide();

  drawHomeScreen();
}

function keyPressed() {
  var pressed = key.toLowerCase();

  if (pressed === "1") {
    appMode = 1;

    carousel.reset();

    return;
  }

  if (pressed === "2") {
    appMode = 2;

    panorama.reset();

    return;
  }

  // Only the active task receives its own keys.
  if (appMode === 1) {
    carousel.handleKey(pressed);
  } else if (appMode === 2) {
    panorama.handleKey(pressed);
  }
}

/*
  Shared threshold routine used by Task 1
  and Task 2.

  transparent:
  selected pixels become transparent.

  binary:
  selected pixels become white.

  border-transparent:
  only selected pixels connected to the
  image border are removed.
*/
function applyThresholdRoutine(source, pixelTest, mode) {
  source.loadPixels();

  var output = createImage(source.width, source.height);

  output.loadPixels();

  var pixelCount = source.width * source.height;

  var selectedMask = [];

  for (var n = 0; n < pixelCount; n++) {
    selectedMask[n] = false;
  }

  for (var y = 0; y < source.height; y++) {
    for (var x = 0; x < source.width; x++) {
      var i = (x + y * source.width) * 4;

      var r = source.pixels[i];

      var g = source.pixels[i + 1];

      var b = source.pixels[i + 2];

      var a = source.pixels[i + 3];

      selectedMask[x + y * source.width] = pixelTest(r, g, b, a, x, y, i);
    }
  }

  var removeMask = selectedMask;

  if (mode === "border-transparent") {
    removeMask = [];

    for (var m = 0; m < pixelCount; m++) {
      removeMask[m] = false;
    }

    var queueX = [];
    var queueY = [];

    var head = 0;

    function addPixel(px, py) {
      var p = px + py * source.width;

      if (!selectedMask[p] || removeMask[p]) {
        return;
      }

      removeMask[p] = true;

      queueX.push(px);

      queueY.push(py);
    }

    // Start flood fill from the four image edges.
    for (var edgeX = 0; edgeX < source.width; edgeX++) {
      addPixel(edgeX, 0);

      addPixel(edgeX, source.height - 1);
    }

    for (var edgeY = 0; edgeY < source.height; edgeY++) {
      addPixel(0, edgeY);

      addPixel(source.width - 1, edgeY);
    }

    while (head < queueX.length) {
      var qx = queueX[head];

      var qy = queueY[head];

      head++;

      if (qx > 0) {
        addPixel(qx - 1, qy);
      }

      if (qx < source.width - 1) {
        addPixel(qx + 1, qy);
      }

      if (qy > 0) {
        addPixel(qx, qy - 1);
      }

      if (qy < source.height - 1) {
        addPixel(qx, qy + 1);
      }
    }
  }

  for (var oy = 0; oy < source.height; oy++) {
    for (var ox = 0; ox < source.width; ox++) {
      var outIndex = (ox + oy * source.width) * 4;

      var chosen = removeMask[ox + oy * source.width];

      if (mode === "binary") {
        var value = chosen ? 255 : 0;

        output.pixels[outIndex] = value;

        output.pixels[outIndex + 1] = value;

        output.pixels[outIndex + 2] = value;

        output.pixels[outIndex + 3] = 255;
      } else {
        output.pixels[outIndex] = source.pixels[outIndex];

        output.pixels[outIndex + 1] = source.pixels[outIndex + 1];

        output.pixels[outIndex + 2] = source.pixels[outIndex + 2];

        output.pixels[outIndex + 3] = chosen ? 0 : source.pixels[outIndex + 3];
      }
    }
  }

  output.updatePixels();

  return output;
}

function drawHomeScreen() {
  background(8, 11, 22);

  noStroke();

  for (var i = 0; i < 12; i++) {
    fill(25 + i * 3, 32 + i * 4, 62 + i * 7, 90);

    ellipse(80 + i * 95, 100 + sin(frameCount * 0.015 + i) * 35, 180, 180);
  }

  fill(94, 234, 212);

  textSize(18);

  textStyle(BOLD);

  text("CM2030  •  IMAGE PROCESSING APPLICATIONS", 65, 78);

  fill(255);

  textSize(54);

  text("Choose a task", 65, 165);

  textStyle(NORMAL);

  drawHomeCard(
    65,
    235,
    455,
    300,
    "1",
    "STREAMING CAROUSEL",
    "RGB/HSB background removal followed by pixel-array fade and zoom animation.",
  );

  drawHomeCard(
    580,
    235,
    455,
    300,
    "2",
    "PANORAMA MOTION GUIDE",
    "Grayscale, Sobel edges, live thresholding, centroids and motion direction.",
  );

  fill(170, 181, 207);

  textSize(15);

  text("Press 1 or 2 at any time to switch tasks", 65, 610);
}

function drawHomeCard(x, y, w, h, number, title, description) {
  fill(16, 22, 39, 235);

  stroke(61, 79, 113);

  strokeWeight(2);

  rect(x, y, w, h, 22);

  noStroke();

  fill(94, 234, 212);

  textSize(72);

  textStyle(BOLD);

  text(number, x + 35, y + 88);

  fill(255);

  textSize(24);

  text(title, x + 35, y + 145);

  textStyle(NORMAL);

  fill(183, 193, 216);

  textSize(17);

  textLeading(27);

  text(description, x + 35, y + 180, w - 70, 90);
}
