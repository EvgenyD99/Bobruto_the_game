import { c } from "./art";
import { ally } from "./team";

const field = new Image();
field.src = "./polygon.webp";
export const polygonReady = field.decode();

// Two halves of the inner portcullis retract before the guardian walks out.
export function polygon(open: number) {
  c.drawImage(field, 0, 0);
  if (open < 1) {
    c.save();
    c.beginPath();
    c.rect(584, 96, 112, 65);
    c.clip();
    for (const side of [-1, 1]) {
      c.save();
      c.translate(640 + side * 56 * open, 96);
      c.scale(side, 1);
      c.fillStyle = "#301c1a";
      c.fillRect(0, 0, 56, 65);
      for (let x = 1; x < 56; x += 8) {
        c.fillStyle = x % 16 === 1 ? "#753724" : "#863f29";
        c.fillRect(x, 0, 7, 65);
        c.fillStyle = "#b0683e";
        c.fillRect(x, 0, 1, 65);
      }
      for (const y of [9, 49]) {
        c.fillStyle = "#1d2230";
        c.fillRect(0, y, 56, 7);
        c.fillStyle = "#dba55f";
        for (let x = 3; x < 56; x += 12) c.fillRect(x, y+2, 2, 2);
      }
      c.restore();
    }
    c.restore();
  }
  ally(0, 515, 205, 90);
}
