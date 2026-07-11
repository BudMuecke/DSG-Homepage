import BasePlugin from './base-plugin.js';
import knex from 'knex';
import fs from 'fs/promises';
import path from 'path';
import { exec, execFile } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

export default class SquadAARLogger extends BasePlugin {
  static get description() {
    return 'Logs match data for After Action Reports to PostgreSQL.';
  }

  static get defaultEnabled() {
    return true;
  }

  static get optionsSpecification() {
    return {
      dbHost: {
        required: false,
        description: 'PostgreSQL host',
        default: 'localhost',
      },
      dbPort: {
        required: false,
        description: 'PostgreSQL port',
        default: 5432,
      },
      dbName: {
        required: false,
        description: 'PostgreSQL database name',
        default: 'squad_aar',
      },
      dbUser: {
        required: false,
        description: 'PostgreSQL user',
        default: 'postgres',
      },
      dbPassword: {
        required: false,
        description: 'PostgreSQL password',
        default: '',
      },
      webhookUrl: {
        required: false,
        description: 'URL to POST match results to (e.g. http://localhost:3001/match-end)',
        default: '',
      },
      webhookSecret: {
        required: false,
        description: 'Shared secret for webhook authentication.',
        default: '',
      },
      replayWebhookUrl: {
        required: false,
        description: 'URL to POST replay processing requests to (e.g. http://localhost:3002/webhook/process-replay). If empty, replay processing is skipped.',
        default: '',
      },
      statusWebhookUrl: {
        required: false,
        description: 'URL to POST periodic server status to (e.g. http://localhost:3002/webhook/server-status). If empty, status updates are skipped.',
        default: '',
      },
      minPlayerCount: {
        required: false,
        description: 'Minimum players for a live match (below = seeding). Controls match saving and demo recording.',
        default: 40,
      },
      autoSaveIntervalMinutes: {
        required: false,
        description: 'Auto-save match data every N minutes to prevent data loss on crash. 0 = disabled.',
        default: 5,
      },
      recordDemos: {
        required: false,
        description: 'Automatically record server-side demos for match replay.',
        default: false,
      },
      demoMethod: {
        required: false,
        description: 'How to send AdminDemoRec/Stop commands. "rcon" = direct RCON (default), "tmux" = tmux send-keys fallback.',
        default: 'rcon',
      },
      demoPath: {
        required: false,
        description: 'Path to Squad Saved/Demos/ directory on the server.',
        default: '',
      },
      demoCopyPath: {
        required: false,
        description: 'Copy finished demos to this directory (e.g. /home/sqserver/server-setup/demos/).',
        default: '',
      },
      demoRetentionDays: {
        required: false,
        description: 'Auto-delete demos older than this many days. 0 = disabled.',
        default: 30,
      },
      minPlayersForDemo: {
        required: false,
        description: 'Minimum players to start demo recording. If 0, uses minPlayerCount.',
        default: 0,
      },
      maxDemoMinutes: {
        required: false,
        description: 'Maximum demo recording duration in minutes. Auto-stops and restarts after this. 0 = unlimited.',
        default: 90,
      },
      tmuxSessionName: {
        required: false,
        description: 'tmux session name where the Squad server runs. Only needed when demoMethod is "tmux".',
        default: 'squad',
      },
    };
  }

  constructor(server, options, connectors) {
    super(server, options, connectors);

    this.db = knex({
      client: 'pg',
      connection: {
        host: this.options.dbHost,
        port: parseInt(this.options.dbPort, 10),
        database: this.options.dbName,
        user: this.options.dbUser,
        password: String(this.options.dbPassword),
      },
      pool: { min: 1, max: 5 },
    });

    this.dbConnected = false;
    this.currentMatch = this.newMatch();
    this.saveLock = false;
    this.autoSaveTimer = null;
    this.lastAutoSaveMatchId = null;
    this.demoRecording = false;
    this.demoStartTime = null;
    this.demoMaxTimer = null;
    this.lastMatchEndTime = null;
    this.statusTimer = null;

    this.onNewGame = this.onNewGame.bind(this);
    this.onPlayerConnected = this.onPlayerConnected.bind(this);
    this.onPlayerWounded = this.onPlayerWounded.bind(this);
    this.onPlayerDied = this.onPlayerDied.bind(this);
    this.onPlayerRevived = this.onPlayerRevived.bind(this);
    this.onTeamkill = this.onTeamkill.bind(this);
    this.onRoundEnded = this.onRoundEnded.bind(this);
  }

  async mount() {
    try {
      await this.db.raw('SELECT 1');
      this.dbConnected = true;
      this.verbose(1, 'Database connection established.');
    } catch (err) {
      this.verbose(1, `Database connection failed: ${err.message}`);
      this.verbose(1, 'Plugin will NOT track matches until DB is available.');
      return;
    }

    // Ensure webhook_sent tracking column exists
    const hasWebhookSent = await this.db.schema.hasColumn('matches', 'webhook_sent');
    if (!hasWebhookSent) {
      await this.db.schema.table('matches', (t) => {
        t.boolean('webhook_sent').notNullable().defaultTo(false);
      });
      this.verbose(1, 'Added webhook_sent column to matches table.');
    }

    // Retry any matches whose webhook failed in previous sessions
    if (this.options.webhookUrl) {
      this.retryUnsentWebhooks().catch((err) =>
        this.verbose(1, `Webhook retry error: ${err.message}`)
      );
    }

    // Stop any orphaned demo recording from a previous crash/restart
    if (this.options.recordDemos) {
      await this.sendConsoleCommand('AdminDemoStop');
      this.verbose(1, 'Cleaned up orphaned demo recording on startup.');
    }

    this.server.on('NEW_GAME', this.onNewGame);
    this.server.on('PLAYER_CONNECTED', this.onPlayerConnected);
    this.server.on('PLAYER_WOUNDED', this.onPlayerWounded);
    this.server.on('PLAYER_DIED', this.onPlayerDied);
    this.server.on('PLAYER_REVIVED', this.onPlayerRevived);
    this.server.on('TEAMKILL', this.onTeamkill);
    this.server.on('ROUND_ENDED', this.onRoundEnded);

    // Start periodic auto-save to protect against hard crashes
    const intervalMin = parseInt(this.options.autoSaveIntervalMinutes, 10);
    if (intervalMin > 0) {
      this.autoSaveTimer = setInterval(() => this.autoSave(), intervalMin * 60 * 1000);
      this.verbose(1, `Auto-save enabled every ${intervalMin} minutes.`);
    }

    // Start demo recording if a match is already running with enough players (service restart mid-round)
    this.tryStartDemoRecording();

    // Periodic server status updates to API
    if (this.options.statusWebhookUrl) {
      this.statusTimer = setInterval(() => this.sendServerStatus(), 30_000);
      this.sendServerStatus(); // Send initial status
      this.verbose(1, `Server status updates enabled → ${this.options.statusWebhookUrl}`);
    }
  }

