import { addAmbientBackdrop, burstFX, showInstructionsModal } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, PALETTE, SCENES } from '../config/constants';
import { saveManager } from '../storage/SaveManager';
import { createButton } from '../ui/Theme';
import { formatScore, getTextResolution } from '../utils/helpers';

export class MenuScene extends Phaser.Scene {
  constructor() { super(SCENES.MENU); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 22);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => burstFX(this, p.x, p.y, PALETTE.accent, 10));
    const { width, height } = this.scale;
    const res = getTextResolution();
    const bg = this.add.graphics();
    bg.lineStyle(3, PALETTE.accent, 0.35).lineBetween(0, height * 0.72, width, height * 0.72);
    bg.fillStyle(PALETTE.accent, 0.16).fillRoundedRect(width * 0.25, height * 0.72 - 44, 24, 44, 6);
    bg.fillStyle(0xf8fafc, 0.2).fillRoundedRect(width * 0.72, height * 0.72 - 52, 24, 52, 6);

    this.add.text(width / 2, Math.max(48, height * 0.12), `BEST  ${formatScore(saveManager.getBestScore())} LAPS`, { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '13px', fontStyle: 'bold', color: PALETTE.accentCss, backgroundColor: '#191d26', padding: { x: 14, y: 6 } }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.3, 'ECHO\nRUNNER', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 50 : 66}px`, fontStyle: 'bold', color: PALETTE.textPrimary, align: 'center', lineSpacing: -4 }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.45, 'Tap to jump. Every lap, your last run becomes an obstacle.', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 13 : 15}px`, color: PALETTE.textSecondary, align: 'center', wordWrap: { width: Math.min(360, width - 36) } }).setOrigin(0.5).setResolution(res);
    const bw = Math.min(240, width - 64);
    createButton(this, width / 2, height * 0.58, { w: bw, h: 54, label: 'PLAY', primary: true, onClick: () => { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } });
    createButton(this, width / 2, height * 0.68, { w: Math.min(180, bw), h: 40, label: audioManager.isMuted() ? 'SOUND: OFF' : 'SOUND: ON', primary: false, onClick: () => { audioManager.unlock(); audioManager.toggleMute(); this.scene.restart(); } });
    createButton(this, width / 2, Math.min(height - 64, height * 0.77), {
      w: Math.min(180, bw),
      h: 40,
      label: 'HOW TO PLAY',
      primary: false,
      onClick: () => {
        audioManager.unlock();
        audioManager.playClick();
        showInstructionsModal(this, {"title":"ECHO RUNNER","goal":"Run laps and jump over spikes while dodging ghost echoes replaying your previous laps in reverse!","desktop":"Click / Space / W / Up to jump · Esc/P to pause · M to mute","mobile":"Tap anywhere to jump · Top-right ❚❚ to pause","tip":"Keep jumps clean and low so your own echoes are easier to clear."});
      },
    });

    this.add.text(width / 2, height - 26, 'Tap / Click / Space to Jump', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '12px', color: PALETTE.textMuted }).setOrigin(0.5).setResolution(res);
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } };
    window.addEventListener('keydown', onKey);
    const onResize = () => this.scene.restart();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => { window.removeEventListener('keydown', onKey); this.scale.off('resize', onResize); });
    (window as unknown as Record<string, unknown>).__ECHO_RUNNER__ = { state: 'MENU', bestScore: saveManager.getBestScore() };
  }
}
