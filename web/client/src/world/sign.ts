import { CanvasTexture, Color, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { PAINTS } from "@bumstars/shared";

const PIXELS_PER_METRE = 56;

/** A lit board with words on it. */
export class Sign extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  constructor(text: string, wide: number, tall: number, paint: string) {
    super(new PlaneGeometry(wide, tall), new MeshBasicMaterial({ map: Sign.draw(text, wide, tall, PAINTS[paint].color) }));
    this.material.color.setScalar(1.08);
  }

  private static draw(text: string, wide: number, tall: number, color: string): CanvasTexture {
    const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!;
    const w = (canvas.width = Math.round(wide * PIXELS_PER_METRE)), h = (canvas.height = Math.round(tall * PIXELS_PER_METRE));
    const { r, g, b } = new Color().setStyle(color, ""), dark = r * 0.3 + g * 0.6 + b * 0.1 < 0.6;
    pen.fillStyle = color;
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = "rgba(255,255,255,0.16)";
    pen.beginPath();
    pen.moveTo(0, 0); pen.lineTo(w * 0.42, 0); pen.lineTo(w * 0.3, h); pen.lineTo(0, h);
    pen.fill();
    pen.strokeStyle = dark ? "#ffffff" : "#171a2e";
    pen.lineWidth = h * 0.05;
    pen.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
    pen.font = `${h * 0.62}px Russo`;
    const fit = Math.min(1, (w * 0.86) / pen.measureText(text).width);
    pen.font = `${h * 0.62 * fit}px Russo`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = dark ? "#ffffff" : "#171a2e";
    pen.fillText(text, w / 2, h * 0.53);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
}
