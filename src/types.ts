export interface Gate {
  /** Unique identifier for this gate (e.g. "spoilers", "mature") */
  key: string;
  /** Human-readable label shown in confirmations (e.g. "Spoiler Channels") */
  label: string;
  /** Discord role ID to grant when the user accepts */
  roleId: string;
  /** Channel ID where the disclaimer embed is posted */
  displayChannelId: string;
  /** Text shown on the accept button */
  buttonText: string;
  /** Title of the disclaimer embed */
  disclaimerTitle: string;
  /** Body text of the disclaimer embed */
  disclaimerText: string;
  /** Optional version number for future re-accept support */
  version?: number;
}

export interface GateConfig {
  gates: Gate[];
}

export interface Acknowledgment {
  gateKey: string;
  userId: string;
  timestamp: string;
  version?: number;
}

/** Maps gate keys to the Discord message ID of the posted embed */
export interface GateMessageMap {
  [gateKey: string]: string;
}
