export type Range = {
  start: number;
  end: number;
};

export type FieldType =
  | "inteiro"
  | "texto"
  | "decimal"
  | "data"
  | "booleano"
  | "desconhecido";

export type Cardinality = "1:1" | "1:N" | "N:N";

export type Severity = "error" | "warning";

export type Reference = {
  targetName: string;
  targetId?: string;
  unique: boolean;
  range: Range;
};

export type Field = {
  id: string;
  name: string;
  type: FieldType;
  range: Range;
  isPrimaryKey: boolean;
  isUnique: boolean;
  isRequired: boolean;
  reference?: Reference;
};

export type Entity = {
  id: string;
  name: string;
  range: Range;
  fields: Field[];
  incomplete: boolean;
};

export type Relation = {
  id: string;
  cardinality: Cardinality;
  sourceId: string;
  targetId?: string;
  sourceName: string;
  targetName: string;
  origin: "reference" | "explicit";
  fieldId?: string;
  range: Range;
  unresolved: boolean;
};

export type Diagnostic = {
  id: string;
  severity: Severity;
  code: string;
  message: string;
  range: Range;
  line: number;
  column: number;
  entityId?: string;
  fieldId?: string;
  relationId?: string;
};

export type UnparsedBlock = {
  id: string;
  range: Range;
  text: string;
};

export type SchemaModel = {
  entities: Entity[];
  relations: Relation[];
  unparsed: UnparsedBlock[];
  diagnostics: Diagnostic[];
};

export type View = "conceptual" | "logical";

export type Selection = {
  kind: "entity" | "field" | "relation";
  id: string;
  range: Range;
};

export type Position = {
  x: number;
  y: number;
};

export type Positions = Record<View, Record<string, Position>>;

export type TokenKind =
  | "identifier"
  | "keyword"
  | "type"
  | "modifier"
  | "cardinality"
  | "lbrace"
  | "rbrace"
  | "comment"
  | "unknown";

export type Token = {
  kind: TokenKind;
  text: string;
  range: Range;
  line: number;
  column: number;
};
