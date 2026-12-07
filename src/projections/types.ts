import type { Edge, Node } from "@xyflow/react";
import type {
  Cardinality,
  FieldType,
  Selection,
  View,
} from "../dsl/types";

export type EntityFieldView = {
  id: string;
  name: string;
  type: FieldType;
  primaryKey: boolean;
  unique: boolean;
  required: boolean;
  referenceName?: string;
};

export type EntityNodeData = {
  name: string;
  fields: EntityFieldView[];
  incomplete: boolean;
  hasError: boolean;
  ghost: boolean;
  highlighted: boolean;
  selection: Selection;
};

export type EntityFlowNode = Node<EntityNodeData, "entity">;

export type TableColumnView = {
  id: string;
  name: string;
  type: FieldType;
  primaryKey: boolean;
  foreignKey: boolean;
  unique: boolean;
  required: boolean;
};

export type TableNodeData = {
  name: string;
  columns: TableColumnView[];
  generated: boolean;
  hasError: boolean;
  ghost: boolean;
  highlighted: boolean;
  selection: Selection;
};

export type TableFlowNode = Node<TableNodeData, "table">;

export type ErrorBlockData = {
  line: number;
  text: string;
  diagnosticId: string;
};

export type ErrorBlockFlowNode = Node<ErrorBlockData, "errorBlock">;

export type RelationEdgeData = {
  cardinality: Cardinality;
  unresolved: boolean;
  hasError: boolean;
  self: boolean;
  kind: "reference" | "explicit" | "junction";
  selection: Selection;
};

export type RelationFlowEdge = Edge<RelationEdgeData, "relation">;

export type ConceptualProjection = {
  nodes: EntityFlowNode[];
  edges: RelationFlowEdge[];
};

export type LogicalProjection = {
  nodes: TableFlowNode[];
  edges: RelationFlowEdge[];
};

export type Projection = ConceptualProjection | LogicalProjection;

export type LabNode = EntityFlowNode | TableFlowNode | ErrorBlockFlowNode;

export type NodeSize = {
  width: number;
  height: number;
};

export type ViewNodeData = EntityNodeData | TableNodeData | ErrorBlockData;

export type { View };
