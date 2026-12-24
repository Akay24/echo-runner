import { addAmbientBackdrop, burstFX } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, GameState, PALETTE, SCENES } from '../config/constants';
import { platformAdapter } from '../platform';
import { saveManager } from '../storage/SaveManager';
import { formatScore, getTextResolution } from '../utils/helpers';

interface GhostSample { t: number; y: number; }
interface GhostLap { samples: GhostSample[]; }

export class GameScene extends Phaser.Scene {
  private gameState: GameState = 'PLAYING';
  private gfx!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private subText!: Phaser.GameObjects.Text;

  private groundY = 0;
  private trackLeft = 0;
  private trackWidth = 0;
  private lapDur = 3.2;
  private lapTime = 0;
  private lap = 0;
  private playerY = 0; // height above ground (>= 0)
  private vy = 0;
  private grounded = true;
  private currentSamples: GhostSample[] = [];
  private ghosts: GhostLap[] = [];
  private spikeFrac = 0.56;
  private sampleTimer = 0;

  constructor() { super(SCENES.GAME); }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 14);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.gameState === 'PLAYING') burstFX(this, p.x, p.y, PALETTE.accent, 12); });
    this.gameState = 'PLAYING';
    this.lap = 0;
    this.lapTime = 0;
    this.lapDur = 3.2;
    this.playerY = 0;
    this.vy = 0;
    this.grounded = true;
    this.currentSamples = [];
    this.ghosts = [];
    this.sampleTimer = 0;
    this.gfx = this.add.graphics().setDepth(5);
    this.recalcLayout();

    const res = getTextResolution();
    this.scoreText = this.add.text(this.scale.width / 2, 34, '0', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '40px', fontStyle: 'bold', color: PALETTE.textPrimary }).setOrigin(0.5, 0).setResolution(res).setDepth(20);
    this.subText = this.add.text(this.scale.width / 2, 80, `BEST ${formatScore(saveManager.getBestScore())} LAPS`, { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '12px', color: PALETTE.accentCss }).setOrigin(0.5, 0).setResolution(res).setDepth(20);

    const onTap = () => this.jump();
    this.input.on('pointerdown', onTap);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); this.jump(); }
      else if (e.code === 'Escape' || e.code === 'KeyP') this.togglePause();
      else if (e.code === 'KeyM') audioManager.toggleMute();
    };
    window.addEventListener('keydown', onKey, { passive: false });
    const onResize = () => this.recalcLayout();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => { this.input.off('pointerdown', onTap); window.removeEventListener('keydown', onKey); this.scale.off('resize', onResize); });

    audioManager.unlock();
        const pBtn = this.add.text(this.scale.width - 22, 22, '❚❚', {
      fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '18px', fontStyle: 'bold',
      color: '#f8fafc', backgroundColor: '#00000066', padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setResolution(getTextResolution()).setDepth(35).setInteractive({ useHandCursor: true });
    pBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      this.togglePause();
    });
    platformAdapter.reportGameStart();
    this.publish();
  }

  private recalcLayout(): void {
    const { width, height } = this.scale;
    this.groundY = Math.round(height * 0.68);
    this.trackWidth = Math.min(820, width - 48);
    this.trackLeft = (width - this.trackWidth) / 2;
  }

  private jump(): void {
    if (this.gameState !== 'PLAYING' || !this.grounded) return;
    audioManager.unlock();
    this.vy = 610;
    this.grounded = false;
    audioManager.playFlip(true);
  }

  private togglePause(): void {
    if (this.gameState !== 'PLAYING') return;
    this.gameState = 'PAUSED'; this.scene.pause(); this.scene.launch(SCENES.PAUSE);
  }

  public resumeFromPause(): void {
    if (this.gameState !== 'PAUSED') return;
    this.gameState = 'PLAYING'; this.scene.resume();
  }

  private fail(): void {
    if (this.gameState === 'GAME_OVER') return;
    this.gameState = 'GAME_OVER';
    audioManager.playCrash();
    this.cameras.main.shake(180, 0.012);
    const isNewBest = saveManager.recordRun(this.lap, this.lap, this.ghosts.length);
    platformAdapter.reportScore(this.lap);
    this.time.delayedCall(260, () => this.scene.launch(SCENES.GAME_OVER, { score: this.lap, bestScore: saveManager.getBestScore(), isNewBest }));
    this.publish();
  }

  private publish(): void {
    (window as unknown as Record<string, unknown>).__ECHO_RUNNER__ = {
      state: this.gameState, score: this.lap, lap: this.lap, ghosts: this.ghosts.length,
    };
  }

  public update(_t: number, delta: number): void {
    if (this.gameState !== 'PLAYING') return;
    const dt = Math.min(0.05, delta / 1000);
    this.lapTime += dt;

    // Physics
    if (!this.grounded) {
      this.vy -= 1650 * dt;
      this.playerY += this.vy * dt;
      if (this.playerY <= 0) { this.playerY = 0; this.vy = 0; this.grounded = true; }
    }

    // Record current lap trajectory
    this.sampleTimer += dt;
    if (this.sampleTimer >= 0.04) {
      this.sampleTimer = 0;
      this.currentSamples.push({ t: this.lapTime / this.lapDur, y: this.playerY });
    }

    const frac = this.lapTime / this.lapDur;
    const px = this.trackLeft + frac * this.trackWidth;
    const spikeX = this.trackLeft + this.spikeFrac * this.trackWidth;

    // Spike collision
    if (Math.abs(px - spikeX) < 18 && this.playerY < 26) {
      this.fail();
      return;
    }

    // Ghost echo collisions (each past lap runs opposite direction as a silhouette hazard!)
    const ghostPositions: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < this.ghosts.length; i++) {
      const g = this.ghosts[i];
      const gFrac = 1 - ((frac + i * 0.17) % 1);
      const gx = this.trackLeft + gFrac * this.trackWidth;
      const sample = g.samples[Math.floor(((frac + i * 0.17) % 1) * (g.samples.length - 1))] ?? { y: 0 };
      const gy = sample.y;
      ghostPositions.push({ x: gx, y: gy });
      if (Math.abs(px - gx) < 20 && Math.abs(this.playerY - gy) < 36) {
        this.fail();
        return;
      }
    }

    // Lap complete!
    if (this.lapTime >= this.lapDur) {
      this.lapTime -= this.lapDur;
      this.lap += 1;
      audioManager.playBlock();
      if (this.currentSamples.length > 4) {
        this.ghosts.push({ samples: this.currentSamples });
        if (this.ghosts.length > 4) this.ghosts.shift();
      }
      this.currentSamples = [];
      this.lapDur = Math.max(2.0, this.lapDur * 0.96);
      this.scoreText.setText(formatScore(this.lap));
      this.subText.setText(`BEST ${formatScore(Math.max(saveManager.getBestScore(), this.lap))} LAPS · ${this.ghosts.length} ECHO`);
    }

    this.render(px, spikeX, ghostPositions);
    this.publish();
  }

  private render(px: number, spikeX: number, ghosts: Array<{ x: number; y: number }>): void {
    const g = this.gfx;
    const { height } = this.scale;
    g.clear();
    
    // Track line
    g.fillStyle(PALETTE.panel, 1).fillRect(this.trackLeft, this.groundY, this.trackWidth, height - this.groundY);
    g.lineStyle(4, PALETTE.accent, 0.85).lineBetween(this.trackLeft, this.groundY, this.trackLeft + this.trackWidth, this.groundY);
    // Low spike obstacle
    g.fillStyle(PALETTE.accent, 1);
    g.fillTriangle(spikeX, this.groundY - 30, spikeX - 15, this.groundY, spikeX + 15, this.groundY);
    // Ghost echo silhouettes
    for (const gh of ghosts) {
      g.fillStyle(PALETTE.accent, 0.42).fillRoundedRect(gh.x - 11, this.groundY - gh.y - 44, 22, 44, 6);
    }
    // Player runner silhouette
    g.fillStyle(0xf8fafc, 1).fillRoundedRect(px - 11, this.groundY - this.playerY - 46, 22, 46, 6);
    g.fillStyle(PALETTE.accent, 1).fillCircle(px + 3, this.groundY - this.playerY - 36, 3);
  }
}
