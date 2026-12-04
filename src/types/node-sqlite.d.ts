declare module "node:sqlite" {
  type Value = string | number | bigint | Uint8Array | null;
  type Row = Record<string, Value>;

  interface Statement {
    all(...params: Value[]): Row[];
    get(...params: Value[]): Row | undefined;
    run(...params: Value[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  }

  export class DatabaseSync {
    constructor(path: string, options?: { readOnly?: boolean });
    exec(sql: string): void;
    prepare(sql: string): Statement;
    close(): void;
  }
  export function backup(source: DatabaseSync, path: string): Promise<number>;
}

