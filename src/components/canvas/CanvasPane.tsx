import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Background,
  Controls,
  ReactFlow,
  useNodesState,
  type EdgeTypes,
  type NodeTypes,
  type ReactFlowInstance,
} from "@xyflow/react";
import { useLabStore } from "../../app/store";
import { buildConceptual } from "../../projections/conceptual";
import { buildErrorNodes } from "../../projections/errors";
import { layoutWithElk, placeNewNodes } from "../../projections/layout";
import { buildLogical } from "../../projections/logical";
import type { Selection } from "../../dsl/types";
import type {
  EntityFlowNode,
  LabNode,
  RelationFlowEdge,
  TableFlowNode,
} from "../../projections/types";
import { EntityNode } from "./EntityNode";
import { ErrorBlockNode } from "./ErrorBlockNode";
import { RelationEdge } from "./RelationEdge";
import { TableNode } from "./TableNode";
import { EmptyState } from "../layout/EmptyState";

const nodeTypes = {
  entity: EntityNode,
  table: TableNode,
  errorBlock: ErrorBlockNode,
} as unknown as NodeTypes;

const edgeTypes = {
  relation: RelationEdge,
} as unknown as EdgeTypes;

function isHighlighted(
  selection: Selection | null,
  node: EntityFlowNode | TableFlowNode,
): boolean {
  if (!selection) {
    return false;
  }

  if (selection.kind === "field") {
    return (
      node.data.selection.kind === "entity" &&
      selection.id.startsWith(`field:${node.data.name}.`)
    );
  }

  return selection.id === node.data.selection.id;
}

export function CanvasPane() {
  const model = useLabStore((state) => state.model);
  const text = useLabStore((state) => state.text);
  const view = useLabStore((state) => state.view);
  const selection = useLabStore((state) => state.selection);
  const positions = useLabStore((state) => state.positions[state.view]);
  const layoutToken = useLabStore((state) => state.layoutToken);
  const setPositions = useLabStore((state) => state.setPositions);
  const moveNode = useLabStore((state) => state.moveNode);
  const select = useLabStore((state) => state.select);

  const [layouting, setLayouting] = useState(false);
  const flowInstanceRef =
    useRef<ReactFlowInstance<LabNode, RelationFlowEdge> | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<LabNode>([]);
  const lastTokenRef = useRef(layoutToken);
  const lastViewRef = useRef(view);
  const fitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const projection = useMemo(
    () =>
      view === "conceptual" ? buildConceptual(model) : buildLogical(model),
    [model, view],
  );

  const errorNodes = useMemo(
    () => buildErrorNodes(text, model),
    [text, model],
  );

  const scheduleFitView = useCallback(() => {
    if (fitTimerRef.current) {
      clearTimeout(fitTimerRef.current);
    }

    fitTimerRef.current = setTimeout(() => {
      void flowInstanceRef.current?.fitView({
        padding: 0.2,
        duration: 200,
      });
    }, 60);
  }, []);

  useEffect(() => {
    return () => {
      if (fitTimerRef.current) {
        clearTimeout(fitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const graph = projection.nodes;

    if (graph.length === 0) {
      if (Object.keys(useLabStore.getState().positions[view]).length > 0) {
        setPositions(view, {});
      }
      return;
    }

    const stored = useLabStore.getState().positions[view];
    const tokenChanged = layoutToken !== lastTokenRef.current;
    const viewChanged = view !== lastViewRef.current;
    lastTokenRef.current = layoutToken;
    lastViewRef.current = view;

    const allPositioned = graph.every((node) => Boolean(stored[node.id]));
    const hasAny = graph.some((node) => Boolean(stored[node.id]));

    if (tokenChanged || !hasAny) {
      setLayouting(true);
      void layoutWithElk(graph, projection.edges)
        .then((nextPositions) => {
          if (!cancelled) {
            setPositions(view, nextPositions);
            scheduleFitView();
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLayouting(false);
          }
        });

      return () => {
        cancelled = true;
      };
    }

    if (!allPositioned) {
      setPositions(view, placeNewNodes(graph, stored));
      if (viewChanged) {
        scheduleFitView();
      }
      return;
    }

    if (viewChanged) {
      scheduleFitView();
    }
  }, [
    projection,
    view,
    layoutToken,
    setPositions,
    scheduleFitView,
  ]);

  const displayNodes = useMemo<LabNode[]>(() => {
    const projected: LabNode[] = projection.nodes.map((node) => {
      if (node.type === "entity") {
        return {
          ...node,
          position: positions[node.id] ?? node.position,
          data: {
            ...node.data,
            highlighted: isHighlighted(selection, node),
          },
        };
      }

      return {
        ...node,
        position: positions[node.id] ?? node.position,
        data: {
          ...node.data,
          highlighted: isHighlighted(selection, node),
        },
      };
    });

    return [...errorNodes, ...projected];
  }, [projection, positions, selection, errorNodes]);

  useEffect(() => {
    setNodes(displayNodes);
  }, [displayNodes, setNodes]);

  const isEmpty =
    model.entities.length === 0 &&
    model.relations.length === 0 &&
    model.unparsed.length === 0;

  return (
    <div className="canvas-host">
      <ReactFlow
        nodes={nodes}
        edges={projection.edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onInit={(instance) => {
          flowInstanceRef.current = instance;
          setTimeout(() => {
            void instance.fitView({ padding: 0.2 });
          }, 30);
        }}
        onNodesChange={onNodesChange}
        onNodeClick={(_event, node) => {
          const data = node.data as { selection?: Selection };
          if (data.selection) {
            select(data.selection);
          }
        }}
        onEdgeClick={(_event, edge) => {
          const data = edge.data as { selection?: Selection } | undefined;
          if (data?.selection) {
            select(data.selection);
          }
        }}
        onNodeDragStop={(_event, node) => {
          moveNode(node.id, node.position);
        }}
        nodesConnectable={false}
        edgesFocusable
        elementsSelectable
        fitView
        minZoom={0.2}
        maxZoom={1.8}
        aria-label="Canvas do modelo"
      >
        <Background gap={20} size={1} color="#dbe2ea" />
        <Controls showInteractive={false} />
      </ReactFlow>

      {layouting ? (
        <div className="canvas-status" role="status">
          Organizando o layout…
        </div>
      ) : null}

      {isEmpty ? (
        <div className="canvas-empty-overlay">
          <EmptyState />
        </div>
      ) : null}
    </div>
  );
}
