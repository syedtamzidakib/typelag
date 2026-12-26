// Key sounds, and the picture of your result.
"use strict";

// ---------- Key sounds (made by the browser, no sound files) ----------
let speaker = null;
function playKey(isRight) {
  try {
    speaker ??= new AudioContext();
    if (speaker.state === "suspended") speaker.resume();
    const now = speaker.currentTime;
    const length = isRight ? 0.04 : 0.09;
    const tone = speaker.createOscillator();
    const volume = speaker.createGain();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(isRight ? 420 : 170, now);
    tone.frequency.exponentialRampToValueAtTime(isRight ? 180 : 90, now + length);
    volume.gain.setValueAtTime(0.12, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + length);
    tone.connect(volume).connect(speaker.destination);
    tone.start(now);
    tone.stop(now + length);
  } catch (error) { /* no sound on this device: typing still works */ }
}

// ---------- Picture of your result ----------
function drawPicture({ wpm, accuracy, kind, samples }) {
  const colours = getComputedStyle(document.documentElement);
  const colour = (name) => colours.getPropertyValue("--" + name).trim();
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const pen = canvas.getContext("2d");
  const write = (text, x, y, size, name, weight = 400) => {
    pen.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
    pen.fillStyle = colour(name);
    pen.fillText(text, x, y);
    return pen.measureText(text).width;
  };
  pen.fillStyle = colour("page");
  pen.fillRect(0, 0, 1200, 630);

  // The logo: a pale bar, a bright bar and the name.
  pen.fillStyle = colour("main");
  pen.globalAlpha = 0.4;
  pen.fillRect(80, 66, 8, 44);
  pen.globalAlpha = 1;
  pen.fillRect(96, 66, 8, 44);
  const nameWidth = write("Type", 122, 104, 44, "right", 700);
  write("Lag", 122 + nameWidth, 104, 44, "main", 700);

  write("WPM", 80, 200, 32, "text");
  write(wpm, 72, 350, 170, "main", 700);
  write("Accuracy", 80, 420, 32, "text");
  write(accuracy + "%", 78, 495, 76, "right", 700);
  write(kind, 80, 570, 28, "text");

  const left = 540, right = 1120, top = 190, bottom = 480;
  const highest = Math.max(10, ...samples.map((sample) => sample.wpm));
  const end = samples[samples.length - 1].second;
  const place = (sample) => [
    left + sample.second / end * (right - left),
    bottom - sample.wpm / highest * (bottom - top)];
  pen.strokeStyle = colour("line");
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(left, bottom);
  pen.lineTo(right, bottom);
  pen.stroke();
  pen.strokeStyle = colour("main");
  pen.lineWidth = 6;
  pen.lineJoin = pen.lineCap = "round";
  pen.beginPath();
  for (const sample of samples) pen.lineTo(...place(sample));
  pen.stroke();
  pen.fillStyle = colour("main");
  pen.beginPath();
  pen.arc(...place(samples[samples.length - 1]), 11, 0, 7);
  pen.fill();
  return canvas;
}
function savePicture(result) {
  drawPicture(result).toBlob(async (blob) => {
    const name = `typelag-${result.wpm}-wpm.png`;
    const file = new File([blob], name, { type: "image/png" });
    if (isTouch() && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (error) { if (error.name === "AbortError") return; }  // the person closed the share menu
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });
}
function isTouch() {
  return matchMedia("(hover: none) and (pointer: coarse)").matches;
}