  async unmount() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    if (this.statusTimer) {
      clearInterval(this.statusTimer);
      this.statusTimer = null;
    }

    if (this.currentMatch.startedAt && this.currentMatch.players.size > 0 && !this.currentMatch.saved) {
      this.verbose(1, 'SquadJS shutting down — saving current match...');
      await this.saveMatch({ reason: 'shutdown' });
    }

    this.server.removeEventListener('NEW_GAME', this.onNewGame);
    this.server.removeEventListener('PLAYER_CONNECTED', this.onPlayerConnected);
    this.server.removeEventListener('PLAYER_WOUNDED', this.onPlayerWounded);
    this.server.removeEventListener('PLAYER_DIED', this.onPlayerDied);
    this.server.removeEventListener('PLAYER_REVIVED', this.onPlayerRevived);
    this.server.removeEventListener('TEAMKILL', this.onTeamkill);
    this.server.removeEventListener('ROUND_ENDED', this.onRoundEnded);
    await this.db.destroy();
  }

  newMatch() {
    return {
      map: null,
      layer: null,
      gamemode: null,
      startedAt: null,
      isSeed: false,
      team1Name: null,
      team2Name: null,
      players: new Map(),
      killEvents: [],
      saved: false,
      demoFileName: null,
    };
  }

  /**
   * Detect if the current layer is a seeding layer.
   * Matches: "Seed" in layer name, or gamemode "Seed".
   */
  detectSeed(layer, gamemode) {
    if (!layer && !gamemode) return false;
    const l = (layer || '').toLowerCase();
    const g = (gamemode || '').toLowerCase();
    return l.includes('seed') || g === 'seed';
  }

  /**
   * Generate a stable, unique key for a player.
   * Prefer steamID > eosID > name, but update existing entries when IDs become available.
   */
  getPlayerKey(player) {
    return player.steamID || player.eosID || player.name || null;
  }

  getPlayerEntry(player) {
    const key = this.getPlayerKey(player);
    if (!key) return null;

    if (!this.currentMatch.players.has(key)) {
      this.currentMatch.players.set(key, {
        steamId: player.steamID || null,
        eosId: player.eosID || null,
        name: player.name || 'Unknown',
        team: player.teamID ?? null,
        squadName: player.squad?.squadName ?? null,
        role: player.role || null,
        isSquadLeader: player.isLeader || false,
        kills: 0,
        deaths: 0,
        revives: 0,
        revived: 0,
        teamkills: 0,
        teamkilled: 0,
        wounds: 0,
      });
    }

    const entry = this.currentMatch.players.get(key);

    // Update IDs if they become available later (e.g. initial connect had no steamID)
    if (player.steamID && !entry.steamId) entry.steamId = player.steamID;
    if (player.eosID && !entry.eosId) entry.eosId = player.eosID;
    if (player.name && entry.name === 'Unknown') entry.name = player.name;

    return entry;
  }

  /**
   * Send a command to the Squad server console.
   * Uses RCON by default, falls back to tmux send-keys if configured.
   * Returns true on success, false on failure.
   */
  async sendConsoleCommand(command) {
    const method = this.options.demoMethod || 'rcon';
    // Sanitize command — only allow alphanumeric, spaces, underscores, dashes
    const sanitized = command.replace(/[^a-zA-Z0-9 _\-]/g, '');

    if (method === 'rcon') {
      try {
        const response = await this.server.rcon.execute(sanitized);
        this.verbose(1, `RCON command sent: ${sanitized} — response: "${response || '(empty)'}"`);
        return true;
      } catch (err) {
        this.verbose(1, `RCON command failed: ${err.message}`);
        return false;
      }
    }

    // tmux fallback
    const session = this.options.tmuxSessionName || 'squad';
    try {
      await execFileAsync('tmux', ['send-keys', '-t', session, sanitized, 'Enter']);
      this.verbose(1, `Console command sent via tmux: ${sanitized}`);
      return true;
    } catch (err) {
      this.verbose(1, `Failed to send console command via tmux: ${err.message}`);
      return false;
    }
  }

  // ── Helpers for extracting SquadJS event data ──────────────

  extractString(value, ...keys) {
    if (value == null) return null;
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      for (const k of keys) {
        if (typeof value[k] === 'string') return value[k];
      }
    }
    return String(value);
  }

  // ── Event Handlers ──────────────────────────────────────────

  async onNewGame(data) {
    // Save the previous match if it had data (handles manual map changes)
    if (this.currentMatch.startedAt && this.currentMatch.players.size > 0 && !this.currentMatch.saved) {
      this.verbose(1, 'New game detected — saving previous match first...');
      await this.saveMatch({ reason: 'map_change' });
    }

    this.currentMatch = this.newMatch();
    this.lastAutoSaveMatchId = null;
    this.lastAutoSaveIncrements = null;
    this.currentMatch.map = this.extractString(data.map, 'level', 'name');
    this.currentMatch.layer = this.extractString(data.layer, 'name', 'layer', 'classname');
    this.currentMatch.gamemode = this.extractString(data.gamemode, 'name', 'type');

    // Fix: extract map name from layer string or server object if data.map is null
    if (!this.currentMatch.map && this.currentMatch.layer) {
      // Layer format: "Narva_AAS_v1", "AlBasrah_Invasion_v2", "BlackCoast_Seed_v1"
      // Map name is the first segment before the gamemode/version part
      const layerStr = this.currentMatch.layer;
      const gamemodes = ['AAS', 'RAAS', 'Invasion', 'Insurgency', 'Skirmish', 'Seed', 'TC', 'Destruction', 'TA', 'Training'];
      for (const gm of gamemodes) {
        const idx = layerStr.indexOf(`_${gm}`);
        if (idx > 0) {
          this.currentMatch.map = layerStr.substring(0, idx);
          break;
        }
      }
      // Fallback: just use first part before underscore
      if (!this.currentMatch.map) {
        this.currentMatch.map = layerStr.split('_')[0];
      }
    }
    if (!this.currentMatch.map) {
      this.currentMatch.map = this.server.currentMap || null;
    }
    this.currentMatch.isSeed = this.detectSeed(this.currentMatch.layer, this.currentMatch.gamemode);
    this.currentMatch.startedAt = new Date();

    // Capture team names early from server object / layer data
    const layerTeams = this.server.currentLayer?.teams;
    this.currentMatch.team1Name = layerTeams?.[0]?.faction
      || this.server.teams?.[0]?.name || this.server.teams?.[1]?.name || null;
    this.currentMatch.team2Name = layerTeams?.[1]?.faction
      || this.server.teams?.[1]?.name || this.server.teams?.[2]?.name || null;

    this.verbose(1, `New match started: ${this.currentMatch.layer}${this.currentMatch.isSeed ? ' [SEED]' : ''} (${this.currentMatch.team1Name || '?'} vs ${this.currentMatch.team2Name || '?'})`);

    // Start demo recording if enough players are already connected
    this.tryStartDemoRecording();

    // Cleanup old demos on match start
    const retentionDays = parseInt(this.options.demoRetentionDays, 10);
    if (retentionDays > 0 && (this.options.demoPath || this.options.demoCopyPath)) {
      this.cleanupOldDemos(retentionDays).catch((err) =>
        this.verbose(1, `Demo cleanup error: ${err.message}`)
      );
    }
  }

  async startDemoRecording() {
    try {
      // Always stop any previous recording first (cleanup orphaned recordings)
      await this.sendConsoleCommand('AdminDemoStop');

      if (this.demoMaxTimer) {
        clearTimeout(this.demoMaxTimer);
        this.demoMaxTimer = null;
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
      const fileName = `aar_${timestamp}`;
      this.currentMatch.demoFileName = fileName;

      const success = await this.sendConsoleCommand(`AdminDemoRec ${fileName}`);
      if (success) {
        this.demoRecording = true;
        this.demoStartTime = Date.now();
        this.verbose(1, `Demo recording started: ${fileName}`);
      }

      // Set max duration timer
      const maxMinutes = parseInt(this.options.maxDemoMinutes, 10);
      if (maxMinutes > 0) {
        this.demoMaxTimer = setTimeout(async () => {
          if (this.demoRecording) {
            this.verbose(1, `Demo max duration (${maxMinutes}min) reached — stopping and restarting.`);
            await this.stopDemoRecording();
            // Restart with a new filename
            if (this.currentMatch.startedAt && !this.currentMatch.saved) {
              await this.startDemoRecording();
            }
          }
        }, maxMinutes * 60 * 1000);
      }
    } catch (err) {
      this.verbose(1, `Failed to start demo recording: ${err.message}`);
    }
  }

  async stopDemoRecording() {
    if (this.demoMaxTimer) {
      clearTimeout(this.demoMaxTimer);
      this.demoMaxTimer = null;
    }

    if (!this.demoRecording) {
      // Still try to stop — there might be an orphaned recording from a previous crash
      await this.sendConsoleCommand('AdminDemoStop');
      return null;
    }

    await this.sendConsoleCommand('AdminDemoStop');
    const durationSec = this.demoStartTime ? Math.round((Date.now() - this.demoStartTime) / 1000) : 0;
    this.demoRecording = false;
    this.demoStartTime = null;
    this.verbose(1, `Demo recording stopped (${durationSec}s).`);

    const fileName = this.currentMatch.demoFileName;
    if (fileName && this.options.demoPath) {
      const sourcePath = path.join(this.options.demoPath, `${fileName}.replay`);

      // Copy demo to demoCopyPath if configured
      if (this.options.demoCopyPath) {
        this.copyDemoFile(sourcePath, fileName).catch(() => {});
      }

      return sourcePath;
    }
    return fileName ? `${fileName}.replay` : null;
  }

  /**
   * Copy a finished demo file to demoCopyPath. Non-blocking, errors are logged.
   */
  async copyDemoFile(sourcePath, fileName) {
    try {
      const destPath = path.join(this.options.demoCopyPath, `${fileName}.replay`);
      await fs.copyFile(sourcePath, destPath);
      this.verbose(1, `Demo copied to: ${destPath}`);
    } catch (err) {
      this.verbose(1, `Failed to copy demo file: ${err.message}`);
    }
  }

  /**
   * Delete demo files older than maxAgeDays from both demoPath and demoCopyPath.
   */
  async cleanupOldDemos(maxAgeDays) {
    if (!maxAgeDays || maxAgeDays <= 0) return;

    const dirs = [this.options.demoPath, this.options.demoCopyPath].filter(Boolean);
    const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;

    for (const dir of dirs) {
      try {
        const files = await fs.readdir(dir);
        for (const file of files) {
          if (!file.endsWith('.replay')) continue;
          const filePath = path.join(dir, file);
          try {
            const stat = await fs.stat(filePath);
            if (stat.mtimeMs < cutoff) {
              await fs.unlink(filePath);
              this.verbose(1, `Deleted old demo: ${filePath}`);
            }
          } catch (err) {
            this.verbose(1, `Error checking demo file ${filePath}: ${err.message}`);
          }
        }
      } catch (err) {
        this.verbose(1, `Error reading demo directory ${dir}: ${err.message}`);
      }
    }
  }

  /**
   * Check if demo recording should start based on player threshold and current state.
   * Called on: mount (service restart), onNewGame, onPlayerConnected.
   */
  tryStartDemoRecording() {
    if (!this.options.recordDemos || this.demoRecording || this.currentMatch.saved) return;

    const demoThreshold = parseInt(this.options.minPlayersForDemo, 10) || parseInt(this.options.minPlayerCount, 10) || 40;
    const currentPlayerCount = this.server.a2sPlayerCount ?? this.server.playerCount ?? this.currentMatch.players.size;

    if (currentPlayerCount >= demoThreshold) {
      this.verbose(1, `Player threshold reached (${currentPlayerCount}/${demoThreshold}) — starting demo recording.`);
      this.startDemoRecording();
    }
  }

  onPlayerConnected(data) {
    if (data.player) this.getPlayerEntry(data.player);
    this.tryStartDemoRecording();
  }

  onPlayerWounded(data) {
    if (!data.attacker) return;
    const attacker = this.getPlayerEntry(data.attacker);
    if (!attacker) return;
    attacker.wounds += 1;
    attacker.role = data.attacker.role || attacker.role;
    attacker.squadName = data.attacker.squad?.squadName ?? attacker.squadName;
    attacker.team = data.attacker.teamID ?? attacker.team;
  }

  onPlayerDied(data) {
    if (data.victim) {
      const victim = this.getPlayerEntry(data.victim);
      if (victim) victim.deaths += 1;
    }
    if (data.attacker && data.attacker !== data.victim) {
      const attacker = this.getPlayerEntry(data.attacker);
      if (attacker) attacker.kills += 1;
    }

    this.currentMatch.killEvents.push({
      attackerKey: data.attacker ? this.getPlayerKey(data.attacker) : null,
      victimKey: data.victim ? this.getPlayerKey(data.victim) : null,
      weapon: data.weapon || data.damage || null,
      isTeamkill: false,
      timestamp: new Date(),
    });
  }

  onPlayerRevived(data) {
    if (data.reviver) {
      const reviver = this.getPlayerEntry(data.reviver);
      if (reviver) reviver.revives += 1;
    }
    if (data.victim) {
      const victim = this.getPlayerEntry(data.victim);
      if (victim) victim.revived += 1;
    }
  }

  onTeamkill(data) {
    if (data.attacker) {
      const attacker = this.getPlayerEntry(data.attacker);
      if (attacker) attacker.teamkills += 1;
    }
    if (data.victim) {
      const victim = this.getPlayerEntry(data.victim);
      if (victim) victim.teamkilled += 1;
    }

    this.currentMatch.killEvents.push({
      attackerKey: data.attacker ? this.getPlayerKey(data.attacker) : null,
      victimKey: data.victim ? this.getPlayerKey(data.victim) : null,
      weapon: data.weapon || data.damage || null,
      isTeamkill: true,
      timestamp: new Date(),
    });
  }

  async onRoundEnded(data) {
    // SquadJS ROUND_ENDED data structure varies — winner can be an object
    // with { raw, team, faction, subfaction, tickets, layer, level } or a simple value
    const winnerData = data.winner != null ? data.winner : null;
    const winnerTeam = winnerData != null
      ? (typeof winnerData === 'object'
        ? (parseInt(winnerData.team, 10) || null)
        : (parseInt(winnerData, 10) || null))
      : null;

    // SquadJS often only provides the winning team's faction in data.winner.
    // Try multiple sources: data.teamX, server.teams, winner object, tracked players.
    const team1Tickets = parseInt(data.team1?.tickets, 10)
      || (winnerTeam === 1 ? parseInt(winnerData?.tickets, 10) : null)
      || null;
    const team2Tickets = parseInt(data.team2?.tickets, 10)
      || (winnerTeam === 2 ? parseInt(winnerData?.tickets, 10) : null)
      || null;

    // Build team names from all available sources
    const winnerFaction = winnerData?.faction
      ? `${winnerData.faction}${winnerData.subfaction ? ` (${winnerData.subfaction})` : ''}`
      : null;

    // Try server.layerHistory or server.teams for both team names
    const serverTeam1 = this.server.teams?.[0]?.name || this.server.teams?.[1]?.name || null;
    const serverTeam2 = this.server.teams?.[0]?.name !== this.server.teams?.[1]?.name
      ? (this.server.teams?.[1]?.name || this.server.teams?.[2]?.name || null)
      : (this.server.teams?.[2]?.name || null);

    let team1Name = data.team1?.name || data.team1?.faction || serverTeam1 || 'Team 1';
    let team2Name = data.team2?.name || data.team2?.faction || serverTeam2 || 'Team 2';

    // Override winner team name with faction from winner data (most reliable source)
    if (winnerFaction) {
      if (winnerTeam === 1) team1Name = winnerFaction;
      if (winnerTeam === 2) team2Name = winnerFaction;
    }

    // If a team name is still generic, try to derive it from the raw log message
    if (winnerData?.raw && (team1Name === 'Team 1' || team2Name === 'Team 2')) {
      // Raw format: "Team 2, 1st Army ( Turkish Land Forces ) has won..."
      // The winner faction is already captured. Check if server object has currentLayer info
      const layerTeams = this.server.currentLayer?.teams;
      if (layerTeams) {
        if (team1Name === 'Team 1' && layerTeams[0]?.faction) {
          team1Name = layerTeams[0].faction;
        }
        if (team2Name === 'Team 2' && layerTeams[1]?.faction) {
          team2Name = layerTeams[1].faction;
        }
      }
    }

    this.verbose(1, `Round ended — Winner: Team ${winnerTeam} (${winnerTeam === 1 ? team1Name : team2Name}), T1: ${team1Name} (${team1Tickets ?? '?'}), T2: ${team2Name} (${team2Tickets ?? '?'})`);

    this.lastMatchEndTime = new Date().toISOString();

    await this.saveMatch({
      reason: 'round_ended',
      winner: winnerTeam,
      team1Tickets,
      team2Tickets,
      team1Name,
      team2Name,
    });
  }

  /**
   * Periodic auto-save — writes current match state to DB so a hard crash
   * only loses data since the last auto-save, not the entire match.
   * On the first call it inserts, on subsequent calls it updates in-place.
   */
  async autoSave() {
    if (!this.currentMatch.startedAt || this.currentMatch.saved || this.currentMatch.players.size === 0) return;
    if (this.saveLock || !this.dbConnected) return;

    this.saveLock = true;
    this.verbose(1, 'Auto-saving match snapshot...');

    try {
      const matchData = {
        map: this.currentMatch.map,
        layer: this.currentMatch.layer,
        gamemode: this.currentMatch.gamemode,
        startedAt: this.currentMatch.startedAt,
        isSeed: this.currentMatch.isSeed,
        demoPath: this.currentMatch.demoFileName ? `${this.currentMatch.demoFileName}.replay` : null,
        team1Name: this.currentMatch.team1Name,
        team2Name: this.currentMatch.team2Name,
        players: new Map(this.currentMatch.players),
        killEvents: [...this.currentMatch.killEvents],
      };

      const playerCount = matchData.players.size;
      if (playerCount < this.options.minPlayerCount) return;

      const now = new Date();
      const durationMinutes = matchData.startedAt
        ? Math.round((now - matchData.startedAt) / 60000)
        : null;

      await this.db.transaction(async (trx) => {
        if (this.lastAutoSaveMatchId) {
          // Update existing auto-saved match — delete old player data and re-insert
          await trx('kill_events').where('match_id', this.lastAutoSaveMatchId).del();
          await trx('player_matches').where('match_id', this.lastAutoSaveMatchId).del();

          // Reverse the player totals incremented by the previous auto-save
          if (this.lastAutoSaveIncrements) {
            for (const inc of this.lastAutoSaveIncrements) {
              await trx('players').where('id', inc.id).increment({
                total_matches: -1,
                total_kills: -(inc.kills),
                total_deaths: -(inc.deaths),
                total_revives: -(inc.revives),
                total_teamkills: -(inc.teamkills),
                total_wounds: -(inc.wounds),
              });
            }
          }

          await trx('matches').where('id', this.lastAutoSaveMatchId).update({
            duration_minutes: durationMinutes,
            ended_at: now,
            player_count: playerCount,
          });
        } else {
          // First auto-save — create the match record
          const [match] = await trx('matches')
            .insert({
              server_id: this.server.id || 'unknown',
              map: matchData.map,
              layer: matchData.layer,
              gamemode: matchData.gamemode,
              team1_name: matchData.team1Name || this.server.teams?.[1]?.name || 'Team 1',
              team2_name: matchData.team2Name || this.server.teams?.[2]?.name || 'Team 2',
              winner: null,
              duration_minutes: durationMinutes,
              started_at: matchData.startedAt,
              ended_at: now,
              player_count: playerCount,
              is_seed: matchData.isSeed,
              demo_path: matchData.demoPath || null,
            })
            .returning('*');

          this.lastAutoSaveMatchId = match.id;
        }

        const matchId = this.lastAutoSaveMatchId;

        // Re-insert current player data
        const playerIdMap = new Map();
        const playerMatchRows = [];
        const playerIncrements = [];

        for (const [key, pd] of matchData.players) {
          const player = await this.upsertPlayer(trx, pd);
          playerIdMap.set(key, player.id);

          playerMatchRows.push({
            match_id: matchId,
            player_id: player.id,
            team: pd.team,
            squad_name: pd.squadName || null,
            role: pd.role || null,
            kills: pd.kills,
            deaths: pd.deaths,
            revives: pd.revives,
            revived: pd.revived,
            teamkills: pd.teamkills,
            teamkilled: pd.teamkilled,
            wounds: pd.wounds,
            is_squad_leader: pd.isSquadLeader,
          });

          playerIncrements.push({
            id: player.id,
            kills: pd.kills || 0,
            deaths: pd.deaths || 0,
            revives: pd.revives || 0,
            teamkills: pd.teamkills || 0,
            wounds: pd.wounds || 0,
          });
        }

        if (playerMatchRows.length > 0) {
          for (let i = 0; i < playerMatchRows.length; i += 50) {
            await trx('player_matches').insert(playerMatchRows.slice(i, i + 50));
          }
        }

        for (const inc of playerIncrements) {
          await trx('players').where('id', inc.id).increment({
            total_matches: 1,
            total_kills: inc.kills,
            total_deaths: inc.deaths,
            total_revives: inc.revives,
            total_teamkills: inc.teamkills,
            total_wounds: inc.wounds,
          });
          await trx('players').where('id', inc.id).update({ last_seen: trx.fn.now() });
        }

        // Save kill events
        if (matchData.killEvents.length > 0) {
          const killRows = matchData.killEvents.map((event) => ({
            match_id: matchId,
            attacker_id: event.attackerKey ? (playerIdMap.get(event.attackerKey) || null) : null,
            victim_id: event.victimKey ? (playerIdMap.get(event.victimKey) || null) : null,
            weapon: event.weapon ? String(event.weapon).substring(0, 128) : null,
            is_teamkill: event.isTeamkill,
            timestamp: event.timestamp,
          }));

          for (let i = 0; i < killRows.length; i += 100) {
            await trx('kill_events').insert(killRows.slice(i, i + 100));
          }
        }

        // Remember increments so we can reverse them on next auto-save
        this.lastAutoSaveIncrements = playerIncrements;
      });

      this.verbose(1, `Auto-save complete (match #${this.lastAutoSaveMatchId}, ${playerCount} players).`);
    } catch (err) {
      this.verbose(1, `Auto-save error: ${err.message}`);
    } finally {
      this.saveLock = false;
    }
  }

  /**
   * Save the current match to the database (final save).
   * Called on: ROUND_ENDED, NEW_GAME (previous match), unmount (shutdown).
   * If an auto-save exists, it updates the existing record with final data.
   * Uses a transaction for atomicity.
   */
  async saveMatch({ reason, winner, team1Tickets, team2Tickets, team1Name, team2Name } = {}) {
    if (this.currentMatch.saved || this.saveLock || !this.currentMatch.startedAt) return;
    if (!this.dbConnected) {
      this.verbose(1, 'Skipping save — database not connected.');
      return;
    }

    this.saveLock = true;

    // Stop demo recording before saving
    const demoPath = await this.stopDemoRecording();

    const matchData = {
      map: this.currentMatch.map,
      layer: this.currentMatch.layer,
      gamemode: this.currentMatch.gamemode,
      startedAt: this.currentMatch.startedAt,
      isSeed: this.currentMatch.isSeed,
      demoPath,
      players: new Map(this.currentMatch.players),
      killEvents: [...this.currentMatch.killEvents],
    };

    const playerCount = matchData.players.size;

    this.verbose(1, `Saving match (${reason}), ${playerCount} players, ${matchData.killEvents.length} kills...`);

    if (playerCount < this.options.minPlayerCount) {
      this.verbose(1, `Only ${playerCount} players — skipping (min: ${this.options.minPlayerCount}).`);
      this.currentMatch.saved = true;
      this.saveLock = false;
      return;
    }

    try {
      const endedAt = new Date();
      const durationMinutes = matchData.startedAt
        ? Math.round((endedAt - matchData.startedAt) / 60000)
        : null;

      await this.db.transaction(async (trx) => {
        let matchId;

        if (this.lastAutoSaveMatchId) {
          // Update existing auto-saved match with final data
          matchId = this.lastAutoSaveMatchId;

          // Clean up auto-save data (will be re-inserted with final stats)
          await trx('kill_events').where('match_id', matchId).del();
          await trx('player_matches').where('match_id', matchId).del();

          // Reverse auto-save player increments
          if (this.lastAutoSaveIncrements) {
            for (const inc of this.lastAutoSaveIncrements) {
              await trx('players').where('id', inc.id).increment({
                total_matches: -1,
                total_kills: -(inc.kills),
                total_deaths: -(inc.deaths),
                total_revives: -(inc.revives),
                total_teamkills: -(inc.teamkills),
                total_wounds: -(inc.wounds),
              });
            }
          }

          await trx('matches').where('id', matchId).update({
            team1_name: team1Name || matchData.team1Name || 'Team 1',
            team2_name: team2Name || matchData.team2Name || 'Team 2',
            team1_tickets: team1Tickets ?? null,
            team2_tickets: team2Tickets ?? null,
            winner: winner ?? null,
            duration_minutes: durationMinutes,
            ended_at: endedAt,
            player_count: playerCount,
          });

          this.verbose(1, `Match #${matchId} updated with final data (${reason})`);
        } else {
          // No auto-save exists — create new match
          const [match] = await trx('matches')
            .insert({
              server_id: this.server.id || 'unknown',
              map: matchData.map,
              layer: matchData.layer,
              gamemode: matchData.gamemode,
              team1_name: team1Name || matchData.team1Name || 'Team 1',
              team2_name: team2Name || matchData.team2Name || 'Team 2',
              team1_tickets: team1Tickets ?? null,
              team2_tickets: team2Tickets ?? null,
              winner: winner ?? null,
              duration_minutes: durationMinutes,
              started_at: matchData.startedAt,
              ended_at: endedAt,
              player_count: playerCount,
              is_seed: matchData.isSeed,
              demo_path: matchData.demoPath || null,
            })
            .returning('*');

          matchId = match.id;
          this.verbose(1, `Match #${matchId} created: ${matchData.layer} (${reason})`);
        }

        // Insert final player data
        const playerIdMap = new Map();
        const playerMatchRows = [];
        const playerIncrements = [];

        for (const [key, pd] of matchData.players) {
          const player = await this.upsertPlayer(trx, pd);
          playerIdMap.set(key, player.id);

          playerMatchRows.push({
            match_id: matchId,
            player_id: player.id,
            team: pd.team,
            squad_name: pd.squadName || null,
            role: pd.role || null,
            kills: pd.kills,
            deaths: pd.deaths,
            revives: pd.revives,
            revived: pd.revived,
            teamkills: pd.teamkills,
            teamkilled: pd.teamkilled,
            wounds: pd.wounds,
            is_squad_leader: pd.isSquadLeader,
          });

          playerIncrements.push({
            id: player.id,
            kills: pd.kills || 0,
            deaths: pd.deaths || 0,
            revives: pd.revives || 0,
            teamkills: pd.teamkills || 0,
            wounds: pd.wounds || 0,
          });
        }

        if (playerMatchRows.length > 0) {
          for (let i = 0; i < playerMatchRows.length; i += 50) {
            await trx('player_matches').insert(playerMatchRows.slice(i, i + 50));
          }
        }

        for (const inc of playerIncrements) {
          await trx('players').where('id', inc.id).increment({
            total_matches: 1,
            total_kills: inc.kills,
            total_deaths: inc.deaths,
            total_revives: inc.revives,
            total_teamkills: inc.teamkills,
            total_wounds: inc.wounds,
          });
          await trx('players').where('id', inc.id).update({ last_seen: trx.fn.now() });
        }

        if (matchData.killEvents.length > 0) {
          const killRows = matchData.killEvents.map((event) => ({
            match_id: matchId,
            attacker_id: event.attackerKey ? (playerIdMap.get(event.attackerKey) || null) : null,
            victim_id: event.victimKey ? (playerIdMap.get(event.victimKey) || null) : null,
            weapon: event.weapon ? String(event.weapon).substring(0, 128) : null,
            is_teamkill: event.isTeamkill,
            timestamp: event.timestamp,
          }));

          for (let i = 0; i < killRows.length; i += 100) {
            await trx('kill_events').insert(killRows.slice(i, i + 100));
          }

          this.verbose(1, `Saved ${killRows.length} kill events.`);
        }

        this.verbose(1, `Saved stats for ${playerCount} players.`);

        if (this.options.webhookUrl) {
          this.notifyWebhook(matchId, matchData, {
            winner: winner ?? null,
            team1Tickets: team1Tickets ?? null,
            team2Tickets: team2Tickets ?? null,
            team1Name: team1Name || matchData.team1Name || null,
            team2Name: team2Name || matchData.team2Name || null,
            durationMinutes,
            endedAt,
          });
        }
      });

      this.currentMatch.saved = true;
      this.lastAutoSaveMatchId = null;
      this.lastAutoSaveIncrements = null;
    } catch (err) {
      this.verbose(1, `Error saving match data: ${err.message}`);
    } finally {
      this.saveLock = false;
    }
  }

  // ── Helpers ─────────────────────────────────────────────────

  async upsertPlayer(trx, { steamId, eosId, name }) {
    // Build WHERE clause — need at least one identifier
    if (!steamId && !eosId) {
      // Name-only player — try to find by exact name, or create
      const existing = name
        ? await trx('players').where('name', name).whereNull('steam_id').whereNull('eos_id').first()
        : null;

      if (existing) return existing;

      const [player] = await trx('players')
        .insert({ steam_id: null, eos_id: null, name: name || 'Unknown' })
        .returning('*');
      return player;
    }

    const existing = await trx('players')
      .where(function () {
        if (steamId) this.orWhere('steam_id', steamId);
        if (eosId) this.orWhere('eos_id', eosId);
      })
      .first();

    if (existing) {
      const updates = { last_seen: trx.fn.now() };
      if (name) updates.name = name;
      if (steamId && !existing.steam_id) updates.steam_id = steamId;
      if (eosId && !existing.eos_id) updates.eos_id = eosId;
      await trx('players').where('id', existing.id).update(updates);
      return { ...existing, ...updates, id: existing.id };
    }

    const [player] = await trx('players')
      .insert({
        steam_id: steamId || null,
        eos_id: eosId || null,
        name: name || 'Unknown',
      })
      .returning('*');

    return player;
  }

  sendServerStatus() {
    if (!this.options.statusWebhookUrl) return;
    const playerCount = this.server.a2sPlayerCount ?? this.server.playerCount ?? 0;
    const hasActiveMatch = this.currentMatch.startedAt != null && !this.currentMatch.saved;
    const isLive = playerCount > 0 || hasActiveMatch;
    const matchDuration = hasActiveMatch && this.currentMatch.startedAt
      ? Math.round((Date.now() - this.currentMatch.startedAt.getTime()) / 60000)
      : null;

    const body = JSON.stringify({
      currentMap: this.server.currentMap || this.currentMatch.map || null,
      currentLayer: this.server.currentLayer?.name || this.currentMatch.layer || null,
      playerCount,
      isLive,
      matchDuration,
      lastMatchEnd: this.lastMatchEndTime || null,
    });

    const headers = {
      'Content-Type': 'application/json',
      ...(this.options.webhookSecret
        ? { 'Authorization': `Bearer ${this.options.webhookSecret}` }
        : {}),
    };

    fetch(this.options.statusWebhookUrl, { method: 'POST', headers, body })
      .catch((err) => this.verbose(2, `Server status webhook error: ${err.message}`));
  }

  notifyWebhook(matchId, matchData, { winner, team1Tickets, team2Tickets, team1Name, team2Name, durationMinutes, endedAt }) {
    const headers = {
      'Content-Type': 'application/json',
      ...(this.options.webhookSecret
        ? { 'Authorization': `Bearer ${this.options.webhookSecret}` }
        : {}),
    };

    const players = Array.from(matchData.players.values()).map((p) => ({
      steamId: p.steamId || null,
      eosId: p.eosId || null,
      name: p.name,
      team: p.team ?? null,
      kills: p.kills,
      deaths: p.deaths,
      wounds: p.wounds,
      revives: p.revives,
      revived: p.revived,
      teamkills: p.teamkills,
      teamkilled: p.teamkilled,
      squadName: p.squadName || null,
      role: p.role || null,
      isSquadLeader: p.isSquadLeader || false,
    }));

    const killEvents = matchData.killEvents.map((event) => {
      const attacker = event.attackerKey ? matchData.players.get(event.attackerKey) : null;
      const victim = event.victimKey ? matchData.players.get(event.victimKey) : null;
      return {
        attackerSteamId: attacker?.steamId || null,
        victimSteamId: victim?.steamId || null,
        weapon: event.weapon || null,
        isTeamkill: event.isTeamkill,
        timestamp: event.timestamp ? event.timestamp.toISOString() : null,
      };
    });

    const payload = {
      gameServerMatchId: matchId,
      serverId: this.server.id || null,
      map: matchData.map,
      layer: matchData.layer,
      gamemode: matchData.gamemode,
      team1Name,
      team2Name,
      team1Tickets,
      team2Tickets,
      winner,
      durationMinutes,
      startedAt: matchData.startedAt ? matchData.startedAt.toISOString() : null,
      endedAt: endedAt ? endedAt.toISOString() : null,
      isSeed: matchData.isSeed,
      playerCount: players.length,
      players,
      killEvents,
    };

    fetch(this.options.webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        this.verbose(1, `Webhook match-end response: ${res.status}`);
        if (res.ok) {
          await this.db('matches').where('id', matchId).update({ webhook_sent: true }).catch(() => {});
        }
      })
      .catch((err) => this.verbose(1, `Webhook match-end error: ${err.message}`));

    if (matchData.demoPath && this.options.replayWebhookUrl) {
      const replayBody = JSON.stringify({ matchId, replayPath: matchData.demoPath });
      fetch(this.options.replayWebhookUrl, { method: 'POST', headers, body: replayBody })
        .then((res) => this.verbose(1, `Webhook process-replay response: ${res.status}`))
        .catch((err) => this.verbose(1, `Webhook process-replay error: ${err.message}`));
    }
  }

  async retryUnsentWebhooks() {
    const unsent = await this.db('matches')
      .where('webhook_sent', false)
      .whereNotNull('ended_at')
      .orderBy('ended_at', 'asc')
      .limit(50)
      .select('id');

    if (unsent.length === 0) return;
    this.verbose(1, `Retrying ${unsent.length} unsent webhook(s)...`);
    for (const { id } of unsent) {
      await this.sendSavedMatchWebhook(id);
    }
  }

  async sendSavedMatchWebhook(matchId) {
    try {
      const match = await this.db('matches').where('id', matchId).first();
      if (!match) return;

      const playerRows = await this.db('player_matches as pm')
        .join('players as p', 'p.id', 'pm.player_id')
        .where('pm.match_id', matchId)
        .select(
          'p.steam_id as steamId', 'p.eos_id as eosId', 'p.name',
          'pm.team', 'pm.squad_name as squadName', 'pm.role',
          'pm.kills', 'pm.deaths', 'pm.revives', 'pm.revived',
          'pm.teamkills', 'pm.teamkilled', 'pm.wounds',
          'pm.is_squad_leader as isSquadLeader',
        );

      const killRows = await this.db('kill_events as ke')
        .leftJoin('players as a', 'a.id', 'ke.attacker_id')
        .leftJoin('players as v', 'v.id', 'ke.victim_id')
        .where('ke.match_id', matchId)
        .select(
          'a.steam_id as attackerSteamId',
          'v.steam_id as victimSteamId',
          'ke.weapon', 'ke.is_teamkill as isTeamkill', 'ke.timestamp',
        );

      const headers = {
        'Content-Type': 'application/json',
        ...(this.options.webhookSecret
          ? { 'Authorization': `Bearer ${this.options.webhookSecret}` }
          : {}),
      };

      const payload = {
        gameServerMatchId: matchId,
        serverId: match.server_id,
        map: match.map,
        layer: match.layer,
        gamemode: match.gamemode,
        team1Name: match.team1_name,
        team2Name: match.team2_name,
        team1Tickets: match.team1_tickets,
        team2Tickets: match.team2_tickets,
        winner: match.winner,
        durationMinutes: match.duration_minutes,
        startedAt: match.started_at ? new Date(match.started_at).toISOString() : null,
        endedAt: match.ended_at ? new Date(match.ended_at).toISOString() : null,
        isSeed: match.is_seed,
        playerCount: playerRows.length,
        players: playerRows.map((p) => ({
          steamId: p.steamId || null,
          eosId: p.eosId || null,
          name: p.name,
          team: p.team ?? null,
          kills: p.kills || 0,
          deaths: p.deaths || 0,
          wounds: p.wounds || 0,
          revives: p.revives || 0,
          revived: p.revived || 0,
          teamkills: p.teamkills || 0,
          teamkilled: p.teamkilled || 0,
          squadName: p.squadName || null,
          role: p.role || null,
          isSquadLeader: p.isSquadLeader || false,
        })),
        killEvents: killRows.map((ke) => ({
          attackerSteamId: ke.attackerSteamId || null,
          victimSteamId: ke.victimSteamId || null,
          weapon: ke.weapon || null,
          isTeamkill: ke.isTeamkill || false,
          timestamp: ke.timestamp ? new Date(ke.timestamp).toISOString() : null,
        })),
      };

      const res = await fetch(this.options.webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await this.db('matches').where('id', matchId).update({ webhook_sent: true });
        this.verbose(1, `Webhook retry match ${matchId}: OK`);
      } else {
        this.verbose(1, `Webhook retry match ${matchId}: HTTP ${res.status}`);
      }
    } catch (err) {
      this.verbose(1, `Webhook retry match ${matchId} error: ${err.message}`);
    }
  }
}
