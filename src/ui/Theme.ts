import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE } from '../config/constants';
import { getTextResolution } from '../utils/helpers';
export function createButton(scene: Phaser.Scene, x: number, y: number, opts: { w: number; h: number; label: string; primary?: boolean; onClick: () => void }): Phaser.GameObjects.Container {
  const { w, h, label, primary = true, onClick } = opts;
  const c = scene.add.container(x, y); const bg = scene.add.graphics(); const r = Math.min(14, h * 0.28);
  const draw = (hv = false) => { bg.clear(); bg.fillStyle(0x000000, 0.38); bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r); bg.fillStyle(primary ? (hv ? 0x6ee7b7 : PALETTE.accent) : (hv ? 0x262d3d : 0x191d26), 1); bg.fillRoundedRect(-w / 2, -h / 2, w, h, r); bg.lineStyle(2, primary ? PALETTE.accentLight : 0x3b4459, 0.8); bg.strokeRoundedRect(-w / 2, -h / 2, w, h, r); };
  draw(false);
  const t = scene.add.text(0, 0, label, { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${primary ? 17 : 14}px`, fontStyle: 'bold', color: primary ? '#111318' : '#e2e8f0', letterSpacing: 1.5 }).setOrigin(0.5).setResolution(getTextResolution());
  const z = scene.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
  z.on('pointerover', () => draw(true)); z.on('pointerout', () => draw(false)); z.on('pointerdown', onClick);
  c.add([bg, t, z]); return c;
}
