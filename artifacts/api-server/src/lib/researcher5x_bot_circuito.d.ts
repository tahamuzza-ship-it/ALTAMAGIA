export declare const BOT_ID: string;
export declare const BOT_HANDLE: string;
export declare const ORIGIN_LABEL: string;
export declare const PANEL_LUBYANKA_URL: string;
export declare const ALLOWED_SKILLS: string[];
export declare const HOP_NAMES: string[];

export interface CommandResult {
  ok: boolean;
  cmd: string;
  taskId: string;
  estado: string;
  execution_authorized: boolean;
  replyText: string;
  token_leaked: boolean;
  [key: string]: unknown;
}

export declare function parseTelegramCommand(rawText: string): { cmd: string; arg: string } | null;

export declare class Researcher5xBotCircuito {
  constructor(options?: Record<string, unknown>);
  handleEstado(ctx?: { fromId?: string | number }): Promise<CommandResult>;
  handleResumen(ctx?: { fromId?: string | number }): Promise<CommandResult>;
  handlePendientes(ctx?: { fromId?: string | number }): Promise<CommandResult>;
  handleReportar(reporteRaw: string, ctx?: { fromId?: string | number }): Promise<CommandResult>;
  handleConsultar(pregunta: string, ctx?: { fromId?: string | number }): Promise<CommandResult>;
  handleMision(objetivoRaw: string, ctx?: { fromId?: string | number }): Promise<CommandResult>;
  handleTrazas(ctx?: { fromId?: string | number }): Promise<CommandResult>;
  handleCommand(rawText: string, ctx?: { fromId?: string | number }): Promise<CommandResult | null>;
}
