export function buildFetchClientSdk(collectionName: string): string {
  const safeName = collectionName.replace(/[^a-zA-Z0-9_-]/g, "");
  return `export type ApiVersion = "v1" | "v2";

export interface JsonPatchOp {
  op: "add" | "remove" | "replace" | "move" | "copy";
  path: string;
  from?: string;
  value?: unknown;
}

export class LensClient<V extends ApiVersion = "v2"> {
  constructor(
    private readonly baseUrl: string,
    private readonly version: V = "v2" as V
  ) {}

  private endpoint(id?: string): string {
    const base = \`\${this.baseUrl}/api/\${this.version}/${safeName}\`;
    return id ? \`\${base}/\${encodeURIComponent(id)}\` : base;
  }

  async list(): Promise<Array<V extends "v1" ? RecordV1 : RecordV2>> {
    const res = await fetch(this.endpoint());
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return res.json();
  }

  async get(id: string): Promise<V extends "v1" ? RecordV1 : RecordV2> {
    const res = await fetch(this.endpoint(id));
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return res.json();
  }

  async create(
    data: V extends "v1" ? RecordV1 : RecordV2
  ): Promise<V extends "v1" ? RecordV1 : RecordV2> {
    const res = await fetch(this.endpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return res.json();
  }

  async patch(
    id: string,
    ops: readonly JsonPatchOp[]
  ): Promise<V extends "v1" ? RecordV1 : RecordV2> {
    const res = await fetch(this.endpoint(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json-patch+json" },
      body: JSON.stringify(ops),
    });
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return res.json();
  }
}`;
}
